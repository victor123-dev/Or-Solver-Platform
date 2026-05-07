from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session
from database import get_db
from models import SolveTask, User
from schemas import TaskCreate, TaskResponse, SolverParameters
from solver import get_solver
from datetime import datetime
import json

router = APIRouter()

async def get_current_user(db: Session = Depends(get_db)):
    return db.query(User).first() or User(id=1, open_id="test", role="user")

def solve_task_background(task_id: int, db: Session):
    task = db.query(SolveTask).filter(SolveTask.id == task_id).first()
    if not task:
        return
    
    try:
        task.status = "solving"
        db.commit()
        
        solver = get_solver(task.solver)
        if not solver:
            task.status = "failed"
            task.error_message = f"Solver '{task.solver}' not found"
            task.completed_at = datetime.utcnow()
            db.commit()
            return
        
        if not solver.is_available():
            task.status = "failed"
            task.error_message = f"Solver '{solver.display_name}' is not available"
            task.completed_at = datetime.utcnow()
            db.commit()
            return
        
        params = SolverParameters(**json.loads(task.parameters)) if task.parameters else None
        result = solver.solve(task.model_data, "json", task.problem_type, params)
        
        is_success = result.status in ["optimal", "time_limit"]
        task.status = "completed" if is_success else "failed"
        task.result = json.dumps(result.dict())
        task.objective_value = str(result.objective_value) if result.objective_value is not None else None
        task.solve_time = result.solve_time_ms
        task.error_message = None if is_success else (result.message or "Solve failed")
        task.completed_at = datetime.utcnow()
        
    except Exception as e:
        task.status = "failed"
        task.error_message = str(e)
        task.completed_at = datetime.utcnow()
    
    db.commit()

@router.get("/list", response_model=list[TaskResponse])
def list_tasks(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not current_user:
        raise HTTPException(status_code=401, detail="Unauthorized")
    tasks = db.query(SolveTask).filter(SolveTask.user_id == current_user.id).order_by(SolveTask.created_at.desc()).all()
    return tasks

@router.get("/{id}", response_model=TaskResponse)
def get_task(id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not current_user:
        raise HTTPException(status_code=401, detail="Unauthorized")
    task = db.query(SolveTask).filter(SolveTask.id == id, SolveTask.user_id == current_user.id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task

@router.post("/submit", response_model=dict)
def submit_task(task_data: TaskCreate, background_tasks: BackgroundTasks, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not current_user:
        raise HTTPException(status_code=401, detail="Unauthorized")
    
    new_task = SolveTask(
        user_id=current_user.id,
        model_id=task_data.model_id,
        name=task_data.name,
        problem_type=task_data.problem_type,
        solver=task_data.solver,
        status="queued",
        model_data=task_data.model_data,
        parameters=task_data.parameters
    )
    
    db.add(new_task)
    db.commit()
    db.refresh(new_task)
    
    background_tasks.add_task(solve_task_background, new_task.id, db)
    
    return {"id": new_task.id, "status": "queued"}
