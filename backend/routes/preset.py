from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
from models import ParameterPreset, User
from schemas import PresetCreate, PresetResponse
from datetime import datetime

router = APIRouter()

async def get_current_user(db: Session = Depends(get_db)):
    return db.query(User).first() or User(id=1, open_id="test", role="user")

@router.get("/list", response_model=list[PresetResponse])
def list_presets(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not current_user:
        raise HTTPException(status_code=401, detail="Unauthorized")
    presets = db.query(ParameterPreset).filter(ParameterPreset.user_id == current_user.id).order_by(ParameterPreset.updated_at.desc()).all()
    return presets

@router.get("/{id}", response_model=PresetResponse)
def get_preset(id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not current_user:
        raise HTTPException(status_code=401, detail="Unauthorized")
    preset = db.query(ParameterPreset).filter(ParameterPreset.id == id, ParameterPreset.user_id == current_user.id).first()
    if not preset:
        raise HTTPException(status_code=404, detail="Preset not found")
    return preset

@router.post("/", response_model=dict)
def create_preset(preset_data: PresetCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not current_user:
        raise HTTPException(status_code=401, detail="Unauthorized")
    new_preset = ParameterPreset(
        user_id=current_user.id,
        name=preset_data.name,
        solver=preset_data.solver,
        parameters=preset_data.parameters
    )
    db.add(new_preset)
    db.commit()
    db.refresh(new_preset)
    return {"id": new_preset.id}

@router.put("/{id}", response_model=dict)
def update_preset(id: int, preset_data: PresetCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not current_user:
        raise HTTPException(status_code=401, detail="Unauthorized")
    preset = db.query(ParameterPreset).filter(ParameterPreset.id == id, ParameterPreset.user_id == current_user.id).first()
    if not preset:
        raise HTTPException(status_code=404, detail="Preset not found")
    
    preset.name = preset_data.name
    preset.solver = preset_data.solver
    preset.parameters = preset_data.parameters
    preset.updated_at = datetime.utcnow()
    
    db.commit()
    return {"success": True}

@router.delete("/{id}", response_model=dict)
def delete_preset(id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not current_user:
        raise HTTPException(status_code=401, detail="Unauthorized")
    preset = db.query(ParameterPreset).filter(ParameterPreset.id == id, ParameterPreset.user_id == current_user.id).first()
    if not preset:
        raise HTTPException(status_code=404, detail="Preset not found")
    db.delete(preset)
    db.commit()
    return {"success": True}
