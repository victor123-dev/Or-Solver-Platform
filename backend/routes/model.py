from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
from models import Model, User
from schemas import ModelCreate, ModelResponse
from datetime import datetime

router = APIRouter()

async def get_current_user(db: Session = Depends(get_db)):
    return db.query(User).first() or User(id=1, open_id="test", role="user")

@router.get("/list", response_model=list[ModelResponse])
def list_models(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not current_user:
        raise HTTPException(status_code=401, detail="Unauthorized")
    models = db.query(Model).filter(Model.user_id == current_user.id).order_by(Model.updated_at.desc()).all()
    return models

@router.get("/{id}", response_model=ModelResponse)
def get_model(id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not current_user:
        raise HTTPException(status_code=401, detail="Unauthorized")
    model = db.query(Model).filter(Model.id == id, Model.user_id == current_user.id).first()
    if not model:
        raise HTTPException(status_code=404, detail="Model not found")
    return model

@router.post("/", response_model=dict)
def create_model(model_data: ModelCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not current_user:
        raise HTTPException(status_code=401, detail="Unauthorized")
    new_model = Model(
        user_id=current_user.id,
        name=model_data.name,
        description=model_data.description,
        problem_type=model_data.problem_type,
        input_format=model_data.input_format,
        model_data=model_data.model_data
    )
    db.add(new_model)
    db.commit()
    db.refresh(new_model)
    return {"id": new_model.id}

@router.put("/{id}", response_model=dict)
def update_model(id: int, model_data: ModelCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not current_user:
        raise HTTPException(status_code=401, detail="Unauthorized")
    model = db.query(Model).filter(Model.id == id, Model.user_id == current_user.id).first()
    if not model:
        raise HTTPException(status_code=404, detail="Model not found")
    
    model.name = model_data.name
    model.description = model_data.description
    model.problem_type = model_data.problem_type
    model.input_format = model_data.input_format
    model.model_data = model_data.model_data
    model.updated_at = datetime.utcnow()
    
    db.commit()
    return {"success": True}

@router.delete("/{id}", response_model=dict)
def delete_model(id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not current_user:
        raise HTTPException(status_code=401, detail="Unauthorized")
    model = db.query(Model).filter(Model.id == id, Model.user_id == current_user.id).first()
    if not model:
        raise HTTPException(status_code=404, detail="Model not found")
    db.delete(model)
    db.commit()
    return {"success": True}
