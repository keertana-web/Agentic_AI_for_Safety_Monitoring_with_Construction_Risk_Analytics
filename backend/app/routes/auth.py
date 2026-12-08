
import os
import re
from datetime import datetime, timedelta, timezone

import jwt
from pwdlib import PasswordHash
from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import OAuth2PasswordBearer
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.database import engine
from app.services.inspection_store import User


router = APIRouter(prefix="/api/auth", tags=["Authentication"])

# Password hashing
password_hash = PasswordHash.recommended()

# JWT configuration
SECRET_KEY = os.getenv("JWT_SECRET_KEY")
ALGORITHM = os.getenv("JWT_ALGORITHM", "HS256")
ACCESS_TOKEN_EXPIRE_MINUTES = 60

if not SECRET_KEY:
    raise RuntimeError(
        "JWT_SECRET_KEY is missing. Add it to backend/.env."
    )

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login")


# --------------------------------------------------
# Request schemas
# --------------------------------------------------

class RegisterRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=150)
    email: str = Field(max_length=255)
    password: str = Field(min_length=8, max_length=128)


class LoginRequest(BaseModel):
    email: str
    password: str


# --------------------------------------------------
# JWT functions
# --------------------------------------------------

def create_access_token(user_id: int) -> str:
    expires = datetime.now(timezone.utc) + timedelta(
        minutes=ACCESS_TOKEN_EXPIRE_MINUTES
    )

    payload = {
        "sub": str(user_id),
        "exp": expires,
    }

    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)


# --------------------------------------------------
# Current user authentication
# --------------------------------------------------

def get_current_user(
    token: str = Depends(oauth2_scheme),
):
    credentials_exception = HTTPException(
        status_code=401,
        detail="Invalid or expired authentication token.",
        headers={"WWW-Authenticate": "Bearer"},
    )

    try:
        payload = jwt.decode(
            token,
            SECRET_KEY,
            algorithms=[ALGORITHM],
        )

        user_id = payload.get("sub")

        if user_id is None:
            raise credentials_exception

        user_id = int(user_id)

    except (jwt.InvalidTokenError, ValueError, TypeError):
        raise credentials_exception

    with Session(engine) as session:
        user = session.get(User, user_id)

        if user is None:
            raise credentials_exception

        return {
            "id": user.id,
            "full_name": user.full_name,
            "email": user.email,
            "role": user.role,
        }


# --------------------------------------------------
# User Registration
# --------------------------------------------------

@router.post("/register")
def register_user(request: RegisterRequest):

    full_name = request.full_name.strip()
    email = request.email.strip().lower()
    password = request.password

    if len(full_name) < 2:
        raise HTTPException(
            status_code=400,
            detail="Please enter a valid full name.",
        )

    if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email):
        raise HTTPException(
            status_code=400,
            detail="Please enter a valid email address.",
        )

    if len(password) < 8:
        raise HTTPException(
            status_code=400,
            detail="Password must contain at least 8 characters.",
        )

    with Session(engine) as session:

        existing_user = session.scalar(
            select(User).where(User.email == email)
        )

        if existing_user:
            raise HTTPException(
                status_code=409,
                detail="An account with this email already exists.",
            )

        user = User(
            full_name=full_name,
            email=email,
            hashed_password=password_hash.hash(password),
            role="user",
        )

        session.add(user)

        try:
            session.commit()
            session.refresh(user)

            token = create_access_token(user.id)

            return {
                "message": "Registration successful.",
                "access_token": token,
                "token_type": "bearer",
                "user": {
                    "id": user.id,
                    "full_name": user.full_name,
                    "email": user.email,
                    "role": user.role,
                },
            }

        except IntegrityError:
            session.rollback()

            raise HTTPException(
                status_code=409,
                detail="An account with this email already exists.",
            )


# --------------------------------------------------
# User Login
# --------------------------------------------------

@router.post("/login")
def login_user(request: LoginRequest):

    email = request.email.strip().lower()

    with Session(engine) as session:

        user = session.scalar(
            select(User).where(User.email == email)
        )

        if (
            user is None
            or not password_hash.verify(
                request.password,
                user.hashed_password,
            )
        ):
            raise HTTPException(
                status_code=401,
                detail="Incorrect email or password.",
            )

        token = create_access_token(user.id)

        return {
            "message": "Login successful.",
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
# Get Logged-in User
# --------------------------------------------------

@router.get("/me")
def get_logged_in_user(
    current_user: dict = Depends(get_current_user),
):
    return current_user
