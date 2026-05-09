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
    role = Column(String, default="user")
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

class ParameterPreset(Base):
    __tablename__ = "parameter_presets"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, nullable=False)
    name = Column(String, nullable=False)
    solver = Column(String, nullable=False)
    parameters = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, nullable=False)

class Model(Base):
    __tablename__ = "models"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, nullable=False)
    name = Column(String, nullable=False)
    description = Column(String)
    problem_type = Column(String, nullable=False)
    input_format = Column(String, nullable=False)  # json, lp, mps
    model_data = Column(Text, nullable=False)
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
    # File management fields
    input_files = Column(Text)  # JSON array of input file paths/info
    output_files = Column(Text)  # JSON array of output file paths/info
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    completed_at = Column(DateTime)

class AIGeneratedModel(Base):
    __tablename__ = "ai_generated_models"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, nullable=False)
    name = Column(String, nullable=False)
    description = Column(String)
    source_type = Column(String, nullable=False)  # text, document
    source_file = Column(String)  # path to uploaded file if source_type is document
    problem_type = Column(String, nullable=False)
    model_json = Column(Text, nullable=False)
    model_lp = Column(Text)
    model_mps = Column(Text)
    explanation = Column(Text)
    variables_count = Column(Integer, default=0)
    constraints_count = Column(Integer, default=0)
    is_validated = Column(Boolean, default=False)
    validation_result = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, nullable=False)