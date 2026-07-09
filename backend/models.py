"""
SQLAlchemy ORM models for the HCP CRM system.
Tables: hcps, interactions, follow_ups
"""

from sqlalchemy import (
    Column, Integer, String, Text, DateTime, ForeignKey,
    Enum, Boolean, Float
)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
import enum

from database import Base


class SpecialtyEnum(str, enum.Enum):
    cardiology = "Cardiology"
    oncology = "Oncology"
    neurology = "Neurology"
    endocrinology = "Endocrinology"
    general_practice = "General Practice"
    internal_medicine = "Internal Medicine"
    psychiatry = "Psychiatry"
    dermatology = "Dermatology"
    other = "Other"


class InteractionTypeEnum(str, enum.Enum):
    in_person_visit = "In-Person Visit"
    phone_call = "Phone Call"
    virtual_meeting = "Virtual Meeting"
    conference = "Conference"
    email = "Email"
    sample_drop = "Sample Drop"
    other = "Other"


class InteractionOutcomeEnum(str, enum.Enum):
    positive = "Positive"
    neutral = "Neutral"
    follow_up_required = "Follow-Up Required"
    not_interested = "Not Interested"
    requested_materials = "Requested Materials"


class HCP(Base):
    """Healthcare Professional profile."""
    __tablename__ = "hcps"

    id = Column(Integer, primary_key=True, index=True)
    first_name = Column(String(100), nullable=False)
    last_name = Column(String(100), nullable=False)
    specialty = Column(String(100), nullable=False)
    institution = Column(String(200))
    email = Column(String(200), unique=True, index=True)
    phone = Column(String(50))
    address = Column(Text)
    npi_number = Column(String(20), unique=True, index=True)  # National Provider Identifier
    is_key_opinion_leader = Column(Boolean, default=False)
    prescriber_segment = Column(String(50))  # High / Medium / Low
    territory = Column(String(100))
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    interactions = relationship("Interaction", back_populates="hcp", cascade="all, delete-orphan")
    follow_ups = relationship("FollowUp", back_populates="hcp", cascade="all, delete-orphan")

    @property
    def full_name(self):
        return f"Dr. {self.first_name} {self.last_name}"


class Interaction(Base):
    """Logged interaction between a field rep and an HCP."""
    __tablename__ = "interactions"

    id = Column(Integer, primary_key=True, index=True)
    hcp_id = Column(Integer, ForeignKey("hcps.id"), nullable=False, index=True)
    rep_name = Column(String(200), nullable=False)
    interaction_type = Column(String(50), nullable=False)
    interaction_date = Column(DateTime(timezone=True), nullable=False)
    duration_minutes = Column(Integer)
    location = Column(String(200))

    # Products discussed
    products_discussed = Column(Text)  # comma-separated or JSON string
    samples_provided = Column(Text)    # comma-separated product names

    # Notes
    raw_notes = Column(Text)           # original free-text notes from rep
    ai_summary = Column(Text)          # LLM-generated summary
    ai_extracted_entities = Column(Text)  # JSON: topics, objections, sentiment, etc.

    outcome = Column(String(50))
    follow_up_required = Column(Boolean, default=False)
    follow_up_notes = Column(Text)

    # Source: 'form' or 'chat'
    source = Column(String(20), default="form")

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    hcp = relationship("HCP", back_populates="interactions")
    follow_ups = relationship("FollowUp", back_populates="interaction")


class FollowUp(Base):
    """Scheduled follow-up task linked to an interaction and HCP."""
    __tablename__ = "follow_ups"

    id = Column(Integer, primary_key=True, index=True)
    hcp_id = Column(Integer, ForeignKey("hcps.id"), nullable=False, index=True)
    interaction_id = Column(Integer, ForeignKey("interactions.id"), nullable=True)
    rep_name = Column(String(200))
    due_date = Column(DateTime(timezone=True), nullable=False)
    task_description = Column(Text, nullable=False)
    priority = Column(String(20), default="Medium")  # High / Medium / Low
    is_completed = Column(Boolean, default=False)
    completed_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    hcp = relationship("HCP", back_populates="follow_ups")
    interaction = relationship("Interaction", back_populates="follow_ups")
