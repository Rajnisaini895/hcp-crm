"""
Agent chat endpoint — connects the FastAPI layer to the LangGraph agent.
"""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import get_db
import schemas
from agent.graph import run_agent

router = APIRouter(prefix="/api/agent", tags=["Agent"])


@router.post("/chat", response_model=schemas.AgentChatResponse)
def agent_chat(request: schemas.AgentChatRequest, db: Session = Depends(get_db)):
    """
    Send a message to the LangGraph HCP CRM agent.

    The agent will:
    - Parse the user's natural language message.
    - Decide which tool(s) to invoke (log_interaction, edit_interaction, etc.).
    - Return a structured response with the AI reply and any tool call details.

    Supports multi-turn conversation via conversation_history.
    """
    try:
        history = [
            {"role": msg.role, "content": msg.content}
            for msg in request.conversation_history
        ]

        result = run_agent(
            user_message=request.message,
            conversation_history=history,
            db=db,
            hcp_id=request.hcp_id,
            rep_name=request.rep_name,
        )

        return schemas.AgentChatResponse(
            response=result["response"],
            tool_calls=result.get("tool_calls", []),
            suggested_actions=_derive_suggestions(result),
        )

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Agent error: {str(e)}")


def _derive_suggestions(result: dict) -> list[str]:
    """
    Generate suggested follow-up actions based on which tools were called.
    These are displayed as quick-action buttons in the chat UI.
    """
    suggestions = []
    for tc in result.get("tool_calls", []):
        tool_name = tc.get("tool", "")
        if tool_name == "log_interaction":
            suggestions.extend(["Schedule a follow-up", "View HCP profile", "Log another interaction"])
        elif tool_name == "get_hcp_profile":
            suggestions.extend(["Log an interaction", "Schedule follow-up"])
        elif tool_name == "get_interaction_history":
            suggestions.append("Log a new interaction")
    return list(dict.fromkeys(suggestions))[:3]  # dedupe, max 3
