"""
DeerFlow Tools for Optimization Modeling

This module defines tools used by DeerFlow agents for:
- Extracting information from business descriptions
- Building mathematical models
- Validating models
- Converting between formats
"""

from langchain.tools import tool
from typing import Dict, List, Any, Optional
import json
import re


# ============================================
# Parser Agent Tools
# ============================================

@tool
def extract_decision_variables(description: str) -> List[Dict[str, Any]]:
    """
    Extract decision variables from business problem description.

    Args:
        description: Business problem description in natural language

    Returns:
        List of decision variables with their properties
    """
    # This is a simplified implementation
    # In production, this would use more sophisticated NLP
    variables = []

    # Look for common patterns like "产品A", "产品B", "x1", "x2"
    patterns = [
        r'产品([A-Z])',
        r'变量([A-Z]|\d+)',
        r'([x|y|z]\d+)',
    ]

    for pattern in patterns:
        matches = re.findall(pattern, description)
        for match in matches:
            var_name = f"x_{match}" if len(match) == 1 else match
            variables.append({
                "name": var_name,
                "type": "continuous",
                "description": f"Decision variable for {match}"
            })

    return variables


@tool
def extract_objective_function(description: str) -> Dict[str, Any]:
    """
    Extract objective function from business problem description.

    Args:
        description: Business problem description

    Returns:
        Objective function with sense and coefficients
    """
    objective = {
        "sense": "maximize",
        "coefficients": {},
        "description": ""
    }

    # Detect optimization direction
    if any(word in description.lower() for word in ["最小化", "minimize", "最少", "降低"]):
        objective["sense"] = "minimize"
    elif any(word in description.lower() for word in ["最大化", "maximize", "最多", "提高"]):
        objective["sense"] = "maximize"

    # Extract profit/cost information
    # Pattern: "利润分别是5元、4元、3元"
    profit_pattern = r'利润.*?(\d+).*?元'
    profits = re.findall(profit_pattern, description)

    for i, profit in enumerate(profits):
        objective["coefficients"][f"x_{chr(65+i)}"] = float(profit)

    return objective


@tool
def extract_constraints(description: str) -> List[Dict[str, Any]]:
    """
    Extract constraints from business problem description.

    Args:
        description: Business problem description

    Returns:
        List of constraints with coefficients, sense, and RHS
    """
    constraints = []

    # Look for constraint patterns
    # Pattern: "总共有100kg原材料"
    resource_pattern = r'总共有(\d+)(kg|小时|个|件)'
    resources = re.findall(resource_pattern, description)

    for i, (amount, unit) in enumerate(resources):
        constraints.append({
            "name": f"c{i+1}",
            "coefficients": {},  # Will be filled by modeler agent
            "sense": "<=",
            "rhs": float(amount),
            "description": f"Resource constraint: {amount}{unit}"
        })

    return constraints


# ============================================
# Modeler Agent Tools
# ============================================

@tool
def build_variable_definition(
    var_info: Dict[str, Any],
    problem_type: str = "LP"
) -> Dict[str, Any]:
    """
    Build a complete variable definition.

    Args:
        var_info: Variable information from parser
        problem_type: LP, MIP, or IP

    Returns:
        Complete variable definition
    """
    variable = {
        "name": var_info.get("name", "x1"),
        "type": "continuous",
        "lower_bound": 0,
        "upper_bound": None,
        "description": var_info.get("description", "")
    }

    # Adjust type based on problem type
    if problem_type == "IP":
        variable["type"] = "integer"
    elif problem_type == "MIP" and "integer" in var_info.get("description", "").lower():
        variable["type"] = "integer"

    return variable


@tool
def build_objective_function(
    objective_info: Dict[str, Any],
    variables: List[Dict[str, Any]]
) -> Dict[str, Any]:
    """
    Build complete objective function.

    Args:
        objective_info: Objective information from parser
        variables: List of variables

    Returns:
        Complete objective function
    """
    objective = {
        "sense": objective_info.get("sense", "maximize"),
        "coefficients": {}
    }

    # Ensure all variables have coefficients
    for var in variables:
        var_name = var["name"]
        objective["coefficients"][var_name] = objective_info.get("coefficients", {}).get(var_name, 0)

    return objective


