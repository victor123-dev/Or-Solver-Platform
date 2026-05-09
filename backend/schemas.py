from pydantic import BaseModel
from typing import Optional, Dict, List, Any
from datetime import datetime

ProblemType = str
InputFormat = str
SolverType = str
TaskStatus = str

class SolverParameters(BaseModel):
    time_limit: Optional[int] = None
    mip_gap: Optional[float] = None
    max_iterations: Optional[int] = None
    threads: Optional[int] = None
    presolve: Optional[bool] = None
    scaling: Optional[bool] = None
    
    class Config:
        extra = "allow"

class UserCreate(BaseModel):
    open_id: str
    name: Optional[str] = None
    email: Optional[str] = None

class UserResponse(BaseModel):
    id: int
    open_id: str
    name: Optional[str] = None
    email: Optional[str] = None
    role: str

class PresetCreate(BaseModel):
    name: str
    solver: str
    parameters: str

class PresetResponse(BaseModel):
    id: int
    user_id: int
    name: str
    solver: str
    parameters: str
    created_at: datetime
    updated_at: datetime

class ModelCreate(BaseModel):
    name: str
    description: Optional[str] = None
    problem_type: ProblemType
    input_format: InputFormat
    model_data: str

class ModelResponse(BaseModel):
    id: int
    user_id: int
    name: str
    description: Optional[str] = None
    problem_type: ProblemType
    input_format: InputFormat
    model_data: str
    created_at: datetime
    updated_at: datetime

class TaskCreate(BaseModel):
    name: str
    problem_type: ProblemType
    solver: SolverType
    model_data: str
    input_format: InputFormat
    parameters: Optional[str] = None
    model_id: Optional[int] = None
    business_description: Optional[str] = None

class TaskResponse(BaseModel):
    id: int
    user_id: int
    model_id: Optional[int] = None
    name: str
    problem_type: ProblemType
    solver: SolverType
    status: TaskStatus
    model_data: str
    parameters: Optional[str] = None
    result: Optional[str] = None
    objective_value: Optional[str] = None
    solve_time: Optional[int] = None
    error_message: Optional[str] = None
    # File management fields
    input_files: Optional[str] = None
    output_files: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    completed_at: Optional[datetime] = None

# Solver Schemas
class JsonModelData(BaseModel):
    objective: Dict[str, Any]
    variables: List[Dict[str, Any]]
    constraints: List[Dict[str, Any]]

class SolveResult(BaseModel):
    status: str
    objective_value: Optional[float] = None
    variable_values: Optional[Dict[str, float]] = None
    solve_time_ms: int
    message: Optional[str] = None

class SolverInfo(BaseModel):
    name: str
    display_name: str
    available: bool

class ExampleProblem(BaseModel):
    id: str
    name: str
    category: str
    description: str
    problem_type: str
    input_format: str
    model_data: str

# AI Modeling Schemas
class GenerateFromTextRequest(BaseModel):
    description: str
    problem_type: Optional[str] = None

class AIModelResponse(BaseModel):
    id: int
    model_json: Dict[str, Any]
    model_lp: str
    model_mps: str
    explanation: str
    problem_type: str
    variables_count: int
    constraints_count: int

class ValidateModelRequest(BaseModel):
    model_data: str
    input_format: str

class ValidateModelResponse(BaseModel):
    is_valid: bool
    issues: List[str]
    suggestions: List[str]

class ModifyModelRequest(BaseModel):
    current_model: str
    modification_request: str
    input_format: str

class ModifyModelResponse(BaseModel):
    modified_model: str
    explanation: str

class BusinessAnalysisRequest(BaseModel):
    objective_value: float
    solve_time_ms: int
    problem_type: str
    variables: Dict[str, float]
    business_description: Optional[str] = None

class BusinessAnalysisResponse(BaseModel):
    business_report: str
    insights: List[str]
    recommendations: List[str]
    risks: List[str]

class AIGeneratedModelResponse(BaseModel):
    id: int
    user_id: int
    name: str
    description: Optional[str] = None
    source_type: str
    source_file: Optional[str] = None
    problem_type: str
    model_json: str
    model_lp: Optional[str] = None
    model_mps: Optional[str] = None
    explanation: Optional[str] = None
    variables_count: int
    constraints_count: int
    is_validated: bool
    validation_result: Optional[str] = None
    created_at: datetime
    updated_at: datetime