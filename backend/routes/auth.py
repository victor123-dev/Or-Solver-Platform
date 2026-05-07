from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session
from database import get_db
from models import User
from schemas import UserResponse, UserCreate
from datetime import datetime, timedelta
from jose import JWTError, jwt
from passlib.context import CryptContext
import os
from dotenv import load_dotenv

load_dotenv()

router = APIRouter()

SECRET_KEY = os.getenv("SECRET_KEY", "secret-key-for-development")
ALGORITHM = os.getenv("ALGORITHM", "HS256")
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", 30))

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

def create_access_token(data: dict, expires_delta: timedelta | None = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=15)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

def get_current_user(request: Request, db: Session = Depends(get_db)):
    auth_header = request.headers.get("Authorization")
    if not auth_header or not auth_header.startswith("Bearer "):
        return None
    token = auth_header.split(" ")[1]
    credentials_exception = HTTPException(
        status_code=401,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        open_id: str = payload.get("sub")
        if open_id is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception
    user = db.query(User).filter(User.open_id == open_id).first()
    if user is None:
        raise credentials_exception
    return user

@router.post("/login")
def login(user_data: UserCreate, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.open_id == user_data.open_id).first()
    if not user:
        user = User(
            open_id=user_data.open_id,
            name=user_data.name,
            email=user_data.email,
            login_method=user_data.login_method,
            role="user"
        )
        db.add(user)
        db.commit()
        db.refresh(user)
    else:
        user.last_signed_in = datetime.utcnow()
        if user_data.name:
            user.name = user_data.name
        if user_data.email:
            user.email = user_data.email
        if user_data.login_method:
            user.login_method = user_data.login_method
        db.commit()
    
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user.open_id, "id": user.id}, expires_delta=access_token_expires
    )
    
    return {"access_token": access_token, "token_type": "bearer"}

@router.get("/me")
def read_users_me(current_user: User = Depends(get_current_user)):
    if not current_user:
        return None
    return UserResponse(
        id=current_user.id,
        open_id=current_user.open_id,
        name=current_user.name,
        email=current_user.email,
        role=current_user.role
    )

@router.post("/logout")
def logout():
    return {"success": True}

@router.post("/test-login")
def test_login(db: Session = Depends(get_db)):
    test_user = db.query(User).filter(User.open_id == "test-user").first()
    if not test_user:
        test_user = User(
            open_id="test-user",
            name="测试用户",
            email="test@example.com",
            login_method="test",
            role="user"
        )
        db.add(test_user)
        db.commit()
        db.refresh(test_user)
    
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": test_user.open_id, "id": test_user.id}, expires_delta=access_token_expires
    )
    
    return {"access_token": access_token, "token_type": "bearer"}