@tool
def build_constraint(
    constraint_info: Dict[str, Any],
    variables: List[Dict[str, Any]]
) -> Dict[str, Any]:
    """
    Build a complete constraint.

    Args:
        constraint_info: Constraint information from parser
        variables: List of variables

    Returns:
        Complete constraint definition
    """
    constraint = {
        "name": constraint_info.get("name", "c1"),
        "coefficients": {},
        "sense": constraint_info.get("sense", "<="),
        "rhs": constraint_info.get("rhs", 0),
        "description": constraint_info.get("description", "")
    }

    # Initialize coefficients for all variables
    for var in variables:
        var_name = var["name"]
        constraint["coefficients"][var_name] = constraint_info.get("coefficients", ).get(var_name, 0)

    return constraint


# ============================================
# Validator Agent Tools
# ============================================

@tool
def check_model_syntax(model_json: Dict[str, Any]) -> Dict[str, Any]:
    """
    Check if model has correct syntax.

    Args:
        model_json: Model in JSON format

    Returns:
        Validation result with errors and warnings
    """
    errors = []
    warnings = []

    # Check required fields
    required_fields = ["objective", "variables", "constraints"]
    for field in required_fields:
        if field not in model_json:
            errors.append(f"Missing required field: {field}")

    # Check variables
    if "variables" in model_json:
        if not isinstance(model_json["variables"], list):
            errors.append("Variables must be a list")
        elif len(model_json["variables"]) == 0:
            warnings.append("No variables defined")

    # Check objective
    if "objective" in model_json:
        obj = model_json["objective"]
        if "sense" not in obj:
            errors.append("Objective missing 'sense' field")
        if "coefficients" not in obj:
            errors.append("Objective missing 'coefficients' field")

    # Check constraints
    if "constraints" in model_json:
        if not isinstance(model_json["constraints"], list):
            errors.append("Constraints must be a list")

    return {
        "is_valid": len(errors) == 0,
        "errors": errors,
        "warnings": warnings
    }


@tool
def analyze_model_feasibility(model_json: Dict[str, Any]) -> Dict[str, Any]:
    """
    Analyze if model is likely to be feasible.

    Args:
        model_json: Model in JSON format

    Returns:
        Feasibility analysis
    """
    analysis = {
        "likely_feasible": True,
        "issues": [],
        "suggestions": []
    }

    # Check for conflicting constraints
    constraints = model_json.get("constraints", [])

    # Check for unbounded variables
    variables = model_json.get("variables", [])
    unbounded = [v["name"] for v in variables if v.get("upper_bound") is None]

    if unbounded and model_json.get("objective", {}).get("sense") == "maximize":
        analysis["suggestions"].append(
            f"Variables {', '.join(unbounded)} are unbounded. "
            "Consider adding upper bounds to prevent unbounded solutions."
        )

    # Check for redundant constraints
    if len(constraints) > len(variables) * 2:
        analysis["suggestions"].append(
            "Model has many constraints relative to variables. "
            "Some constraints might be redundant."
        )

    return analysis


@tool
def suggest_model_improvements(model_json: Dict[str, Any]) -> List[str]:
    """
    Suggest improvements for the model.

    Args:
        model_json: Model in JSON format

    Returns:
        List of improvement suggestions
    """
    suggestions = []

    variables = model_json.get("variables", [])
    constraints = model_json.get("constraints", [])
    objective = model_json.get("objective", {})

    # Check for zero coefficients in objective
    zero_obj_vars = [
        var for var, coef in objective.get("coefficients", {}).items()
        if coef == 0
    ]

    if zero_obj_vars:
        suggestions.append(
            f"Variables {', '.join(zero_obj_vars)} have zero coefficients in objective. "
            "Consider removing them if they don't appear in constraints."
        )

    # Check for very large/small coefficients
    all_coefs = list(objective.get("coefficients", {}).values())
    for c in constraints:
        all_coefs.extend(c.get("coefficients", {}).values())

    if all_coefs:
        max_coef = max(abs(c) for c in all_coefs if c != 0)
        min_coef = min(abs(c) for c in all_coefs if c != 0)

        if max_coef / min_coef > 1000:
            suggestions.append(
                "Model has coefficients with very different magnitudes. "
                "Consider scaling to improve numerical stability."
            )

    return suggestions


# ============================================
# Formatter Agent Tools
# ============================================

