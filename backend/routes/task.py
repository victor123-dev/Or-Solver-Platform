from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from fastapi.responses import FileResponse, Response
from sqlalchemy.orm import Session
from database import get_db
from models import SolveTask, User
from schemas import TaskCreate, TaskResponse, SolverParameters
from solver import get_solver

from datetime import datetime
from pathlib import Path
import json
import asyncio
import os

router = APIRouter()

# Ensure output directory exists
OUTPUT_DIR = Path("output_files")
OUTPUT_DIR.mkdir(exist_ok=True)

def generate_output_files(task: SolveTask, result) -> list:
    """Generate various output files for a completed task"""
    files = []
    task_dir = OUTPUT_DIR / f"task_{task.id}"
    task_dir.mkdir(exist_ok=True)
    
    # 1. JSON result file
    json_file = task_dir / "result.json"
    with open(json_file, "w") as f:
        json.dump(result.dict(), f, indent=2, ensure_ascii=False)
    files.append({
        "name": "result.json",
        "path": str(json_file),
        "type": "json",
        "description": "求解结果 (JSON格式)"
    })
    
    # 2. PDF report (placeholder - would use a PDF library in real implementation)
    pdf_file = task_dir / "report.pdf"
    with open(pdf_file, "w") as f:
        f.write(f"PDF Report for Task {task.id}\n")
        f.write(f"Objective Value: {task.objective_value}\n")
        f.write(f"Solve Time: {task.solve_time}ms\n")
        f.write("This is a placeholder PDF report.\n")
    files.append({
        "name": "report.pdf", 
        "path": str(pdf_file),
        "type": "pdf",
        "description": "业务报告 (PDF格式)"
    })
    
    # 3. DOCX report (placeholder - would use python-docx in real implementation)
    docx_file = task_dir / "report.docx"
    with open(docx_file, "w") as f:
        f.write(f"DOCX Report for Task {task.id}\n")
        f.write(f"Objective Value: {task.objective_value}\n")
        f.write(f"Solve Time: {task.solve_time}ms\n")
        f.write("This is a placeholder DOCX report.\n")
    files.append({
        "name": "report.docx",
        "path": str(docx_file),
        "type": "docx",
        "description": "业务报告 (DOCX格式)"
    })
    
    # 4. Original model file (if input was LP/MPS)
    if hasattr(task, 'input_format') and hasattr(task, 'model_data'):
        if task.input_format == "lp":
            lp_file = task_dir / "model.lp"
            with open(lp_file, "w") as f:
                f.write(task.model_data)
            files.append({
                "name": "model.lp",
                "path": str(lp_file),
                "type": "lp",
                "description": "原始模型 (LP格式)"
            })
        elif task.input_format == "mps":
            mps_file = task_dir / "model.mps"
            with open(mps_file, "w") as f:
                f.write(task.model_data)
            files.append({
                "name": "model.mps",
                "path": str(mps_file),
                "type": "mps",
                "description": "原始模型 (MPS格式)"
            })
    
    return files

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
        
        if is_success:
            # Generate output files and update output_files field
            output_files = generate_output_files(task, result)
            task.output_files = json.dumps(output_files)
        
    except Exception as e:
        task.status = "failed"
        task.error_message = str(e)
        task.completed_at = datetime.utcnow()
    
    db.commit()

@router.get("/list", response_model=list[TaskResponse])
def list_tasks(db: Session = Depends(get_db)):
    tasks = db.query(SolveTask).order_by(SolveTask.created_at.desc()).all()
    return tasks

@router.get("/{id}", response_model=TaskResponse)
def get_task(id: int, db: Session = Depends(get_db)):
    task = db.query(SolveTask).filter(SolveTask.id == id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task

@router.post("/submit", response_model=dict)
def submit_task(task_data: TaskCreate, background_tasks: BackgroundTasks, db: Session = Depends(get_db)):
    # Generate input files based on input format and model data
    input_files = []
    
    if task_data.input_format == "json":
        # Save JSON model file
        json_file_path = f"input_files/task_{datetime.utcnow().strftime('%Y%m%d_%H%M%S')}_model.json"
        os.makedirs(os.path.dirname(json_file_path), exist_ok=True)
        with open(json_file_path, "w") as f:
            f.write(task_data.model_data)
        input_files.append({
            "name": "model.json",
            "path": json_file_path,
            "type": "json",
            "description": "输入模型 (JSON格式)"
        })
    elif task_data.input_format == "lp":
        # Save LP model file
        lp_file_path = f"input_files/task_{datetime.utcnow().strftime('%Y%m%d_%H%M%S')}_model.lp"
        os.makedirs(os.path.dirname(lp_file_path), exist_ok=True)
        with open(lp_file_path, "w") as f:
            f.write(task_data.model_data)
        input_files.append({
            "name": "model.lp",
            "path": lp_file_path,
            "type": "lp",
            "description": "输入模型 (LP格式)"
        })
    elif task_data.input_format == "mps":
        # Save MPS model file
        mps_file_path = f"input_files/task_{datetime.utcnow().strftime('%Y%m%d_%H%M%S')}_model.mps"
        os.makedirs(os.path.dirname(mps_file_path), exist_ok=True)
        with open(mps_file_path, "w") as f:
            f.write(task_data.model_data)
        input_files.append({
            "name": "model.mps",
            "path": mps_file_path,
            "type": "mps",
            "description": "输入模型 (MPS格式)"
        })
    
    new_task = SolveTask(
        user_id=1,  # Default user ID for authentication-free operation
        model_id=task_data.model_id,
        name=task_data.name,
        problem_type=task_data.problem_type,
        solver=task_data.solver,
        status="queued",
        model_data=task_data.model_data,
        parameters=task_data.parameters,
        input_files=json.dumps(input_files),
        output_files="[]"  # Initialize as empty JSON array
    )
    
    db.add(new_task)
    db.commit()
    db.refresh(new_task)
    
    background_tasks.add_task(solve_task_background, new_task.id, db)
    
    return {"id": new_task.id, "status": "queued"}

@router.get("/download/{task_id}/{filename}")
async def download_task_file(task_id: int, filename: str):
    """Download a specific file from a task"""
    file_path = OUTPUT_DIR / f"task_{task_id}" / filename
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="File not found")
    
    return FileResponse(
        path=str(file_path),
        filename=filename,
        media_type=get_file_media_type(filename)
    )

def get_file_media_type(filename: str) -> str:
    """Get the appropriate media type for a file"""
    ext = filename.split(".")[-1].lower()
    media_types = {
        "json": "application/json",
        "pdf": "application/pdf",
        "docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "lp": "text/plain",
        "mps": "text/plain",
        "txt": "text/plain"
    }
    return media_types.get(ext, "application/octet-stream")