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

class JsonModelVariable(BaseModel):
    name: str
    type: str
    lower_bound: Optional[float] = None
    upper_bound: Optional[float] = None

class JsonModelConstraint(BaseModel):
    name: Optional[str] = None
    coefficients: Dict[str, float]
    sense: str
    rhs: float

class JsonModelData(BaseModel):
    objective: Dict[str, Any]
    variables: List[JsonModelVariable]
    constraints: List[JsonModelConstraint]

class SolveResult(BaseModel):
    status: str
    objective_value: Optional[float] = None
    variables: Optional[Dict[str, float]] = None
    solve_time_ms: Optional[int] = None
    iterations: Optional[int] = None
    nodes: Optional[int] = None
    gap: Optional[float] = None
    message: Optional[str] = None

class ExampleProblem(BaseModel):
    id: str
    name: str
    category: str
    description: str
    problem_type: ProblemType
    input_format: InputFormat
    model_data: str

class UserCreate(BaseModel):
    open_id: str
    name: Optional[str] = None
    email: Optional[str] = None
    login_method: Optional[str] = None

class UserResponse(BaseModel):
    id: int
    open_id: str
    name: Optional[str] = None
    email: Optional[str] = None
    role: str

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
    created_at: datetime
    updated_at: datetime
    completed_at: Optional[datetime] = None

class PresetCreate(BaseModel):
    name: str
    solver: SolverType
    parameters: str

class PresetResponse(BaseModel):
    id: int
    user_id: int
    name: str
    solver: SolverType
    parameters: str
    created_at: datetime
    updated_at: datetime

class SolverInfo(BaseModel):
    name: SolverType
    display_name: str
    available: bool

class PlantCreate(BaseModel):
    name: str
    code: str
    description: Optional[str] = None
    location: Optional[str] = None
    capacity: Optional[int] = None

class PlantResponse(BaseModel):
    id: int
    user_id: int
    name: str
    code: str
    description: Optional[str] = None
    location: Optional[str] = None
    capacity: Optional[int] = None
    created_at: datetime
    updated_at: datetime

class ResourceCreate(BaseModel):
    plant_id: Optional[int] = None
    name: str
    code: str
    type: str
    capacity: Optional[float] = 1.0
    efficiency: Optional[float] = 1.0
    setup_time: Optional[float] = 0.0
    available: Optional[bool] = True
    calendar_id: Optional[int] = None

class ResourceResponse(BaseModel):
    id: int
    user_id: int
    plant_id: Optional[int] = None
    name: str
    code: str
    type: str
    capacity: float
    efficiency: float
    setup_time: float
    available: bool
    calendar_id: Optional[int] = None
    created_at: datetime
    updated_at: datetime

class MaterialCreate(BaseModel):
    code: str
    name: str
    description: Optional[str] = None
    unit: Optional[str] = "个"
    safety_stock: Optional[float] = 0.0
    lead_time: Optional[int] = 0

class MaterialResponse(BaseModel):
    id: int
    user_id: int
    code: str
    name: str
    description: Optional[str] = None
    unit: str
    safety_stock: float
    lead_time: int
    created_at: datetime
    updated_at: datetime

class BOMCreate(BaseModel):
    parent_code: str
    component_code: str
    quantity: float
    scrap: Optional[float] = 0.0
    offset_days: Optional[int] = 0

class BOMResponse(BaseModel):
    id: int
    user_id: int
    parent_code: str
    component_code: str
    quantity: float
    scrap: float
    offset_days: int
    created_at: datetime
    updated_at: datetime

class RoutingCreate(BaseModel):
    material_code: str
    operation_seq: int
    operation_name: str
    resource_code: Optional[str] = None
    setup_time: Optional[float] = 0.0
    run_time: float
    queue_time: Optional[float] = 0.0
    wait_time: Optional[float] = 0.0
    move_time: Optional[float] = 0.0

class RoutingResponse(BaseModel):
    id: int
    user_id: int
    material_code: str
    operation_seq: int
    operation_name: str
    resource_code: Optional[str] = None
    setup_time: float
    run_time: float
    queue_time: float
    wait_time: float
    move_time: float
    created_at: datetime
    updated_at: datetime

class ProductionOrderCreate(BaseModel):
    order_no: str
    material_code: str
    quantity: float
    due_date: datetime
    start_date: Optional[datetime] = None
    priority: Optional[int] = 0
    plant_id: Optional[int] = None

class ProductionOrderResponse(BaseModel):
    id: int
    user_id: int
    order_no: str
    material_code: str
    quantity: float
    due_date: datetime
    start_date: Optional[datetime] = None
    status: str
    priority: int
    plant_id: Optional[int] = None
    created_at: datetime
    updated_at: datetime

class OperationPlanResponse(BaseModel):
    id: int
    user_id: int
    order_id: int
    operation_seq: int
    resource_code: Optional[str] = None
    start_time: Optional[datetime] = None
    end_time: Optional[datetime] = None
    status: str
    actual_start: Optional[datetime] = None
    actual_end: Optional[datetime] = None
    completed_qty: float
    created_at: datetime
    updated_at: datetime

class ResourceCalendarCreate(BaseModel):
    name: str
    code: str
    workdays: str
    start_time: str
    end_time: str
    break_start: Optional[str] = None
    break_end: Optional[str] = None

class ResourceCalendarResponse(BaseModel):
    id: int
    user_id: int
    name: str
    code: str
    workdays: str
    start_time: str
    end_time: str
    break_start: Optional[str] = None
    break_end: Optional[str] = None
    created_at: datetime
    updated_at: datetime

class InventoryCreate(BaseModel):
    material_code: str
    location: str
    quantity: float
    batch_no: Optional[str] = None
    expiry_date: Optional[datetime] = None

class InventoryResponse(BaseModel):
    id: int
    user_id: int
    material_code: str
    location: str
    quantity: float
    batch_no: Optional[str] = None
    expiry_date: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

class ScheduleRequest(BaseModel):
    order_ids: Optional[List[int]] = None
    resource_codes: Optional[List[str]] = None
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    objective: Optional[str] = "minimize_makespan"
    constraints: Optional[Dict[str, Any]] = None

class ScheduleResponse(BaseModel):
    status: str
    message: Optional[str] = None
    operation_plans: Optional[List[OperationPlanResponse]] = None
    makespan: Optional[float] = None
    total_setup_time: Optional[float] = None
    resource_utilization: Optional[Dict[str, float]] = None
