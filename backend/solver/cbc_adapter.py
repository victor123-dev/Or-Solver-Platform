import json
import time
from typing import Dict, Any
from schemas import JsonModelData, SolverParameters, SolveResult

class CbcSolver:
    name = "cbc"
    display_name = "CBC"
    
    def __init__(self):
        self._pulp = None
    
    def _load_pulp(self):
        if self._pulp is None:
            try:
                import pulp
                self._pulp = pulp
            except ImportError:
                raise RuntimeError("pulp is not installed")
        return self._pulp
    
    def is_available(self):
        try:
            pulp = self._load_pulp()
            solver = pulp.PULP_CBC_CMD(msg=False)
            return True
        except Exception:
            return False
    
    def solve(self, model_data: str, input_format: str, problem_type: str, parameters: SolverParameters = None) -> SolveResult:
        start_time = time.time()
        solver_output = ""
        
        try:
            pulp = self._load_pulp()
            
            if input_format == "json":
                json_data = json.loads(model_data)
                problem = self._json_to_pulp(json_data, problem_type)
            else:
                raise ValueError("CBC only supports JSON input format")
            
            solver_options = []
            if parameters:
                if parameters.time_limit:
                    solver_options.append(f"timeLimit={parameters.time_limit}")
                if parameters.mip_gap is not None:
                    solver_options.append(f"ratioGap={parameters.mip_gap}")
                if parameters.presolve is not None and not parameters.presolve:
                    solver_options.append("preSolveOff")
                if parameters.threads:
                    solver_options.append(f"threads={parameters.threads}")
            
            import tempfile
            import os
            with tempfile.NamedTemporaryFile(mode='w', suffix='.log', delete=False) as f:
                log_file = f.name
            
            try:
                solver = pulp.PULP_CBC_CMD(msg=False, options=solver_options, logPath=log_file)
                status = problem.solve(solver)
                
                with open(log_file, 'r') as f:
                    solver_output = f.read()
            finally:
                os.unlink(log_file)
            
            solve_time_ms = int((time.time() - start_time) * 1000)
            
            status_map = {
                pulp.LpStatusOptimal: "optimal",
                pulp.LpStatusInfeasible: "infeasible",
                pulp.LpStatusUnbounded: "unbounded",
                pulp.LpStatusNotSolved: "error",
            }
            
            result_status = status_map.get(problem.status, "error")
            
            variables = {}
            if result_status in ["optimal", "time_limit"]:
                for var in problem.variables():
                    variables[var.name] = pulp.value(var)
            
            iterations = None
            nodes = None
            gap = None
            
            import re
            for line in solver_output.split('\n'):
                iter_match = re.search(r'Total iterations:\s*(\d+)', line)
                if not iter_match:
                    iter_match = re.search(r'(\d+)\s+iterations', line)
                if iter_match:
                    iterations = int(iter_match.group(1))
                
                nodes_match = re.search(r'Enumerated nodes:\s*(\d+)', line)
                if nodes_match:
                    nodes = int(nodes_match.group(1))
                
                gap_match = re.search(r'Gap[:\s]*([\d.]+)', line, re.IGNORECASE)
                if gap_match:
                    gap = float(gap_match.group(1))
                    if gap > 1:
                        gap = gap / 100.0
            
            return SolveResult(
                status=result_status,
                objective_value=pulp.value(problem.objective) if result_status in ["optimal", "time_limit"] else None,
                variables=variables,
                solve_time_ms=solve_time_ms,
                iterations=iterations,
                nodes=nodes,
                gap=gap,
                message=f"CBC: {pulp.LpStatus[problem.status]}"
            )
        
        except Exception as e:
            solve_time_ms = int((time.time() - start_time) * 1000)
            return SolveResult(
                status="error",
                solve_time_ms=solve_time_ms,
                message=f"CBC error: {str(e)}"
            )
    
    def _json_to_pulp(self, data: JsonModelData, problem_type: str) -> Any:
        pulp = self._load_pulp()
        
        sense = pulp.LpMinimize if data["objective"]["sense"] == "minimize" else pulp.LpMaximize
        problem = pulp.LpProblem("OR_Problem", sense)
        
        variables = {}
        for v in data["variables"]:
            var_type = pulp.LpContinuous
            if v["type"] == "integer":
                var_type = pulp.LpInteger
            elif v["type"] == "binary":
                var_type = pulp.LpBinary
            
            lb = v.get("lower_bound", 0)
            ub = v.get("upper_bound", None)
            
            variables[v["name"]] = pulp.LpVariable(
                name=v["name"],
                lowBound=lb,
                upBound=ub,
                cat=var_type
            )
        
        objective_expr = pulp.lpSum(
            coeff * variables[var_name] 
            for var_name, coeff in data["objective"]["coefficients"].items()
        )
        problem.setObjective(objective_expr)
        
        for constraint in data["constraints"]:
            name = constraint.get("name", f"c{len(problem.constraints) + 1}")
            expr = pulp.lpSum(
                coeff * variables[var_name] 
                for var_name, coeff in constraint["coefficients"].items()
            )
            sense = constraint["sense"]
            rhs = constraint["rhs"]
            
            if sense == "<=":
                problem += (expr <= rhs, name)
            elif sense == ">=":
                problem += (expr >= rhs, name)
            elif sense == "==":
                problem += (expr == rhs, name)
        
        return problem
