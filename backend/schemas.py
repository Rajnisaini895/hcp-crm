"""
Pydantic schemas for request/response validation.
"""

from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List, Any
from datetime import datetime


# ─────────────────────────────────────────────
# HCP Schemas
# ─────────────────────────────────────────────

class HCPBase(BaseModel):
    first_name: str = Field(..., min_length=1, max_length=100)
    last_name: str = Field(..., min_length=1, max_length=100)
    specialty: str
    institution: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    npi_number: Optional[str] = None
    is_key_opinion_leader: bool = False
    prescriber_segment: Optional[str] = None
    territory: Optional[str] = None


class HCPCreate(HCPBase):
    pass


class HCPUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    specialty: Optional[str] = None
    institution: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    npi_number: Optional[str] = None
    is_key_opinion_leader: Optional[bool] = None
    prescriber_segment: Optional[str] = None
    territory: Optional[str] = None


class HCPResponse(HCPBase):
    id: int
    created_at: datetime
    updated_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


# ─────────────────────────────────────────────
# Interaction Schemas
# ─────────────────────────────────────────────

class InteractionBase(BaseModel):
    hcp_id: int
    rep_name: str = Field(..., min_length=1)
    interaction_type: str
    interaction_date: datetime
    duration_minutes: Optional[int] = None
    location: Optional[str] = None
    products_discussed: Optional[str] = None
    samples_provided: Optional[str] = None
    raw_notes: Optional[str] = None
    outcome: Optional[str] = None
    follow_up_required: bool = False
    follow_up_notes: Optional[str] = None
    source: str = "form"


class InteractionCreate(InteractionBase):
    pass


class InteractionUpdate(BaseModel):
    rep_name: Optional[str] = None
    interaction_type: Optional[str] = None
    interaction_date: Optional[datetime] = None
    duration_minutes: Optional[int] = None
    location: Optional[str] = None
    products_discussed: Optional[str] = None
    samples_provided: Optional[str] = None
    raw_notes: Optional[str] = None
    ai_summary: Optional[str] = None
    outcome: Optional[str] = None
    follow_up_required: Optional[bool] = None
    follow_up_notes: Optional[str] = None


class InteractionResponse(InteractionBase):
    id: int
    ai_summary: Optional[str] = None
    ai_extracted_entities: Optional[str] = None
    created_at: datetime
    updated_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


class InteractionWithHCP(InteractionResponse):
    hcp: Optional[HCPResponse] = None


# ─────────────────────────────────────────────
# Follow-Up Schemas
# ─────────────────────────────────────────────

class FollowUpCreate(BaseModel):
    hcp_id: int
    interaction_id: Optional[int] = None
    rep_name: Optional[str] = None
    due_date: datetime
    task_description: str
    priority: str = "Medium"


class FollowUpResponse(FollowUpCreate):
    id: int
    is_completed: bool
    completed_at: Optional[datetime] = None
    created_at: datetime

    model_config = {"from_attributes": True}


# ─────────────────────────────────────────────
# Agent / Chat Schemas
# ─────────────────────────────────────────────

class ChatMessage(BaseModel):
    role: str  # "user" or "assistant"
    content: str


class AgentChatRequest(BaseModel):
    message: str
    conversation_history: List[ChatMessage] = []
    hcp_id: Optional[int] = None
    rep_name: Optional[str] = "Field Rep"


class AgentChatResponse(BaseModel):
    response: str
    tool_calls: List[dict] = []
    interaction_logged: Optional[InteractionResponse] = None
    suggested_actions: List[str] = []


class SummarizeRequest(BaseModel):
    raw_notes: str
    hcp_name: Optional[str] = None
    products: Optional[str] = None


class SummarizeResponse(BaseModel):
    summary: str
    extracted_entities: dict


# ─────────────────────────────────────────────
# Generic
# ─────────────────────────────────────────────

class MessageResponse(BaseModel):
    message: str
    data: Optional[Any] = None
