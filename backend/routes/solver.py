from fastapi import APIRouter, Depends
from solver import get_available_solvers
from solver.examples import example_problems
from schemas import SolverInfo, ExampleProblem

router = APIRouter()

@router.get("/list", response_model=list[SolverInfo])
def list_solvers():
    return get_available_solvers()

@router.get("/examples", response_model=list[ExampleProblem])
def get_examples():
    return example_problems