@tool
def convert_json_to_lp(model_json: Dict[str, Any]) -> str:
    """
    Convert JSON model to LP format.

    Args:
        model_json: Model in JSON format

    Returns:
        Model in LP format
    """
    lines = []

    # Objective
    obj = model_json.get("objective", {})
    sense = obj.get("sense", "maximize").capitalize()
    lines.append(sense)
    lines.append("obj:")

    obj_terms = []
    for var, coef in obj.get("coefficients", {}).items():
        if coef != 0:
            sign = "+" if coef >= 0 else "-"
            obj_terms.append(f"{sign} {abs(coef)} {var}")
    lines.append(" ".join(obj_terms))
    lines.append("")

    # Constraints
    lines.append("Subject To")
    for constraint in model_json.get("constraints", []):
        name = constraint.get("name", "c1")
        lines.append(f"{name}:")

        terms = []
        for var, coef in constraint.get("coefficients", {}).items():
            if coef != 0:
                sign = "+" if coef >= 0 else "-"
                terms.append(f"{sign} {abs(coef)} {var}")

        sense = constraint.get("sense", "<=")
        rhs = constraint.get("rhs", 0)
        lines.append(f" {' '.join(terms)} {sense} {rhs}")

    lines.append("")

    # Bounds
    lines.append("Bounds")
    for var in model_json.get("variables", []):
        name = var["name"]
        lb = var.get("lower_bound")
        ub = var.get("upper_bound")

        if lb is not None and ub is not None:
            lines.append(f"{lb} <= {name} <= {ub}")
        elif lb is not None:
            lines.append(f"{lb} <= {name}")
        elif ub is not None:
            lines.append(f"{name} <= {ub}")
        else:
            lines.append(f"{name} free")

    # Variable types
    integers = [v["name"] for v in model_json.get("variables", []) if v.get("type") == "integer"]
    binaries = [v["name"] for v in model_json.get("variables", []) if v.get("type") == "binary"]

    if integers:
        lines.append("")
        lines.append("Generals")
        lines.append(" ".join(integers))

    if binaries:
        lines.append("")
        lines.append("Binaries")
        lines.append(" ".join(binaries))

    lines.append("")
    lines.append("End")

    return "\n".join(lines)


@tool
def convert_json_to_mps(model_json: Dict[str, Any]) -> str:
    """
    Convert JSON model to MPS format.

    Args:
        model_json: Model in JSON format

    Returns:
        Model in MPS format
    """
    lines = []

    # NAME
    lines.append("NAME          MODEL")

    # ROWS
    lines.append("ROWS")
    lines.append(" N  OBJ")

    for constraint in model_json.get("constraints", []):
        name = constraint.get("name", "C1")
        sense_map = {"<=": "L", ">=": "G", "==": "E"}
        mps_sense = sense_map.get(constraint.get("sense", "<="), "L")
        lines.append(f" {mps_sense}  {name}")

    # COLUMNS
    lines.append("COLUMNS")

    obj = model_json.get("objective", {})
    for var in model_json.get("variables", []):
        var_name = var["name"]

        # Objective coefficient
        obj_coef = obj.get("coefficients", {}).get(var_name, 0)
        if obj_coef != 0:
            lines.append(f"    {var_name:<8}  OBJ       {obj_coef}")

        # Constraint coefficients
        for constraint in model_json.get("constraints", []):
            name = constraint.get("name", "")
            coef = constraint.get("coefficients", {}).get(var_name, 0)
            if coef != 0:
                lines.append(f"    {var_name:<8}  {name:<8}  {coef}")

    # RHS
    lines.append("RHS")
    for constraint in model_json.get("constraints", []):
        name = constraint.get("name", "")
        rhs = constraint.get("rhs", 0)
        if rhs != 0:
            lines.append(f"    RHS1      {name:<8}  {rhs}")

    # BOUNDS
    lines.append("BOUNDS")
    for var in model_json.get("variables", []):
        var_name = var["name"]
        var_type = var.get("type", "continuous")
        lb = var.get("lower_bound")
        ub = var.get("upper_bound")

        if var_type == "binary":
            lines.append(f" BV BND1      {var_name}")
        elif var_type == "integer":
            if lb is not None:
                lines.append(f" LI BND1      {var_name}    {lb}")
            if ub is not None:
                lines.append(f" UI BND1      {var_name}    {ub}")
        else:  # continuous
            if lb is not None:
                lines.append(f" LO BND1      {var_name}    {lb}")
            if ub is not None:
                lines.append(f" UP BND1      {var_name}    {ub}")

    lines.append("ENDATA")

    return "\n".join(lines)
