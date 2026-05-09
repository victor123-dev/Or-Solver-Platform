"""AI Modeling Service with support for multiple LLM providers"""

import json
import re
from typing import Dict, Any, Optional
from config import settings

# Try to import Qwen service first
try:
    from services.qwen_service import QwenService
    QWEN_AVAILABLE = True
except ImportError:
    QWEN_AVAILABLE = False
    print("Warning: Qwen service not available.")

# Try to import Anthropic service as fallback
try:
    from anthropic import Anthropic
    ANTHROPIC_AVAILABLE = True
except ImportError:
    ANTHROPIC_AVAILABLE = False
    print("Warning: anthropic package not installed. AI features will not work.")


class AIModelingService:
    """Service for AI-powered optimization model generation with multi-LLM support"""

    def __init__(self):
        self.service_type = None
        self.service_instance = None
        
        # Initialize Qwen service if available and configured
        if QWEN_AVAILABLE and settings.QWEN_API_KEY:
            self.service_type = "qwen"
            self.service_instance = QwenService()
            print("Using Qwen service")
        # Fallback to Anthropic if available
        elif ANTHROPIC_AVAILABLE and settings.ANTHROPIC_API_KEY:
            self.service_type = "anthropic"
            if not settings.ANTHROPIC_API_KEY:
                raise ValueError("ANTHROPIC_API_KEY is not set in environment variables")
            self.service_instance = Anthropic(api_key=settings.ANTHROPIC_API_KEY)
            print("Using Anthropic service (fallback)")
        else:
            raise ImportError("No AI service available. Please install required packages and set API keys.")
        
        self.model = settings.AI_MODEL
        self.max_tokens = settings.AI_MAX_TOKENS
        self.temperature = settings.AI_TEMPERATURE

    async def generate_model_from_text(
        self,
        description: str,
        problem_type: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Generate optimization model from text description
        
        Args:
            description: Business problem description
            problem_type: Optional problem type hint (LP/MIP/IP)
            
        Returns:
            Dictionary containing model in multiple formats and explanation
        """
        if self.service_type == "qwen":
            return await self.service_instance.generate_model_from_text(description, problem_type)
        else:
            # Anthropic implementation (existing code)
            system_prompt = """你是一个运筹优化专家，擅长将业务问题转换为数学规划模型。

任务：根据用户的业务描述，构建LP/MIP/IP数学模型，并输出MPS和LP格式。

输出要求：
1. 分析问题类型（LP/MIP/IP）
2. 定义决策变量
3. 构建目标函数
4. 列出所有约束条件
5. 生成标准MPS格式
6. 生成标准LP格式
7. 提供详细的模型解释

输出格式（JSON）：
{
  "problem_type": "LP/MIP/IP",
  "variables": [{"name": "x1", "type": "continuous/integer/binary", "lower_bound": 0, "upper_bound": null, "description": "变量含义"}],
  "objective": {"sense": "maximize/minimize", "coefficients": {"x1": 5.0}},
  "constraints": [{"name": "c1", "coefficients": {"x1": 2.0}, "sense": "<=", "rhs": 10}],
  "model_mps": "MPS格式字符串",
  "model_lp": "LP格式字符串",
  "explanation": "模型解释"
}

注意：
- 变量名使用简洁的标识符（x1, x2等）
- 约束名使用c1, c2等
- MPS格式必须严格遵循标准格式
- LP格式必须包含Maximize/Minimize, Subject To, Bounds, End等部分
- 解释要用业务语言，让非技术人员也能理解"""

            user_prompt = f"""业务问题描述：
{description}

{"问题类型提示：" + problem_type if problem_type else "请自动判断问题类型（LP/MIP/IP）"}

请生成完整的数学规划模型。"""
            
            response = self.service_instance.messages.create(
                model=self.model,
                max_tokens=self.max_tokens,
                temperature=self.temperature,
                system=system_prompt,
                messages=[{"role": "user", "content": user_prompt}]
            )
            
            # Parse AI response
            result = self._parse_ai_response(response.content[0].text)
            return result

    async def generate_model_from_document(
        self,
        document_content: str,
        file_type: str,
        problem_type: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Generate optimization model from document content
        
        Args:
            document_content: Extracted text from document
            file_type: Document type (pdf, docx, md)
            problem_type: Optional problem type hint
            
        Returns:
            Dictionary containing model in multiple formats and explanation
        """
        if self.service_type == "qwen":
            return await self.service_instance.generate_model_from_document(document_content, file_type, problem_type)
        else:
            # Anthropic implementation (existing code)
            system_prompt = """你是一个运筹优化专家，擅长从业务文档中提取信息并构建数学规划模型。

任务：
1. 阅读并理解文档内容
2. 识别关键信息：目标、约束、决策变量
3. 构建数学模型
4. 生成MPS和LP格式

输出格式同文本生成任务，必须包含：
- problem_type
- variables (数组)
- objective (对象)
- constraints (数组)
- model_mps (字符串)
- model_lp (字符串)
- explanation (字符串)"""

            user_prompt = f"""文档类型：{file_type}

文档内容：
{document_content[:4000]}  # 限制长度避免超出token限制

{"问题类型提示：" + problem_type if problem_type else "请自动判断问题类型"}

请从文档中提取信息并生成数学规划模型。"""
            
            response = self.service_instance.messages.create(
                model=self.model,
                max_tokens=self.max_tokens,
                temperature=self.temperature,
                system=system_prompt,
                messages=[{"role": "user", "content": user_prompt}]
            )
            
            result = self._parse_ai_response(response.content[0].text)
            return result

    async def validate_and_suggest(
        self,
        model_data: str,
        input_format: str
    ) -> Dict[str, Any]:
        """
        Validate model and provide optimization suggestions
        
        Args:
            model_data: Model data in json/lp/mps format
            input_format: Format of the model data
            
        Returns:
            Validation result with errors, warnings, and suggestions
        """
        if self.service_type == "qwen":
            return await self.service_instance.validate_and_suggest(model_data, input_format)
        else:
            # Anthropic implementation (existing code)
            system_prompt = """你是一个运筹优化专家，负责审查和优化数学规划模型。

任务：
1. 检查模型的正确性（语法、逻辑）
2. 识别潜在问题（冗余约束、不可行性）
3. 提供优化建议（模型简化、性能改进）
4. 评估求解难度

输出JSON格式：
{
  "is_valid": true/false,
  "errors": ["错误1", "错误2"],
  "warnings": ["警告1"],
  "suggestions": ["建议1", "建议2"],
  "complexity_analysis": {
    "variables": 10,
    "constraints": 5,
    "estimated_difficulty": "easy/medium/hard",
    "reasoning": "难度评估理由"
  }
}"""

            user_prompt = f"""模型格式：{input_format}

模型内容：
{model_data[:4000]}

请验证模型并提供优化建议。"""
            
            response = self.service_instance.messages.create(
                model=self.model,
                max_tokens=2048,
                temperature=self.temperature,
                system=system_prompt,
                messages=[{"role": "user", "content": user_prompt}]
            )
            
            result = json.loads(self._extract_json(response.content[0].text))
            return result

    async def modify_model(
        self,
        current_model: str,
        modification_request: str,
        input_format: str
    ) -> Dict[str, Any]:
        """
        Modify model based on user request
        
        Args:
            current_model: Current model data
            modification_request: User's modification request
            input_format: Format of current model
            
        Returns:
            Modified model in multiple formats with explanation
        """
        if self.service_type == "qwen":
            return await self.service_instance.modify_model(current_model, modification_request, input_format)
        else:
            # Anthropic implementation (existing code)
            system_prompt = """你是一个运筹优化专家，负责根据用户要求修改数学规划模型。

任务：
1. 理解当前模型
2. 理解用户的修改要求
3. 应用修改并保持模型一致性
4. 生成修改后的模型（JSON、LP、MPS格式）
5. 解释所做的修改

输出JSON格式：
{
  "modified_model_json": {...},
  "modified_model_lp": "...",
  "modified_model_mps": "...",
  "changes_explanation": "修改说明"
}"""

            user_prompt = f"""当前模型（ {input_format}格式）：
{current_model[:3000]}

修改要求：
{modification_request}

请应用修改并生成新模型。"""
            
            response = self.service_instance.messages.create(
                model=self.model,
                max_tokens=self.max_tokens,
                temperature=self.temperature,
                system=system_prompt,
                messages=[{"role": "user", "content": user_prompt}]
            )
            
            result = self._parse_ai_response(response.content[0].text)
            return result

    def _parse_ai_response(self, text: str) -> Dict[str, Any]:
        """Parse AI response and extract JSON"""
        json_str = self._extract_json(text)
        data = json.loads(json_str)

        # Ensure all required fields are present
        required_fields = ["problem_type", "variables", "objective", "constraints", "explanation"]
        for field in required_fields:
            if field not in data:
                raise ValueError(f"AI response missing required field: {field}")

        # Generate LP and MPS if not provided
        if "model_lp" not in data or not data["model_lp"]:
            data["model_lp"] = self._generate_lp_format(data)
        
        if "model_mps" not in data or not data["model_mps"]:
            data["model_mps"] = self._generate_mps_format(data)
        
        return data

    def _extract_json(self, text: str) -> str:
        """Extract JSON from text"""
        # Try to find JSON code block
        json_match = re.search(r'```json\s*\n(.*?)\n```', text, re.DOTALL)
        if json_match:
            return json_match.group(1)
        
        # Try to find bare JSON
        json_match = re.search(r'\{.*\}', text, re.DOTALL)
        if json_match:
            return json_match.group(0)
        
        raise ValueError("Could not extract JSON from AI response")

    def _generate_lp_format(self, model_data: Dict[str, Any]) -> str:
        """Generate LP format from JSON model data"""
        lines = []
        
        # Objective
        obj = model_data["objective"]
        sense = obj.get("sense", "maximize").capitalize()
        lines.append(sense)
        lines.append("obj:")
        
        obj_terms = []
        for var, coef in obj.get("coefficients", {}).items():
            if coef >= 0:
                obj_terms.append(f"+ {coef} {var}")
            else:
                obj_terms.append(f"- {abs(coef)} {var}")
        lines.append(" ".join(obj_terms))
        lines.append("")
        
        # Constraints
        lines.append("Subject To")
        for i, constraint in enumerate(model_data.get("constraints", [])):
            name = constraint.get("name", f"c{i+1}")
            lines.append(f"{name}:")
            
            terms = []
            for var, coef in constraint.get("coefficients", {}).items():
                if coef >= 0:
                    terms.append(f"+ {coef} {var}")
                else:
                    terms.append(f"- {abs(coef)} {var}")
            
            sense = constraint.get("sense", "<=")
            rhs = constraint.get("rhs", 0)
            lines.append(f" {' '.join(terms)} {sense} {rhs}")
        
        lines.append("")
        
        # Bounds
        lines.append("Bounds")
        for var in model_data.get("variables", []):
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
        integers = [v["name"] for v in model_data.get("variables", []) if v.get("type") == "integer"]
        binaries = [v["name"] for v in model_data.get("variables", []) if v.get("type") == "binary"]
        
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

    def _generate_mps_format(self, model_data: Dict[str, Any]) -> str:
        """Generate MPS format from JSON model data"""
        lines = []
        
        # NAME
        lines.append("NAME          MODEL")
        
        # ROWS
        lines.append("ROWS")
        obj = model_data["objective"]
        sense = "N" if obj.get("sense") == "maximize" else "N"
        lines.append(f" {sense}  OBJ")
        
        for i, constraint in enumerate(model_data.get("constraints", [])):
            name = constraint.get("name", f"C{i+1}")
            sense_map = {"<=": "L", ">=": "G", "==": "E"}
            mps_sense = sense_map.get(constraint.get("sense", "<="), "L")
            lines.append(f" {mps_sense}  {name}")
        
        # COLUMNS
        lines.append("COLUMNS")
        
        variables = model_data.get("variables", [])
        for var in variables:
            var_name = var["name"]
            
            # Objective coefficient
            obj_coef = obj.get("coefficients", {}).get(var_name, 0)
            if obj_coef != 0:
                lines.append(f"    {var_name:<8}  OBJ       {obj_coef}")
            
            # Constraint coefficients
            for constraint in model_data.get("constraints", []):
                name = constraint.get("name", "")
                coef = constraint.get("coefficients", {}).get(var_name, 0)
                if coef != 0:
                    lines.append(f"    {var_name:<8}  {name:<8}  {coef}")
        
        # RHS
        lines.append("RHS")
        for constraint in model_data.get("constraints", []):
            name = constraint.get("name", "")
            rhs = constraint.get("rhs", 0)
            if rhs != 0:
                lines.append(f"    RHS1      {name:<8}  {rhs}")
        
        # BOUNDS
        lines.append("BOUNDS")
        for var in variables:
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