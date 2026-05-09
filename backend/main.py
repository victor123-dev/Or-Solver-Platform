from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routes import auth, solver, model, task, preset, ai_modeling
from database import init_db
from models import Base
import uvicorn
import os
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

app = FastAPI(title="Advanced Planning and Scheduling System", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/api/auth", tags=["auth"])
app.include_router(solver.router, prefix="/api/solver", tags=["solver"])
app.include_router(model.router, prefix="/api/model", tags=["model"])
app.include_router(task.router, prefix="/api/task", tags=["task"])
app.include_router(preset.router, prefix="/api/preset", tags=["preset"])
app.include_router(ai_modeling.router, prefix="/api/ai-modeling", tags=["ai-modeling"])

@app.get("/")
def read_root():
    return {"message": "Advanced Planning and Scheduling System API"}

if __name__ == "__main__":
    init_db()
    port = int(os.getenv("PORT", 8000))
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=True)
