"""
CRUD operations — pure DB logic, no business logic.
"""

from sqlalchemy.orm import Session
from sqlalchemy import desc
from typing import List, Optional
from datetime import datetime

import models
import schemas


# ─────────────────────────────────────────────
# HCP CRUD
# ─────────────────────────────────────────────

def get_hcp(db: Session, hcp_id: int) -> Optional[models.HCP]:
    return db.query(models.HCP).filter(models.HCP.id == hcp_id).first()


def get_hcp_by_email(db: Session, email: str) -> Optional[models.HCP]:
    return db.query(models.HCP).filter(models.HCP.email == email).first()


def get_hcps(
    db: Session,
    skip: int = 0,
    limit: int = 100,
    search: Optional[str] = None,
    specialty: Optional[str] = None,
    territory: Optional[str] = None,
) -> List[models.HCP]:
    query = db.query(models.HCP)
    if search:
        term = f"%{search}%"
        query = query.filter(
            models.HCP.first_name.ilike(term)
            | models.HCP.last_name.ilike(term)
            | models.HCP.institution.ilike(term)
        )
    if specialty:
        query = query.filter(models.HCP.specialty == specialty)
    if territory:
        query = query.filter(models.HCP.territory == territory)
    return query.order_by(models.HCP.last_name).offset(skip).limit(limit).all()


def create_hcp(db: Session, hcp: schemas.HCPCreate) -> models.HCP:
    db_hcp = models.HCP(**hcp.model_dump())
    db.add(db_hcp)
    db.commit()
    db.refresh(db_hcp)
    return db_hcp


def update_hcp(db: Session, hcp_id: int, hcp_update: schemas.HCPUpdate) -> Optional[models.HCP]:
    db_hcp = get_hcp(db, hcp_id)
    if not db_hcp:
        return None
    update_data = hcp_update.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_hcp, field, value)
    db.commit()
    db.refresh(db_hcp)
    return db_hcp


def delete_hcp(db: Session, hcp_id: int) -> bool:
    db_hcp = get_hcp(db, hcp_id)
    if not db_hcp:
        return False
    db.delete(db_hcp)
    db.commit()
    return True


# ─────────────────────────────────────────────
# Interaction CRUD
# ─────────────────────────────────────────────

def get_interaction(db: Session, interaction_id: int) -> Optional[models.Interaction]:
    return db.query(models.Interaction).filter(models.Interaction.id == interaction_id).first()


def get_interactions(
    db: Session,
    skip: int = 0,
    limit: int = 50,
    hcp_id: Optional[int] = None,
    rep_name: Optional[str] = None,
) -> List[models.Interaction]:
    query = db.query(models.Interaction)
    if hcp_id:
        query = query.filter(models.Interaction.hcp_id == hcp_id)
    if rep_name:
        query = query.filter(models.Interaction.rep_name.ilike(f"%{rep_name}%"))
    return query.order_by(desc(models.Interaction.interaction_date)).offset(skip).limit(limit).all()


def create_interaction(
    db: Session,
    interaction: schemas.InteractionCreate,
    ai_summary: Optional[str] = None,
    ai_extracted_entities: Optional[str] = None,
) -> models.Interaction:
    data = interaction.model_dump()
    db_interaction = models.Interaction(
        **data,
        ai_summary=ai_summary,
        ai_extracted_entities=ai_extracted_entities,
    )
    db.add(db_interaction)
    db.commit()
    db.refresh(db_interaction)
    return db_interaction


def update_interaction(
    db: Session,
    interaction_id: int,
    update: schemas.InteractionUpdate,
) -> Optional[models.Interaction]:
    db_interaction = get_interaction(db, interaction_id)
    if not db_interaction:
        return None
    update_data = update.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_interaction, field, value)
    db.commit()
    db.refresh(db_interaction)
    return db_interaction


def delete_interaction(db: Session, interaction_id: int) -> bool:
    db_interaction = get_interaction(db, interaction_id)
    if not db_interaction:
        return False
    db.delete(db_interaction)
    db.commit()
    return True


# ─────────────────────────────────────────────
# Follow-Up CRUD
# ─────────────────────────────────────────────

def create_follow_up(db: Session, follow_up: schemas.FollowUpCreate) -> models.FollowUp:
    db_fu = models.FollowUp(**follow_up.model_dump())
    db.add(db_fu)
    db.commit()
    db.refresh(db_fu)
    return db_fu


def get_follow_ups(
    db: Session,
    hcp_id: Optional[int] = None,
    skip: int = 0,
    limit: int = 50,
) -> List[models.FollowUp]:
    query = db.query(models.FollowUp)
    if hcp_id:
        query = query.filter(models.FollowUp.hcp_id == hcp_id)
    return query.order_by(models.FollowUp.due_date).offset(skip).limit(limit).all()


def complete_follow_up(db: Session, follow_up_id: int) -> Optional[models.FollowUp]:
    db_fu = db.query(models.FollowUp).filter(models.FollowUp.id == follow_up_id).first()
    if not db_fu:
        return None
    db_fu.is_completed = True
    db_fu.completed_at = datetime.utcnow()
    db.commit()
    db.refresh(db_fu)
    return db_fu
