from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from database import get_db
from models import User
from schemas import UserResponse

router = APIRouter()

# Default user for authentication-free operation
DEFAULT_USER_DATA = {
    "id": 1,
    "open_id": "default-user",
    "name": "User",
    "email": "user@example.com",
    "role": "user"
}

def get_default_user(db: Session = Depends(get_db)):
    user = db.query(User).filter(User.id == 1).first()
    if user:
        return user
    user = User(
        id=1,
        open_id="default-user",
        name="User",
        email="user@example.com",
        role="user"
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user

@router.post("/login")
def login(db: Session = Depends(get_db)):
    user = get_default_user(db)
    return {"access_token": "default-token", "token_type": "bearer"}

@router.get("/me")
def read_users_me(db: Session = Depends(get_db)):
    user = get_default_user(db)
    return UserResponse(
        id=user.id,
        open_id=user.open_id,
        name=user.name,
        email=user.email,
        role=user.role
    )

@router.post("/logout")
def logout():
    return {"success": True}

@router.post("/test-login")
def test_login(db: Session = Depends(get_db)):
    return {"access_token": "default-token", "token_type": "bearer"}
