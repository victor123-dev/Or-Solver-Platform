import json
import time
from typing import Dict, Any
from schemas import JsonModelData, SolverParameters, SolveResult

class OrToolsSolver:
    name = "ortools"
    display_name = "Google OR-Tools"
    
    def __init__(self):
        self._ortools = None
    
    def _load_ortools(self):
        if self._ortools is None:
            try:
                from ortools.linear_solver import pywraplp
                self._ortools = pywraplp
            except ImportError:
                raise RuntimeError("ortools is not installed")
        return self._ortools
    
    def is_available(self):
        try:
            self._load_ortools()
            return True
        except Exception:
            return False
    
    def solve(self, model_data: str, input_format: str, problem_type: str, parameters: SolverParameters = None) -> SolveResult:
        start_time = time.time()
        
        try:
            pywraplp = self._load_ortools()
            
            if input_format == "json":
                json_data = json.loads(model_data)
            else:
                raise ValueError("OR-Tools adapter only supports JSON format")
            
            if problem_type == "LP":
                solver = pywraplp.Solver.CreateSolver("GLOP")
            else:
                solver = pywraplp.Solver.CreateSolver("CBC")
                if not solver:
                    solver = pywraplp.Solver.CreateSolver("SCIP")
            
            if not solver:
                raise RuntimeError("Could not create solver")
            
            if parameters:
                if parameters.time_limit:
                    solver.SetTimeLimit(int(parameters.time_limit * 1000))
                if parameters.threads:
                    solver.SetNumThreads(parameters.threads)
            
            variables = {}
            for var in json_data["variables"]:
                if var["type"] == "continuous":
                    v = solver.NumVar(-solver.infinity() if var.get("lower_bound") is None else var["lower_bound"],
                                    solver.infinity() if var.get("upper_bound") is None else var["upper_bound"],
                                    var["name"])
                elif var["type"] == "integer":
                    v = solver.IntVar(-solver.infinity() if var.get("lower_bound") is None else var["lower_bound"],
                                    solver.infinity() if var.get("upper_bound") is None else var["upper_bound"],
                                    var["name"])
                elif var["type"] == "binary":
                    v = solver.BoolVar(var["name"])
                else:
                    v = solver.NumVar(0, solver.infinity(), var["name"])
                variables[var["name"]] = v
            
            objective = solver.Objective()
            for var_name, coeff in json_data["objective"]["coefficients"].items():
                if var_name in variables:
                    objective.SetCoefficient(variables[var_name], coeff)
            
            if json_data["objective"]["sense"] == "minimize":
                objective.SetMinimization()
            else:
                objective.SetMaximization()
            
            for constraint in json_data["constraints"]:
                ct = solver.RowConstraint(-solver.infinity(), solver.infinity(), constraint.get("name", ""))
                for var_name, coeff in constraint["coefficients"].items():
                    if var_name in variables:
                        ct.SetCoefficient(variables[var_name], coeff)
                rhs = constraint["rhs"]
                sense = constraint["sense"]
                if sense == "<=":
                    ct.SetUb(rhs)
                elif sense == ">=":
                    ct.SetLb(rhs)
                elif sense == "=" or sense == "==":
                    ct.SetLb(rhs)
                    ct.SetUb(rhs)
            
            status = solver.Solve()
            
            solve_time_ms = int((time.time() - start_time) * 1000)
            
            status_map = {
                pywraplp.Solver.OPTIMAL: "optimal",
                pywraplp.Solver.INFEASIBLE: "infeasible",
                pywraplp.Solver.UNBOUNDED: "unbounded",
                pywraplp.Solver.FEASIBLE: "optimal",
            }
            
            result_status = status_map.get(status, "error")
            
            var_values = {}
            if status == pywraplp.Solver.OPTIMAL or status == pywraplp.Solver.FEASIBLE:
                for name, var in variables.items():
                    var_values[name] = var.solution_value()
            
            return SolveResult(
                status=result_status,
                objective_value=objective.Value() if result_status in ["optimal", "time_limit"] else None,
                variables=var_values,
                solve_time_ms=solve_time_ms,
                iterations=solver.iterations(),
                nodes=solver.nodes() if hasattr(solver, 'nodes') else None,
                gap=None,
                message=f"OR-Tools: {result_status}"
            )
        
        except Exception as e:
            solve_time_ms = int((time.time() - start_time) * 1000)
            return SolveResult(
                status="error",
                solve_time_ms=solve_time_ms,
                message=f"OR-Tools error: {str(e)}"
            )
