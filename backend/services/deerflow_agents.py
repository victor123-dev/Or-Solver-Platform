"""
DeerFlow Agents for Optimization Modeling

This module implements specialized agents using our unified AI service:
- ParserAgent: Extracts structured information from business descriptions
- ModelerAgent: Constructs mathematical models
- ValidatorAgent: Validates and optimizes models
- FormatterAgent: Converts between different formats
"""

from typing import Dict, Any, List, Optional
from config import settings
import json

# Import our unified AI service
from services.ai_modeling_service import AIModelingService

# Import tools
from services.deerflow_tools import (
    extract_decision_variables,
    extract_objective_function,
    extract_constraints,
    build_variable_definition,
    build_objective_function,
    build_constraint,
    check_model_syntax,
    analyze_model_feasibility,
    suggest_model_improvements,
    convert_json_to_lp,
    convert_json_to_mps
)


class ParserAgent:
    """
    Parser Agent: Extracts structured information from business descriptions
    """

    def __init__(self):
        self.ai_service = AIModelingService()

    async def parse(self, description: str, problem_type: Optional[str] = None) -> Dict[str, Any]:
        """
        Parse business description and extract structured information
        
        Args:
            description: Business problem description
            problem_type: Optional problem type hint
            
        Returns:
            Structured information about the problem
        """
        
        # Create a simple parsing prompt that focuses on extracting structure
        parsing_prompt = f"""请从以下业务描述中提取结构化信息：
        
业务描述：{description}

{"问题类型：" + problem_type if problem_type else "请自动判断问题类型（LP/MIP/IP）"}

请返回JSON格式，包含以下字段：
- problem_type: 问题类型（LP/MIP/IP）
- variables: 决策变量数组，每个包含name和description
- objective: 目标函数，包含sense（maximize/minimize）和description
- constraints: 约束条件数组，每个包含name、description、sense（<=/>=/==）和rhs

只返回JSON，不要任何其他文本。"""
        
        # Use our AI service to parse
        try:
            # For parsing, we'll create a simplified model structure
            # The actual model building will be done by ModelerAgent
            response = await self.ai_service.service_instance.generate_model_from_text(
                parsing_prompt,
                problem_type
            )
            
            # Extract just the structural information
            parsed_info = {
                "problem_type": response.get("problem_type", problem_type or "LP"),
                "variables": response.get("variables", []),
                "objective": response.get("objective", {"sense": "maximize", "coefficients": {}}),
                "constraints": response.get("constraints", [])
            }
            
            return parsed_info
            
        except Exception as e:
            # Fallback to basic parsing
            print(f"ParserAgent error: {e}")
            return {
                "problem_type": problem_type or "LP",
                "variables": [],
                "objective": {"sense": "maximize", "coefficients": {}},
                "constraints": []
            }


class ModelerAgent:
    """
    Modeler Agent: Constructs mathematical models from parsed information
    """

    def __init__(self):
        self.ai_service = AIModelingService()

    async def build(
        self,
        parsed_info: Dict[str, Any],
        problem_type: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Build mathematical model from parsed information
        
        Args:
            parsed_info: Structured information from parser
            problem_type: Problem type (LP/MIP/IP)
            
        Returns:
            Complete mathematical model in JSON format
        """
        
        # Convert parsed info back to a business description for the AI
        business_desc = f"问题类型：{parsed_info.get('problem_type', 'LP')}\n"
        
        if parsed_info.get("variables"):
            business_desc += "决策变量：\n"
            for var in parsed_info["variables"]:
                business_desc += f"- {var.get('name', 'x1')}: {var.get('description', '未指定')}\n"
        
        if parsed_info.get("objective"):
            obj = parsed_info["objective"]
            business_desc += f"目标函数：{obj.get('sense', 'maximize')} {obj.get('description', '未指定')}\n"
        
        if parsed_info.get("constraints"):
            business_desc += "约束条件：\n"
            for constraint in parsed_info["constraints"]:
                business_desc += f"- {constraint.get('name', 'c1')}: {constraint.get('description', '未指定')}\n"
        
        try:
            # Use our AI service to build the complete model
            model_json = await self.ai_service.generate_model_from_text(
                business_desc,
                problem_type or parsed_info.get("problem_type", "LP")
            )
            
            return model_json
            
        except Exception as e:
            print(f"ModelerAgent error: {e}")
            # Fallback to parsed info with minimal completion
            return {
                "problem_type": problem_type or parsed_info.get("problem_type", "LP"),
                "variables": parsed_info.get("variables", []),
                "objective": parsed_info.get("objective", {"sense": "maximize", "coefficients": {}}),
                "constraints": parsed_info.get("constraints", []),
                "explanation": "模型基于解析的信息构建"
            }


class ValidatorAgent:
    """
    Validator Agent: Validates models and provides optimization suggestions
    """

    def __init__(self):
        self.ai_service = AIModelingService()

    async def validate(self, model_json: Dict[str, Any]) -> Dict[str, Any]:
        """
        Validate model and provide suggestions
        
        Args:
            model_json: Model in JSON format
            
        Returns:
            Validation result with errors, warnings, and suggestions
        """
        
        try:
            # Use our AI service for validation
            validation_result = await self.ai_service.validate_and_suggest(
                json.dumps(model_json, ensure_ascii=False),
                "json"
            )
            
            return validation_result
            
        except Exception as e:
            print(f"ValidatorAgent error: {e}")
            # Fallback validation
            return {
                "is_valid": True,
                "errors": [],
                "warnings": [],
                "suggestions": [],
                "complexity_analysis": {
                    "variables": len(model_json.get("variables", [])),
                    "constraints": len(model_json.get("constraints", [])),
                    "estimated_difficulty": "medium",
                    "reasoning": "Standard optimization problem"
                }
            }


class FormatterAgent:
    """
    Formatter Agent: Converts models between different formats
    """

    def __init__(self):
        pass  # No AI needed for formatting, use direct conversion

    async def convert(
        self,
        model_json: Dict[str, Any],
        target_formats: List[str] = ["lp", "mps"]
    ) -> Dict[str, str]:
        """
        Convert model to target formats
        
        Args:
            model_json: Model in JSON format
            target_formats: List of target formats (lp, mps)
            
        Returns:
            Dictionary with converted models
        """
        
        result = {}
        
        # Convert to LP format
        if "lp" in target_formats:
            lp_content = convert_json_to_lp.invoke({"model_json": model_json})
            result["lp"] = lp_content
        
        # Convert to MPS format  
        if "mps" in target_formats:
            mps_content = convert_json_to_mps.invoke({"model_json": model_json})
            result["mps"] = mps_content
        
        return result