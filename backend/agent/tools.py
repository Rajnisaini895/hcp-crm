"""
LangGraph tool definitions for the HCP CRM agent.

Five tools (using StructuredTool for clean DB-session injection):
  1. log_interaction       — Capture & persist a new HCP interaction (with LLM summarization)
  2. edit_interaction      — Modify fields of an existing interaction
  3. get_hcp_profile       — Fetch HCP profile + recent interaction history
  4. get_interaction_history — List interactions with optional filters
  5. schedule_follow_up    — Create a follow-up task linked to an HCP
"""

import json
import os
from datetime import datetime
from typing import Optional

from langchain_core.tools import StructuredTool
from pydantic import BaseModel, Field
from groq import Groq
from sqlalchemy.orm import Session

import crud
import schemas
from agent.prompts import SUMMARIZATION_PROMPT


# ─────────────────────────────────────────────
# LLM helper
# ─────────────────────────────────────────────

def _get_groq_client() -> Groq:
    return Groq(api_key=os.getenv("GROQ_API_KEY"))


def _summarize_notes(
    raw_notes: str,
    hcp_name: str = "Unknown HCP",
    products: str = "N/A",
) -> dict:
    """
    Call Groq gemma2-9b-it to summarize free-text notes and extract entities.
    Falls back gracefully if the API key is missing or call fails.
    """
    api_key = os.getenv("GROQ_API_KEY", "")
    if not api_key or api_key == "your_groq_api_key_here":
        return {
            "summary": f"[AI summary unavailable — add GROQ_API_KEY to .env] {raw_notes[:200]}",
            "key_topics": [],
            "objections": [],
            "sentiment": "Neutral",
            "next_steps": [],
            "products_mentioned": [],
        }
    try:
        client = _get_groq_client()
        prompt = SUMMARIZATION_PROMPT.format(
            notes=raw_notes,
            hcp_name=hcp_name,
            products=products,
        )
        response = client.chat.completions.create(
            model="gemma2-9b-it",
            messages=[{"role": "user", "content": prompt}],
            temperature=0.2,
            max_tokens=512,
        )
        content = response.choices[0].message.content.strip()
        # Strip markdown code fences if present
        if content.startswith("```"):
            parts = content.split("```")
            content = parts[1] if len(parts) > 1 else content
            if content.startswith("json"):
                content = content[4:]
        return json.loads(content)
    except Exception as e:
        return {
            "summary": raw_notes[:300],
            "key_topics": [],
            "objections": [],
            "sentiment": "Neutral",
            "next_steps": [],
            "products_mentioned": [],
            "error": str(e),
        }


# ─────────────────────────────────────────────────────────────────────────────
# Input schemas (Pydantic v2 — required for StructuredTool)
# ─────────────────────────────────────────────────────────────────────────────

class LogInteractionInput(BaseModel):
    hcp_id: int = Field(description="Database ID of the HCP")
    rep_name: str = Field(description="Name of the field representative")
    interaction_type: str = Field(description="Type: In-Person Visit, Phone Call, Virtual Meeting, Email, Sample Drop, Conference, Other")
    interaction_date: str = Field(description="ISO datetime string e.g. 2024-07-09T14:30:00")
    raw_notes: str = Field(description="Free-text notes describing the interaction")
    products_discussed: Optional[str] = Field(default=None, description="Comma-separated products discussed")
    samples_provided: Optional[str] = Field(default=None, description="Comma-separated samples left with HCP")
    duration_minutes: Optional[int] = Field(default=None, description="Duration in minutes")
    location: Optional[str] = Field(default=None, description="Where the interaction took place")
    outcome: Optional[str] = Field(default=None, description="Positive, Neutral, Follow-Up Required, Not Interested, Requested Materials")
    follow_up_required: bool = Field(default=False, description="Whether a follow-up action is needed")
    follow_up_notes: Optional[str] = Field(default=None, description="Description of the follow-up needed")


class EditInteractionInput(BaseModel):
    interaction_id: int = Field(description="ID of the interaction to edit")
    raw_notes: Optional[str] = Field(default=None)
    outcome: Optional[str] = Field(default=None)
    follow_up_required: Optional[bool] = Field(default=None)
    follow_up_notes: Optional[str] = Field(default=None)
    products_discussed: Optional[str] = Field(default=None)
    samples_provided: Optional[str] = Field(default=None)
    duration_minutes: Optional[int] = Field(default=None)
    location: Optional[str] = Field(default=None)
    regenerate_summary: bool = Field(default=False, description="Re-run LLM summarization on updated notes")


