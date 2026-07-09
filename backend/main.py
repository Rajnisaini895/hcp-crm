"""
HCP CRM FastAPI Application Entry Point.

Run with:
    uvicorn main:app --reload --port 8000
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
import os

from database import engine, Base
from routers import hcps, interactions, agent

load_dotenv()

# ── Create all DB tables ─────────────────────────────────────────────────────
Base.metadata.create_all(bind=engine)

# ── FastAPI app ──────────────────────────────────────────────────────────────
app = FastAPI(
    title="HCP CRM API",
    description="AI-First CRM for Healthcare Professional interaction management, powered by LangGraph + Groq.",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

# ── CORS ─────────────────────────────────────────────────────────────────────
allowed_origins = os.getenv("ALLOWED_ORIGINS", "http://localhost:3000").split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Routers ──────────────────────────────────────────────────────────────────
app.include_router(hcps.router)
app.include_router(interactions.router)
app.include_router(agent.router)


# ── Health check ─────────────────────────────────────────────────────────────
@app.get("/health", tags=["Health"])
def health_check():
    return {"status": "ok", "service": "HCP CRM API"}


# ── Root ─────────────────────────────────────────────────────────────────────
@app.get("/", tags=["Root"])
def root():
    return {
        "message": "HCP CRM API is running.",
        "docs": "/docs",
        "health": "/health",
    }


# ── Seed data on startup (dev only) ─────────────────────────────────────────
@app.on_event("startup")
def seed_data():
    """Insert sample HCPs if the table is empty — for local development."""
    from sqlalchemy.orm import Session
    from database import SessionLocal
    import models

    db: Session = SessionLocal()
    try:
        if db.query(models.HCP).count() == 0:
            sample_hcps = [
                models.HCP(
                    first_name="Sarah",
                    last_name="Chen",
                    specialty="Cardiology",
                    institution="Metro Heart Institute",
                    email="s.chen@metroheart.com",
                    phone="555-0101",
                    territory="Northeast",
                    prescriber_segment="High",
                    is_key_opinion_leader=True,
                    npi_number="1234567890",
                ),
                models.HCP(
                    first_name="James",
                    last_name="Patel",
                    specialty="Oncology",
                    institution="City Cancer Center",
                    email="j.patel@citycc.org",
                    phone="555-0102",
                    territory="Southeast",
                    prescriber_segment="High",
                    is_key_opinion_leader=False,
                    npi_number="0987654321",
                ),
                models.HCP(
                    first_name="Maria",
                    last_name="Rodriguez",
                    specialty="Endocrinology",
                    institution="Riverside Medical Group",
                    email="m.rodriguez@riverside.com",
                    phone="555-0103",
                    territory="West",
                    prescriber_segment="Medium",
                    is_key_opinion_leader=False,
                    npi_number="1122334455",
                ),
                models.HCP(
                    first_name="David",
                    last_name="Kim",
                    specialty="Neurology",
                    institution="Central Neuro Clinic",
                    email="d.kim@centroneuro.com",
                    phone="555-0104",
                    territory="Midwest",
                    prescriber_segment="Medium",
                    is_key_opinion_leader=True,
                    npi_number="5544332211",
                ),
                models.HCP(
                    first_name="Lisa",
                    last_name="Thompson",
                    specialty="General Practice",
                    institution="Community Health Partners",
                    email="l.thompson@chp.org",
                    phone="555-0105",
                    territory="Northeast",
                    prescriber_segment="Low",
                    is_key_opinion_leader=False,
                    npi_number="6677889900",
                ),
            ]
            db.add_all(sample_hcps)
            db.commit()
            print("[Seed] Inserted 5 sample HCPs.")
    finally:
        db.close()
