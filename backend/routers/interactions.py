"""
Interaction logging REST endpoints.
Handles both form-based submission and direct CRUD.
"""

import json
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional

from database import get_db
import crud
import schemas
from agent.tools import _summarize_notes

router = APIRouter(prefix="/api/interactions", tags=["Interactions"])


@router.get("/", response_model=List[schemas.InteractionResponse])
def list_interactions(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, le=200),
    hcp_id: Optional[int] = Query(None),
    rep_name: Optional[str] = Query(None),
    db: Session = Depends(get_db),
):
    """List interactions with optional filters."""
    return crud.get_interactions(db, skip=skip, limit=limit, hcp_id=hcp_id, rep_name=rep_name)


@router.get("/{interaction_id}", response_model=schemas.InteractionWithHCP)
def get_interaction(interaction_id: int, db: Session = Depends(get_db)):
    """Get a single interaction by ID, including the HCP profile."""
    interaction = crud.get_interaction(db, interaction_id)
    if not interaction:
        raise HTTPException(status_code=404, detail="Interaction not found")
    return interaction


@router.post("/", response_model=schemas.InteractionResponse, status_code=201)
def create_interaction(
    interaction: schemas.InteractionCreate,
    db: Session = Depends(get_db),
):
    """
    Log a new interaction via the structured form.
    Automatically invokes Groq gemma2-9b-it to summarize raw_notes and extract entities.
    """
    hcp = crud.get_hcp(db, interaction.hcp_id)
    if not hcp:
        raise HTTPException(status_code=404, detail="HCP not found")

    ai_result = None
    ai_summary = None
    ai_entities = None

    if interaction.raw_notes:
        ai_result = _summarize_notes(
            raw_notes=interaction.raw_notes,
            hcp_name=hcp.full_name,
            products=interaction.products_discussed or "N/A",
        )
        ai_summary = ai_result.get("summary")
        ai_entities = json.dumps(ai_result)

    return crud.create_interaction(
        db=db,
        interaction=interaction,
        ai_summary=ai_summary,
        ai_extracted_entities=ai_entities,
    )


@router.put("/{interaction_id}", response_model=schemas.InteractionResponse)
def update_interaction(
    interaction_id: int,
    update: schemas.InteractionUpdate,
    regenerate_summary: bool = Query(False),
    db: Session = Depends(get_db),
):
    """
    Update an interaction.
    Pass regenerate_summary=true to re-run LLM summarization on updated notes.
    """
    existing = crud.get_interaction(db, interaction_id)
    if not existing:
        raise HTTPException(status_code=404, detail="Interaction not found")

    if regenerate_summary and update.raw_notes:
        hcp = crud.get_hcp(db, existing.hcp_id)
        hcp_name = hcp.full_name if hcp else "Unknown HCP"
        ai_result = _summarize_notes(
            raw_notes=update.raw_notes,
            hcp_name=hcp_name,
            products=update.products_discussed or existing.products_discussed or "N/A",
        )
        update.ai_summary = ai_result.get("summary")
        existing.ai_extracted_entities = json.dumps(ai_result)

    updated = crud.update_interaction(db, interaction_id, update)
    return updated


@router.delete("/{interaction_id}", response_model=schemas.MessageResponse)
def delete_interaction(interaction_id: int, db: Session = Depends(get_db)):
    """Delete an interaction record."""
    success = crud.delete_interaction(db, interaction_id)
    if not success:
        raise HTTPException(status_code=404, detail="Interaction not found")
    return {"message": f"Interaction {interaction_id} deleted."}


@router.post("/summarize", response_model=schemas.SummarizeResponse)
def summarize_notes(request: schemas.SummarizeRequest):
    """
    Utility endpoint — summarize raw notes without saving to DB.
    Used by the frontend to preview AI summary before submitting the form.
    """
    result = _summarize_notes(
        raw_notes=request.raw_notes,
        hcp_name=request.hcp_name or "Unknown HCP",
        products=request.products or "N/A",
    )
    return schemas.SummarizeResponse(
        summary=result.get("summary", ""),
        extracted_entities={k: v for k, v in result.items() if k != "summary"},
    )