class GetHCPProfileInput(BaseModel):
    hcp_id: int = Field(description="Database ID of the HCP")


class GetInteractionHistoryInput(BaseModel):
    hcp_id: Optional[int] = Field(default=None, description="Filter by HCP ID")
    rep_name: Optional[str] = Field(default=None, description="Filter by rep name")
    limit: int = Field(default=10, description="Max number of interactions to return")


class ScheduleFollowUpInput(BaseModel):
    hcp_id: int = Field(description="ID of the HCP this follow-up is for")
    task_description: str = Field(description="What needs to be done")
    due_date: str = Field(description="ISO datetime string for when the follow-up is due")
    rep_name: Optional[str] = Field(default=None)
    interaction_id: Optional[int] = Field(default=None, description="Linked interaction ID")
    priority: str = Field(default="Medium", description="High, Medium, or Low")


# ─────────────────────────────────────────────────────────────────────────────
# Tool implementations
# ─────────────────────────────────────────────────────────────────────────────

def _log_interaction(db: Session, **kwargs) -> str:
    """
    Tool 1: Log a new HCP interaction.
    Uses Groq gemma2-9b-it to auto-summarize raw_notes and extract entities.
    """
    hcp = crud.get_hcp(db, kwargs["hcp_id"])
    hcp_name = hcp.full_name if hcp else f"HCP #{kwargs['hcp_id']}"

    ai_result = _summarize_notes(
        raw_notes=kwargs["raw_notes"],
        hcp_name=hcp_name,
        products=kwargs.get("products_discussed") or "N/A",
    )

    try:
        parsed_date = datetime.fromisoformat(kwargs["interaction_date"])
    except (ValueError, KeyError):
        parsed_date = datetime.utcnow()

    interaction_data = schemas.InteractionCreate(
        hcp_id=kwargs["hcp_id"],
        rep_name=kwargs["rep_name"],
        interaction_type=kwargs["interaction_type"],
        interaction_date=parsed_date,
        duration_minutes=kwargs.get("duration_minutes"),
        location=kwargs.get("location"),
        products_discussed=kwargs.get("products_discussed"),
        samples_provided=kwargs.get("samples_provided"),
        raw_notes=kwargs["raw_notes"],
        outcome=kwargs.get("outcome"),
        follow_up_required=kwargs.get("follow_up_required", False),
        follow_up_notes=kwargs.get("follow_up_notes"),
        source="chat",
    )

    new_interaction = crud.create_interaction(
        db=db,
        interaction=interaction_data,
        ai_summary=ai_result.get("summary"),
        ai_extracted_entities=json.dumps(ai_result),
    )

    return json.dumps({
        "status": "success",
        "interaction_id": new_interaction.id,
        "hcp_name": hcp_name,
        "ai_summary": ai_result.get("summary"),
        "sentiment": ai_result.get("sentiment"),
        "key_topics": ai_result.get("key_topics", []),
        "next_steps": ai_result.get("next_steps", []),
    })


def _edit_interaction(db: Session, **kwargs) -> str:
    """Tool 2: Modify an existing interaction, optionally re-summarizing."""
    existing = crud.get_interaction(db, kwargs["interaction_id"])
    if not existing:
        return json.dumps({"status": "error", "message": f"Interaction {kwargs['interaction_id']} not found."})

    new_ai_summary = None
    new_ai_entities = None
    if kwargs.get("raw_notes") and kwargs.get("regenerate_summary"):
        hcp = crud.get_hcp(db, existing.hcp_id)
        hcp_name = hcp.full_name if hcp else f"HCP #{existing.hcp_id}"
        ai_result = _summarize_notes(
            raw_notes=kwargs["raw_notes"],
            hcp_name=hcp_name,
            products=kwargs.get("products_discussed") or existing.products_discussed or "N/A",
        )
        new_ai_summary = ai_result.get("summary")
        new_ai_entities = json.dumps(ai_result)

    update_payload = schemas.InteractionUpdate(
        raw_notes=kwargs.get("raw_notes"),
        outcome=kwargs.get("outcome"),
        follow_up_required=kwargs.get("follow_up_required"),
        follow_up_notes=kwargs.get("follow_up_notes"),
        products_discussed=kwargs.get("products_discussed"),
        samples_provided=kwargs.get("samples_provided"),
        duration_minutes=kwargs.get("duration_minutes"),
        location=kwargs.get("location"),
        ai_summary=new_ai_summary,
    )

    updated = crud.update_interaction(db, kwargs["interaction_id"], update_payload)
    if new_ai_entities and updated:
        updated.ai_extracted_entities = new_ai_entities
        db.commit()
        db.refresh(updated)

    return json.dumps({
        "status": "success",
        "interaction_id": updated.id if updated else kwargs["interaction_id"],
        "message": "Interaction updated successfully.",
        "ai_summary": updated.ai_summary if updated else None,
    })


