
import os
import re
from pathlib import Path
from datetime import datetime, timedelta, timezone

from dotenv import load_dotenv

# --------------------------------------------------
# 1. LOAD ENVIRONMENT VARIABLES FIRST
# --------------------------------------------------

ENV_FILE = Path(__file__).resolve().parents[2] / ".env"

load_dotenv(dotenv_path=ENV_FILE, override=True)

SECRET_KEY = os.getenv("JWT_SECRET_KEY")
ALGORITHM = os.getenv("JWT_ALGORITHM", "HS256")
ACCESS_TOKEN_EXPIRE_MINUTES = 60

if not SECRET_KEY or not SECRET_KEY.strip():
    raise RuntimeError(
        f"JWT_SECRET_KEY is missing or empty. Expected .env at: {ENV_FILE}"
    )

# --------------------------------------------------
# 2. IMPORT APPLICATION MODULES
# --------------------------------------------------

import jwt

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, EmailStr, Field
from pwdlib import PasswordHash
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.database import get_db

from app.services.inspection_store import (
    User,
    Zone,
    Inspection,
    SafetyEvent,
    PolicyChecklist,
    InsuranceAssessment,
)

# --------------------------------------------------
# 3. INITIALIZE AUTHENTICATION
# --------------------------------------------------

router = APIRouter(
    prefix="/api/auth",
    tags=["Authentication"],
)

password_hash = PasswordHash.recommended()

security = HTTPBearer(auto_error=False)


# --------------------------------------------------
# 4. REQUEST SCHEMAS
# --------------------------------------------------

class RegisterRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=150)
    email: EmailStr
    password: str = Field(min_length=8)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


# --------------------------------------------------
# 5. PASSWORD FUNCTIONS
# --------------------------------------------------

def hash_password(password: str) -> str:
    return password_hash.hash(password)


def verify_password(password: str, hashed_password: str) -> bool:
    return password_hash.verify(password, hashed_password)


# --------------------------------------------------
# 6. JWT TOKEN GENERATION
# --------------------------------------------------

def create_access_token(user_id: int) -> str:

    expires = datetime.now(timezone.utc) + timedelta(
        minutes=ACCESS_TOKEN_EXPIRE_MINUTES
    )

    payload = {
        "sub": str(user_id),
        "exp": expires,
    }

    return jwt.encode(
        payload,
        SECRET_KEY,
        algorithm=ALGORITHM,
    )


# --------------------------------------------------
# 7. CURRENT USER AUTHENTICATION
# --------------------------------------------------

def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db),
):

    if credentials is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authorization header missing.",
        )

    token = credentials.credentials

    try:
        payload = jwt.decode(
            token,
            SECRET_KEY,
            algorithms=[ALGORITHM],
        )

        user_id = int(payload.get("sub"))

    except jwt.ExpiredSignatureError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="JWT token has expired. Please log in again.",
        )

    except jwt.InvalidTokenError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid JWT token.",
        )

    except (TypeError, ValueError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid user ID in JWT token.",
        )

    user = db.get(User, user_id)

    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User associated with token was not found.",
        )

    return {
        "id": user.id,
        "full_name": user.full_name,
        "email": user.email,
        "role": user.role,
    }


# --------------------------------------------------
# 8. ADMIN ROLE AUTHORIZATION
# --------------------------------------------------

def get_current_admin(
    current_user: dict = Depends(get_current_user),
):

    if str(current_user.get("role", "")).lower() != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required.",
        )

    return current_user


# --------------------------------------------------
# 9. NORMAL USER REGISTRATION
# --------------------------------------------------

@router.post("/register")
def register(
    data: RegisterRequest,
    db: Session = Depends(get_db),
):

    email = str(data.email).lower().strip()

    existing_user = db.scalar(
        select(User).where(User.email == email)
    )

    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email is already registered.",
        )

    user = User(
        full_name=data.full_name.strip(),
        email=email,
        hashed_password=hash_password(data.password),
        role="user",
    )

    db.add(user)
    db.commit()
    db.refresh(user)

    return {
        "message": "Registration successful.",
        "user": {
            "id": user.id,
            "full_name": user.full_name,
            "email": user.email,
            "role": user.role,
        },
    }


