"""
Database configuration and session management.
Defaults to SQLite for zero-config local development.
Swap DATABASE_URL in .env for PostgreSQL or MySQL in production.
"""

from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from dotenv import load_dotenv
import os

load_dotenv()

# Default: SQLite file in the backend directory (no server required)
DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "sqlite:///./hcp_crm.db"
)

# SQLite needs check_same_thread=False; Postgres/MySQL use pool settings
if DATABASE_URL.startswith("sqlite"):
    engine = create_engine(
        DATABASE_URL,
        connect_args={"check_same_thread": False},
    )
else:
    engine = create_engine(
        DATABASE_URL,
        pool_pre_ping=True,
        pool_size=10,
        max_overflow=20,
    )

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()


def get_db():
    """Dependency injector — yields a DB session and ensures cleanup."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
