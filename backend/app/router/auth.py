from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from app.database import get_db
from app.models.user import User
from app.schemas.auth import UserRegister, UserResponse
from app.services.auth_service import hash_password

from app.services.auth_service import (
    hash_password,
    verify_password,
    create_access_token
)
from app.services.rate_limit import (
    client_address,
    login_limiter,
    register_limiter
)
from app.schemas.auth import TokenResponse
from app.dependencies.auth import get_current_user


router = APIRouter(
    prefix="/api/v1/auth",
    tags=["Authentication"]
)


@router.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED
)
def register_user(
    payload: UserRegister,
    request: Request,
    db: Session = Depends(get_db)
):
    # Check if email already exists
    existing_user = db.query(User).filter(
        User.email == payload.email
    ).first()

    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email already registered"
        )

    register_limiter.hit(client_address(request))

    # Hash the password
    hashed_password = hash_password(payload.password)

    # Create new user
    new_user = User(
        email=payload.email,
        hashed_password=hashed_password
    )

    db.add(new_user)

    try:
        db.commit()
        db.refresh(new_user)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email already registered"
        )

    return new_user

@router.post("/login", response_model=TokenResponse)
def login_user(
    payload:UserRegister,
    db: Session = Depends(get_db)):

    # Counted before the password check, so that parallel guesses cannot slip
    # past the limit. A correct password clears the count. The email is used
    # exactly as given, as in the query below: "A@x.com" and "a@x.com" can be two
    # accounts, and logging in to one must not clear the count of the other.
    login_limiter.hit(payload.email)

    user = db.query(User).filter(
        User.email == payload.email
    ).first()

    if not user or not verify_password(
        payload.password,
        user.hashed_password):

        raise HTTPException(
        status_code=401,
        detail="Invaild Email or Password"
        )
    
    login_limiter.clear(payload.email)
    access_token = create_access_token(user.id)

    return {
        "access_token": access_token,
        "token_type": "bearer"
    }

@router.get("/me",response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)):
    return current_user