def _get_hcp_profile(db: Session, hcp_id: int) -> str:
    """Tool 3: Get full HCP profile + 5 recent interactions."""
    hcp = crud.get_hcp(db, hcp_id)
    if not hcp:
        return json.dumps({"status": "error", "message": f"HCP {hcp_id} not found."})

    recent = crud.get_interactions(db, hcp_id=hcp_id, limit=5)

    return json.dumps({
        "status": "success",
        "hcp": {
            "id": hcp.id,
            "full_name": hcp.full_name,
            "specialty": hcp.specialty,
            "institution": hcp.institution,
            "email": hcp.email,
            "phone": hcp.phone,
            "territory": hcp.territory,
            "prescriber_segment": hcp.prescriber_segment,
            "is_key_opinion_leader": hcp.is_key_opinion_leader,
        },
        "recent_interactions": [
            {
                "id": i.id,
                "date": i.interaction_date.isoformat() if i.interaction_date else None,
                "type": i.interaction_type,
                "outcome": i.outcome,
                "ai_summary": i.ai_summary,
                "rep_name": i.rep_name,
            }
            for i in recent
        ],
    })


def _get_interaction_history(
    db: Session,
    hcp_id: Optional[int] = None,
    rep_name: Optional[str] = None,
    limit: int = 10,
) -> str:
    """Tool 4: List interactions with optional HCP/rep filters."""
    interactions = crud.get_interactions(db, hcp_id=hcp_id, rep_name=rep_name, limit=limit)
    return json.dumps({
        "status": "success",
        "count": len(interactions),
        "interactions": [
            {
                "id": i.id,
                "hcp_id": i.hcp_id,
                "rep_name": i.rep_name,
                "date": i.interaction_date.isoformat() if i.interaction_date else None,
                "type": i.interaction_type,
                "outcome": i.outcome,
                "ai_summary": i.ai_summary,
                "follow_up_required": i.follow_up_required,
                "products_discussed": i.products_discussed,
            }
            for i in interactions
        ],
    })


def _schedule_follow_up(
    db: Session,
    hcp_id: int,
    task_description: str,
    due_date: str,
    rep_name: Optional[str] = None,
    interaction_id: Optional[int] = None,
    priority: str = "Medium",
) -> str:
    """Tool 5: Create a follow-up task for an HCP."""
    hcp = crud.get_hcp(db, hcp_id)
    if not hcp:
        return json.dumps({"status": "error", "message": f"HCP {hcp_id} not found."})

    try:
        parsed_due = datetime.fromisoformat(due_date)
    except ValueError:
        return json.dumps({"status": "error", "message": f"Invalid date: {due_date}. Use ISO format."})

    follow_up_data = schemas.FollowUpCreate(
        hcp_id=hcp_id,
        interaction_id=interaction_id,
        rep_name=rep_name,
        due_date=parsed_due,
        task_description=task_description,
        priority=priority,
    )
    follow_up = crud.create_follow_up(db, follow_up_data)

    return json.dumps({
        "status": "success",
        "follow_up_id": follow_up.id,
        "hcp_name": hcp.full_name,
        "task": task_description,
        "due_date": parsed_due.isoformat(),
        "priority": priority,
        "message": f"Follow-up scheduled for {hcp.full_name} on {parsed_due.strftime('%B %d, %Y')}.",
    })


# ─────────────────────────────────────────────────────────────────────────────
# Public builder — injects DB session via closure
# ─────────────────────────────────────────────────────────────────────────────

