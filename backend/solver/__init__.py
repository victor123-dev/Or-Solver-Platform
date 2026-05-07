from .highs_adapter import HighsSolver
from .ortools_adapter import OrToolsSolver
from .cbc_adapter import CbcSolver

_solver_registry = {}

def register_solver(solver):
    _solver_registry[solver.name] = solver

def get_solver(name):
    return _solver_registry.get(name)

def get_available_solvers():
    solvers = [
        {"name": "highs", "display_name": "HiGHS", "available": False},
        {"name": "cbc", "display_name": "CBC", "available": False},
        {"name": "ortools", "display_name": "Google OR-Tools", "available": False},
    ]
    for item in solvers:
        solver = _solver_registry.get(item["name"])
        if solver:
            item["available"] = solver.is_available()
    return solvers

register_solver(HighsSolver())
register_solver(OrToolsSolver())
register_solver(CbcSolver())
