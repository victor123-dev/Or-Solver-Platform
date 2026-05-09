import json
import time
import tempfile
import os
from typing import Dict, Any
from schemas import JsonModelData, SolverParameters, SolveResult

class HighsSolver:
    name = "highs"
    display_name = "HiGHS"

    def __init__(self):
        self._highs = None

    def _load_highs(self):
        if self._highs is None:
            try:
                import highspy
                self._highs = highspy
            except ImportError:
                raise RuntimeError("highspy is not installed")
        return self._highs

    def is_available(self):
        try:
            self._load_highs()
            return True
        except Exception:
            return False

    def solve(self, model_data: str, input_format: str, problem_type: str, parameters: SolverParameters = None) -> SolveResult:
        start_time = time.time()

        try:
            highs = self._load_highs()

            if input_format == "json":
                json_data = json.loads(model_data)
                lp_string = self._json_to_lp(json_data)
            elif input_format in ["lp", "mps"]:
                # For LP and MPS formats, use the model_data directly
                lp_string = model_data
            else:
                raise ValueError(f"Unsupported input format: {input_format}")

            h = highs.Highs()

            with tempfile.NamedTemporaryFile(mode='w', suffix='.lp', delete=False) as f:
                f.write(lp_string)
                lp_file = f.name

            try:
                h.readModel(lp_file)
            finally:
                os.unlink(lp_file)

            if parameters:
                if parameters.time_limit:
                    h.setOptionValue("time_limit", parameters.time_limit)
                if parameters.mip_gap is not None:
                    h.setOptionValue("mip_rel_gap", parameters.mip_gap)
                if parameters.presolve is not None:
                    h.setOptionValue("presolve", "on" if parameters.presolve else "off")
                if parameters.threads:
                    h.setOptionValue("threads", parameters.threads)
                if parameters.max_iterations:
                    h.setOptionValue("simplex_iteration_limit", parameters.max_iterations)

            h.run()

            solve_time_ms = int((time.time() - start_time) * 1000)

            model_status = h.getModelStatus()

            result_status = "error"
            if model_status == highs.HighsModelStatus.kOptimal:
                result_status = "optimal"
            elif model_status == highs.HighsModelStatus.kInfeasible:
                result_status = "infeasible"
            elif model_status == highs.HighsModelStatus.kUnbounded:
                result_status = "unbounded"
            elif model_status == highs.HighsModelStatus.kTimeLimit:
                result_status = "time_limit"

            variables = {}
            if result_status in ["optimal", "time_limit"]:
                var_names = h.allVariableNames()
                var_values = h.allVariableValues()
                for i, name in enumerate(var_names):
                    variables[name] = var_values[i]

            try:
                info_val = h.getInfoValue("simplex_iteration_count")
                iterations = int(info_val)
            except:
                iterations = None

            try:
                nodes = None
                gap = None
            except:
                nodes = None
                gap = None

            return SolveResult(
                status=result_status,
                objective_value=h.getObjectiveValue() if result_status in ["optimal", "time_limit"] else None,
                variable_values=variables,
                solve_time_ms=solve_time_ms,
                iterations=iterations,
                nodes=nodes,
                gap=gap,
                message=f"HiGHS: {model_status}"
            )

        except Exception as e:
            solve_time_ms = int((time.time() - start_time) * 1000)
            return SolveResult(
                status="error",
                solve_time_ms=solve_time_ms,
                message=f"HiGHS error: {str(e)}"
            )

    def _json_to_lp(self, data: JsonModelData) -> str:
        lines = []

        sense = "Minimize" if data["objective"]["sense"] == "minimize" else "Maximize"
        lines.append(sense)
        lines.append("  obj: " + self._format_linear_expression(data["objective"]["coefficients"]))

        lines.append("Subject To")
        for i, constraint in enumerate(data["constraints"]):
            name = constraint.get("name", f"c{i+1}")
            expr = self._format_linear_expression(constraint["coefficients"])
            sense_symbol = constraint['sense']
            if sense_symbol == "==":
                sense_symbol = "="
            lines.append(f"  {name}: {expr} {sense_symbol} {constraint['rhs']}")

        has_bounds = any(v.get("lower_bound") is not None or v.get("upper_bound") is not None for v in data["variables"])
        if has_bounds:
            lines.append("Bounds")
            for v in data["variables"]:
                lb = v.get("lower_bound", 0)
                ub = v.get("upper_bound", None)
                if ub is None:
                    lines.append(f"  {v['name']} >= {lb}")
                else:
                    lines.append(f"  {lb} <= {v['name']} <= {ub}")

        int_vars = [v["name"] for v in data["variables"] if v["type"] == "integer"]
        bin_vars = [v["name"] for v in data["variables"] if v["type"] == "binary"]

        if int_vars:
            lines.append("Generals")
            lines.append("  " + " ".join(int_vars))
        if bin_vars:
            lines.append("Binaries")
            lines.append("  " + " ".join(bin_vars))

        lines.append("End")
        return "\n".join(lines)

    def _format_linear_expression(self, coefficients: Dict[str, float]) -> str:
        terms = []
        for var_name, coeff in sorted(coefficients.items()):
            if coeff == 0:
                continue
            if not terms:
                if coeff == 1:
                    terms.append(var_name)
                elif coeff == -1:
                    terms.append(f"- {var_name}")
                elif coeff < 0:
                    terms.append(f"- {abs(coeff)} {var_name}")
                else:
                    terms.append(f"{coeff} {var_name}")
            else:
                if coeff == 1:
                    terms.append(f"+ {var_name}")
                elif coeff == -1:
                    terms.append(f"- {var_name}")
                elif coeff < 0:
                    terms.append(f"- {abs(coeff)} {var_name}")
                else:
                    terms.append(f"+ {coeff} {var_name}")
        return " ".join(terms) or "0"
