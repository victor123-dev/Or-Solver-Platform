from sqlalchemy import Column, Integer, String, DateTime, Text, Float, Boolean, ForeignKey
from sqlalchemy.orm import relationship
from database import Base
from datetime import datetime

class User(Base):
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    open_id = Column(String, unique=True, nullable=False)
    name = Column(String)
    email = Column(String)
    login_method = Column(String)
    role = Column(String, default="user", nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    last_signed_in = Column(DateTime, default=datetime.utcnow, nullable=False)

class Model(Base):
    __tablename__ = "models"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, nullable=False)
    name = Column(String, nullable=False)
    description = Column(Text)
    problem_type = Column(String, nullable=False)
    input_format = Column(String, nullable=False, default="json")
    model_data = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, nullable=False)

class ParameterPreset(Base):
    __tablename__ = "parameter_presets"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, nullable=False)
    name = Column(String, nullable=False)
    solver = Column(String, nullable=False)
    parameters = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, nullable=False)

class SolveTask(Base):
    __tablename__ = "solve_tasks"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, nullable=False)
    model_id = Column(Integer)
    name = Column(String, nullable=False)
    problem_type = Column(String, nullable=False)
    solver = Column(String, nullable=False)
    status = Column(String, nullable=False, default="queued")
    model_data = Column(Text, nullable=False)
    parameters = Column(Text)
    result = Column(Text)
    objective_value = Column(String)
    solve_time = Column(Integer)
    error_message = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    completed_at = Column(DateTime)

class Plant(Base):
    __tablename__ = "aps_plants"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, nullable=False)
    name = Column(String, nullable=False)
    code = Column(String, unique=True, nullable=False)
    description = Column(Text)
    location = Column(String)
    capacity = Column(Integer)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, nullable=False)

class Resource(Base):
    __tablename__ = "aps_resources"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, nullable=False)
    plant_id = Column(Integer, ForeignKey("aps_plants.id"))
    name = Column(String, nullable=False)
    code = Column(String, unique=True, nullable=False)
    type = Column(String, nullable=False)
    capacity = Column(Float, default=1.0)
    efficiency = Column(Float, default=1.0)
    setup_time = Column(Float, default=0.0)
    available = Column(Boolean, default=True)
    calendar_id = Column(Integer)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, nullable=False)

class Material(Base):
    __tablename__ = "aps_materials"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, nullable=False)
    code = Column(String, unique=True, nullable=False)
    name = Column(String, nullable=False)
    description = Column(Text)
    unit = Column(String, nullable=False, default="个")
    safety_stock = Column(Float, default=0.0)
    lead_time = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, nullable=False)

class BOM(Base):
    __tablename__ = "aps_boms"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, nullable=False)
    parent_code = Column(String, nullable=False)
    component_code = Column(String, nullable=False)
    quantity = Column(Float, nullable=False)
    scrap = Column(Float, default=0.0)
    offset_days = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, nullable=False)

class Routing(Base):
    __tablename__ = "aps_routings"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, nullable=False)
    material_code = Column(String, nullable=False)
    operation_seq = Column(Integer, nullable=False)
    operation_name = Column(String, nullable=False)
    resource_code = Column(String)
    setup_time = Column(Float, default=0.0)
    run_time = Column(Float, nullable=False)
    queue_time = Column(Float, default=0.0)
    wait_time = Column(Float, default=0.0)
    move_time = Column(Float, default=0.0)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, nullable=False)

class ProductionOrder(Base):
    __tablename__ = "aps_production_orders"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, nullable=False)
    order_no = Column(String, unique=True, nullable=False)
    material_code = Column(String, nullable=False)
    quantity = Column(Float, nullable=False)
    due_date = Column(DateTime, nullable=False)
    start_date = Column(DateTime)
    status = Column(String, nullable=False, default="planned")
    priority = Column(Integer, default=0)
    plant_id = Column(Integer)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, nullable=False)

class OperationPlan(Base):
    __tablename__ = "aps_operation_plans"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, nullable=False)
    order_id = Column(Integer, ForeignKey("aps_production_orders.id"))
    operation_seq = Column(Integer, nullable=False)
    resource_code = Column(String)
    start_time = Column(DateTime)
    end_time = Column(DateTime)
    status = Column(String, nullable=False, default="pending")
    actual_start = Column(DateTime)
    actual_end = Column(DateTime)
    completed_qty = Column(Float, default=0.0)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, nullable=False)

class ResourceCalendar(Base):
    __tablename__ = "aps_resource_calendars"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, nullable=False)
    name = Column(String, nullable=False)
    code = Column(String, unique=True, nullable=False)
    workdays = Column(String, nullable=False)
    start_time = Column(String, nullable=False)
    end_time = Column(String, nullable=False)
    break_start = Column(String)
    break_end = Column(String)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, nullable=False)

class Inventory(Base):
    __tablename__ = "aps_inventories"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, nullable=False)
    material_code = Column(String, nullable=False)
    location = Column(String, nullable=False)
    quantity = Column(Float, nullable=False)
    batch_no = Column(String)
    expiry_date = Column(DateTime)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, nullable=False)
