"""
HCP CRUD API endpoints.
"""

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional

from database import get_db
import crud
import schemas

router = APIRouter(prefix="/api/hcps", tags=["HCPs"])


@router.get("/", response_model=List[schemas.HCPResponse])
def list_hcps(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, le=500),
    search: Optional[str] = Query(None),
    specialty: Optional[str] = Query(None),
    territory: Optional[str] = Query(None),
    db: Session = Depends(get_db),
):
    """List all HCPs with optional search and filters."""
    return crud.get_hcps(db, skip=skip, limit=limit, search=search, specialty=specialty, territory=territory)


@router.get("/{hcp_id}", response_model=schemas.HCPResponse)
def get_hcp(hcp_id: int, db: Session = Depends(get_db)):
    """Get a single HCP by ID."""
    hcp = crud.get_hcp(db, hcp_id)
    if not hcp:
        raise HTTPException(status_code=404, detail="HCP not found")
    return hcp


@router.post("/", response_model=schemas.HCPResponse, status_code=201)
def create_hcp(hcp: schemas.HCPCreate, db: Session = Depends(get_db)):
    """Create a new HCP profile."""
    if hcp.email:
        existing = crud.get_hcp_by_email(db, hcp.email)
        if existing:
            raise HTTPException(status_code=409, detail="An HCP with this email already exists.")
    return crud.create_hcp(db, hcp)


@router.put("/{hcp_id}", response_model=schemas.HCPResponse)
def update_hcp(hcp_id: int, hcp_update: schemas.HCPUpdate, db: Session = Depends(get_db)):
    """Update an HCP profile."""
    updated = crud.update_hcp(db, hcp_id, hcp_update)
    if not updated:
        raise HTTPException(status_code=404, detail="HCP not found")
    return updated


@router.delete("/{hcp_id}", response_model=schemas.MessageResponse)
def delete_hcp(hcp_id: int, db: Session = Depends(get_db)):
    """Delete an HCP and all associated records."""
    success = crud.delete_hcp(db, hcp_id)
    if not success:
        raise HTTPException(status_code=404, detail="HCP not found")
    return {"message": f"HCP {hcp_id} deleted successfully."}


@router.get("/{hcp_id}/interactions", response_model=List[schemas.InteractionResponse])
def get_hcp_interactions(
    hcp_id: int,
    skip: int = Query(0, ge=0),
    limit: int = Query(20, le=100),
    db: Session = Depends(get_db),
):
    """Get all interactions for a specific HCP."""
    hcp = crud.get_hcp(db, hcp_id)
    if not hcp:
        raise HTTPException(status_code=404, detail="HCP not found")
    return crud.get_interactions(db, hcp_id=hcp_id, skip=skip, limit=limit)


@router.get("/{hcp_id}/follow-ups", response_model=List[schemas.FollowUpResponse])
def get_hcp_follow_ups(hcp_id: int, db: Session = Depends(get_db)):
    """Get all follow-ups for a specific HCP."""
    hcp = crud.get_hcp(db, hcp_id)
    if not hcp:
        raise HTTPException(status_code=404, detail="HCP not found")
    return crud.get_follow_ups(db, hcp_id=hcp_id)