def build_tools(db: Session):
    """Return all 5 StructuredTools with the DB session injected via closure."""

    def log_interaction_fn(
        hcp_id: int,
        rep_name: str,
        interaction_type: str,
        interaction_date: str,
        raw_notes: str,
        products_discussed: Optional[str] = None,
        samples_provided: Optional[str] = None,
        duration_minutes: Optional[int] = None,
        location: Optional[str] = None,
        outcome: Optional[str] = None,
        follow_up_required: bool = False,
        follow_up_notes: Optional[str] = None,
    ) -> str:
        return _log_interaction(
            db=db,
            hcp_id=hcp_id, rep_name=rep_name,
            interaction_type=interaction_type,
            interaction_date=interaction_date,
            raw_notes=raw_notes,
            products_discussed=products_discussed,
            samples_provided=samples_provided,
            duration_minutes=duration_minutes,
            location=location, outcome=outcome,
            follow_up_required=follow_up_required,
            follow_up_notes=follow_up_notes,
        )

    def edit_interaction_fn(
        interaction_id: int,
        raw_notes: Optional[str] = None,
        outcome: Optional[str] = None,
        follow_up_required: Optional[bool] = None,
        follow_up_notes: Optional[str] = None,
        products_discussed: Optional[str] = None,
        samples_provided: Optional[str] = None,
        duration_minutes: Optional[int] = None,
        location: Optional[str] = None,
        regenerate_summary: bool = False,
    ) -> str:
        return _edit_interaction(
            db=db, interaction_id=interaction_id,
            raw_notes=raw_notes, outcome=outcome,
            follow_up_required=follow_up_required,
            follow_up_notes=follow_up_notes,
            products_discussed=products_discussed,
            samples_provided=samples_provided,
            duration_minutes=duration_minutes,
            location=location,
            regenerate_summary=regenerate_summary,
        )

    def get_hcp_profile_fn(hcp_id: int) -> str:
        return _get_hcp_profile(db=db, hcp_id=hcp_id)

    def get_interaction_history_fn(
        hcp_id: Optional[int] = None,
        rep_name: Optional[str] = None,
        limit: int = 10,
    ) -> str:
        return _get_interaction_history(db=db, hcp_id=hcp_id, rep_name=rep_name, limit=limit)

    def schedule_follow_up_fn(
        hcp_id: int,
        task_description: str,
        due_date: str,
        rep_name: Optional[str] = None,
        interaction_id: Optional[int] = None,
        priority: str = "Medium",
    ) -> str:
        return _schedule_follow_up(
            db=db, hcp_id=hcp_id,
            task_description=task_description, due_date=due_date,
            rep_name=rep_name, interaction_id=interaction_id, priority=priority,
        )

    return [
        StructuredTool.from_function(
            func=log_interaction_fn,
            name="log_interaction",
            description=(
                "Log a new interaction between a field rep and an HCP. "
                "Automatically summarizes raw_notes using Groq gemma2-9b-it and extracts "
                "key topics, objections, sentiment, and next steps."
            ),
            args_schema=LogInteractionInput,
        ),
        StructuredTool.from_function(
            func=edit_interaction_fn,
            name="edit_interaction",
            description=(
                "Modify fields of an existing logged interaction. "
                "Set regenerate_summary=True to re-run LLM summarization on updated notes."
            ),
            args_schema=EditInteractionInput,
        ),
        StructuredTool.from_function(
            func=get_hcp_profile_fn,
            name="get_hcp_profile",
            description=(
                "Retrieve the full profile of an HCP including specialty, institution, "
                "prescriber segment, territory, and 5 most recent interactions."
            ),
            args_schema=GetHCPProfileInput,
        ),
        StructuredTool.from_function(
            func=get_interaction_history_fn,
            name="get_interaction_history",
            description=(
                "List logged interactions, optionally filtered by HCP ID or rep name. "
                "Useful for reviewing past visit history before a new interaction."
            ),
            args_schema=GetInteractionHistoryInput,
        ),
        StructuredTool.from_function(
            func=schedule_follow_up_fn,
            name="schedule_follow_up",
            description=(
                "Schedule a follow-up task for an HCP. Use when the HCP requested materials, "
                "needs a callback, or when a commitment was made during an interaction."
            ),
            args_schema=ScheduleFollowUpInput,
        ),
    ]
