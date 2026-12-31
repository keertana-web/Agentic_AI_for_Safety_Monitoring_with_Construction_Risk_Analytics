
import os
from pathlib import Path

from dotenv import load_dotenv
from sqlalchemy import create_engine, text
from sqlalchemy.engine import URL
from sqlalchemy.orm import sessionmaker, Session


# --------------------------------------------------
# 1. LOAD ENVIRONMENT VARIABLES
# --------------------------------------------------

env_path = Path(__file__).resolve().parents[1] / ".env"
load_dotenv(env_path)


# --------------------------------------------------
# 2. CREATE POSTGRESQL DATABASE URL
# --------------------------------------------------

database_url = URL.create(
    drivername="postgresql+psycopg",
    username=os.getenv("PGUSER"),
    password=os.getenv("PGPASSWORD"),
    host=os.getenv("PGHOST", "localhost"),
    port=int(os.getenv("PGPORT", "5432")),
    database=os.getenv("PGDATABASE"),
)


# --------------------------------------------------
# 3. CREATE DATABASE ENGINE
# --------------------------------------------------

engine = create_engine(
    database_url,
    pool_pre_ping=True,
)


# --------------------------------------------------
# 4. CREATE DATABASE SESSION
# --------------------------------------------------

SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine,
)


# --------------------------------------------------
# 5. DATABASE DEPENDENCY FOR FASTAPI
# --------------------------------------------------

def get_db():
    db = SessionLocal()

    try:
        yield db

    finally:
        db.close()


# --------------------------------------------------
# 6. TEST DATABASE CONNECTION
# --------------------------------------------------

def test_connection():
    """Verify PostgreSQL connection and return database and user."""

    with engine.connect() as connection:
        row = connection.execute(
            text("SELECT current_database(), current_user")
        ).one()

    return {
        "database": row[0],
        "user": row[1],
    }