# --------------------------------------------------
# 10. NORMAL USER LOGIN
# --------------------------------------------------

@router.post("/login")
def login(
    data: LoginRequest,
    db: Session = Depends(get_db),
):

    email = str(data.email).lower().strip()

    user = db.scalar(
        select(User).where(User.email == email)
    )

    if not user or not verify_password(
        data.password,
        user.hashed_password,
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    if str(user.role).lower() != "user":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Please use the admin login page.",
        )

    token = create_access_token(user.id)

    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "full_name": user.full_name,
            "email": user.email,
            "role": user.role,
        },
    }


# --------------------------------------------------
# 11. ADMIN LOGIN
# --------------------------------------------------

@router.post("/admin-login")
def admin_login(
    data: LoginRequest,
    db: Session = Depends(get_db),
):

    email = str(data.email).lower().strip()

    user = db.scalar(
        select(User).where(User.email == email)
    )

    if not user or not verify_password(
        data.password,
        user.hashed_password,
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid admin email or password.",
        )

    if str(user.role).lower() != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This account does not have admin access.",
        )

    token = create_access_token(user.id)

    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "full_name": user.full_name,
            "email": user.email,
            "role": user.role,
        },
    }


# --------------------------------------------------
# 12. CURRENT LOGGED-IN USER
# --------------------------------------------------

@router.get("/me")
def get_me(
    current_user: dict = Depends(get_current_user),
):
    return current_user


# --------------------------------------------------
# 13. ADMIN DASHBOARD DATA
# --------------------------------------------------

@router.get("/admin/dashboard")
def admin_dashboard(
    current_admin: dict = Depends(get_current_admin),
    db: Session = Depends(get_db),
):

    # ----------------------------------------------
    # Dashboard statistics
    # ----------------------------------------------

    total_users = db.scalar(
        select(func.count()).select_from(User)
    ) or 0

    total_inspections = db.scalar(
        select(func.count()).select_from(Inspection)
    ) or 0

    total_safety_events = db.scalar(
        select(func.count()).select_from(SafetyEvent)
    ) or 0

    total_compliance_checks = db.scalar(
        select(func.count()).select_from(PolicyChecklist)
    ) or 0

    total_insurance_assessments = db.scalar(
        select(func.count()).select_from(InsuranceAssessment)
    ) or 0

    # ----------------------------------------------
    # Recent registered users
    # ----------------------------------------------

    recent_users = db.scalars(
        select(User)
        .order_by(User.created_at.desc())
        .limit(5)
    ).all()

    # ----------------------------------------------
    # Recent inspections with zone names
    # ----------------------------------------------

    recent_inspection_rows = db.execute(
        select(Inspection, Zone.name)
        .outerjoin(
            Zone,
            Inspection.zone_id == Zone.id,
        )
        .order_by(Inspection.created_at.desc())
        .limit(5)
    ).all()

    # ----------------------------------------------
    # Dashboard response
    # ----------------------------------------------

    return {
        "admin": {
            "id": current_admin["id"],
            "full_name": current_admin["full_name"],
            "email": current_admin["email"],
            "role": current_admin["role"],
        },

        "statistics": {
            "total_users": total_users,
            "total_inspections": total_inspections,
            "total_safety_events": total_safety_events,
            "total_compliance_checks": total_compliance_checks,
            "total_insurance_assessments": total_insurance_assessments,
        },

        "recent_users": [
            {
                "id": user.id,
                "full_name": user.full_name,
                "email": user.email,
                "role": user.role,
                "created_at": (
                    user.created_at.isoformat()
                    if user.created_at else None
                ),
            }
            for user in recent_users
        ],

        "recent_inspections": [
            {
                "id": inspection.id,
                "zone_name": zone_name,
                "detection_count": inspection.detection_count,
                "created_at": (
                    inspection.created_at.isoformat()
                    if inspection.created_at else None
                ),
            }
            for inspection, zone_name in recent_inspection_rows
        ],
    }
