# DeerFlow Integration Plan for OR Solver Platform

## 概述

本文档描述如何将 ByteDance 的 DeerFlow 多智能体框架集成到 OR Solver 平台的 AI 辅助建模功能中。

## DeerFlow 简介

**DeerFlow** 是 ByteDance 开源的 SuperAgent 框架，基于 LangGraph 构建，专为长时任务和多智能体协作设计。

### 核心特性
- **多智能体编排**: 支持主Agent和Sub-Agent协作
- **沙箱执行**: Docker容器隔离执行环境
- **持久化内存**: 跨会话保存上下文
- **技能扩展**: 自定义工具和技能
- **并行任务**: 多个Sub-Agent并行执行

### 技术栈
- **LangGraph**: 状态机工作流编排
- **LangChain**: LLM集成和工具调用
- **Docker**: 沙箱环境
- **Python 3.10+**: 后端语言

## 架构设计

### 多智能体系统

```
┌─────────────────────────────────────────────────────────────┐
│                    Main Orchestrator Agent                   │
│                  (协调整体建模流程)                           │
└────────────┬────────────────────────────────────────────────┘
             │
             ├─────────────────────────────────────────────────┐
             │                                                 │
    ┌────────▼────────┐  ┌──────────────┐  ┌────────────────┐│
    │ Parser Agent    │  │ Modeler Agent│  │Validator Agent ││
    │ (文档解析)      │  │ (模型构建)   │  │(模型验证)      ││
    └────────┬────────┘  └──────┬───────┘  └────────┬───────┘│
             │                  │                    │         │
             └──────────────────┴────────────────────┴─────────┘
                                │
                       ┌────────▼────────┐
                       │ Formatter Agent │
                       │ (格式转换)      │
                       └─────────────────┘
```

### Agent 职责划分

#### 1. Main Orchestrator Agent
- **职责**: 协调整体工作流
- **输入**: 用户业务描述或文档
- **输出**: 完整的优化模型
- **工具**: 
  - Sub-agent spawning
  - Memory management
  - Workflow control

#### 2. Parser Agent
- **职责**: 解析业务问题，提取结构化信息
- **输入**: 文本描述或文档内容
- **输出**: 结构化的问题信息
- **工具**:
  - Document reader
  - Entity extraction
  - Table parser

#### 3. Modeler Agent
- **职责**: 构建数学规划模型
- **输入**: 结构化问题信息
- **输出**: JSON格式的数学模型
- **工具**:
  - Variable generator
  - Constraint builder
  - Objective formulator

#### 4. Validator Agent
- **职责**: 验证模型正确性和可行性
- **输入**: JSON模型
- **输出**: 验证报告和优化建议
- **工具**:
  - Syntax checker
  - Feasibility analyzer
  - Optimization suggester

#### 5. Formatter Agent
- **职责**: 格式转换（JSON ↔ LP ↔ MPS）
- **输入**: 任意格式的模型
- **输出**: 目标格式的模型
- **工具**:
  - LP generator
  - MPS generator
  - Format validator

## 实施步骤

### 阶段1: 环境准备

```bash
# 1. 安装 DeerFlow 和依赖
pip install deer-flow langgraph langchain anthropic

# 2. 配置环境变量
export ANTHROPIC_API_KEY="your-api-key"
export DEERFLOW_SANDBOX_MODE="docker"  # 或 "local"

# 3. 初始化 Docker (如果使用沙箱)
docker pull python:3.10-slim
```

### 阶段2: 定义 Agent

```python
# backend/services/deerflow_agents/parser_agent.py
from langgraph.prebuilt import ToolNode
from langchain_anthropic import ChatAnthropic

class ParserAgent:
    def __init__(self, model: str = "claude-3-5-sonnet-20241022"):
        self.llm = ChatAnthropic(model=model)
        self.tools = self._setup_tools()
    
    def _setup_tools(self):
        return [
            extract_variables_tool,
            extract_constraints_tool,
            extract_objective_tool
        ]
    
    async def parse(self, description: str) -> dict:
        # 实现解析逻辑
        pass
```

### 阶段3: 构建工作流

```python
# backend/services/deerflow_workflow.py
from langgraph.graph import StateGraph, END
from typing import TypedDict

class ModelingState(TypedDict):
    description: str
    parsed_info: dict
    model_json: dict
    model_lp: str
    model_mps: str
    validation: dict
    explanation: str

def create_modeling_workflow():
    workflow = StateGraph(ModelingState)
    
    # 添加节点
    workflow.add_node("parse", parser_agent.parse)
    workflow.add_node("model", modeler_agent.build)
    workflow.add_node("validate", validator_agent.validate)
    workflow.add_node("format", formatter_agent.convert)
    
    # 定义边
    workflow.add_edge("parse", "model")
    workflow.add_edge("model", "validate")
    workflow.add_edge("validate", "format")
    workflow.add_edge("format", END)
    
    # 设置入口
    workflow.set_entry_point("parse")
    
    return workflow.compile()
```

### 阶段4: 集成到现有API

```python
# backend/routes/ai_modeling.py (更新)
from services.deerflow_workflow import create_modeling_workflow

@router.post("/generate-from-text-deerflow")
async def generate_from_text_deerflow(request: GenerateFromTextRequest):
    workflow = create_modeling_workflow()
    
    result = await workflow.ainvoke({
        "description": request.description,
        "problem_type": request.problem_type
    })
    
    return AIModelResponse(**result)
```

## 配置文件

### backend/deerflow_config.yaml

```yaml
agents:
  parser:
    model: claude-3-5-sonnet-20241022
    temperature: 0.3
    max_tokens: 4096
    tools:
      - extract_variables
      - extract_constraints
      - extract_objective
  
  modeler:
    model: claude-3-5-sonnet-20241022
    temperature: 0.5
    max_tokens: 8192
    tools:
      - generate_variables
      - build_objective
      - create_constraints
  
  validator:
    model: claude-3-5-sonnet-20241022
    temperature: 0.2
    max_tokens: 2048
    tools:
      - check_syntax
      - analyze_feasibility
      - suggest_improvements
  
  formatter:
    model: claude-3-haiku-20240307  # 使用更快的模型
    temperature: 0.1
    max_tokens: 4096
    tools:
      - convert_to_lp
      - convert_to_mps

workflow:
  max_iterations: 10
  timeout: 300  # 5分钟
  retry_on_error: true
  parallel_execution: false  # 顺序执行

sandbox:
  enabled: true
  mode: docker
  image: python:3.10-slim
  memory_limit: 2GB
  cpu_limit: 2

memory:
  enabled: true
  backend: redis  # 或 "filesystem"
  ttl: 3600  # 1小时
```

## 工具定义

### backend/services/deerflow_tools.py

```python
from langchain.tools import tool

@tool
def extract_variables(description: str) -> list:
    """从业务描述中提取决策变量"""
    # 实现变量提取逻辑
    pass

@tool
def extract_constraints(description: str) -> list:
    """从业务描述中提取约束条件"""
    # 实现约束提取逻辑
    pass

@tool
def generate_lp_format(model_json: dict) -> str:
    """将JSON模型转换为LP格式"""
    # 实现LP生成逻辑
    pass

@tool
def validate_model_syntax(model_data: str, format: str) -> dict:
    """验证模型语法正确性"""
    # 实现语法验证逻辑
    pass
```

## 优势对比

### 使用 DeerFlow 前后对比

| 特性 | 单Agent方案 | DeerFlow多Agent方案 |
|------|------------|-------------------|
| 任务分解 | 单一Prompt处理 | 多Agent专业化分工 |
| 错误处理 | 重新生成整个模型 | 只重试失败的Agent |
| 并行处理 | 不支持 | 支持并行Sub-Agent |
| 上下文管理 | 单次对话 | 持久化内存 |
| 可扩展性 | 修改Prompt | 添加新Agent |
| 调试能力 | 黑盒 | 每个Agent可单独调试 |

## 性能优化

### 1. 缓存策略
```python
from functools import lru_cache

@lru_cache(maxsize=100)
def get_cached_model(description_hash: str):
    # 缓存相同描述的模型
    pass
```

### 2. 并行执行
```python
# 验证和格式转换可以并行
workflow.add_conditional_edges(
    "model",
    lambda x: ["validate", "format"],  # 并行执行
    {
        "validate": "validate",
        "format": "format"
    }
)
```

### 3. 流式输出
```python
async def stream_modeling_progress(description: str):
    workflow = create_modeling_workflow()
    
    async for event in workflow.astream({
        "description": description
    }):
        yield json.dumps(event) + "\n"
```

## 监控和日志

### 集成 LangSmith (可选)

```python
import os
os.environ["LANGCHAIN_TRACING_V2"] = "true"
os.environ["LANGCHAIN_API_KEY"] = "your-langsmith-key"
os.environ["LANGCHAIN_PROJECT"] = "or-solver-modeling"
```

### 自定义日志

```python
import logging

logger = logging.getLogger("deerflow_modeling")
logger.setLevel(logging.INFO)

# 记录每个Agent的执行
@workflow.add_node("parse")
def parse_with_logging(state):
    logger.info(f"Parser Agent started: {state['description'][:100]}")
    result = parser_agent.parse(state)
    logger.info(f"Parser Agent completed: {len(result['variables'])} variables found")
    return result
```

## 测试策略

### 单元测试

```python
# tests/test_deerflow_agents.py
import pytest

@pytest.mark.asyncio
async def test_parser_agent():
    agent = ParserAgent()
    result = await agent.parse("最大化利润...")
    
    assert "variables" in result
    assert "constraints" in result
    assert len(result["variables"]) > 0
```

### 集成测试

```python
@pytest.mark.asyncio
async def test_full_workflow():
    workflow = create_modeling_workflow()
    
    result = await workflow.ainvoke({
        "description": "生产计划优化问题..."
    })
    
    assert result["model_json"] is not None
    assert result["model_lp"] is not None
    assert result["validation"]["is_valid"] == True
```

## 部署建议

### Docker Compose

```yaml
# docker-compose.yml
version: '3.8'

services:
  backend:
    build: ./backend
    environment:
      - ANTHROPIC_API_KEY=${ANTHROPIC_API_KEY}
      - DEERFLOW_SANDBOX_MODE=docker
    volumes:
      - ./data:/app/data
    ports:
      - "8000:8000"
  
  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
```

## 成本估算

### API调用成本 (Claude 3.5 Sonnet)

| Agent | 平均Token | 每次调用成本 | 每天100次成本 |
|-------|----------|------------|--------------|
| Parser | 2,000 | $0.006 | $0.60 |
| Modeler | 4,000 | $0.012 | $1.20 |
| Validator | 1,500 | $0.0045 | $0.45 |
| Formatter | 2,000 | $0.006 | $0.60 |
| **总计** | **9,500** | **$0.0285** | **$2.85** |

## 参考资源

- **DeerFlow 官网**: https://deerflow.tech/
- **DeerFlow GitHub**: https://github.com/bytedance/deer-flow
- **DeerFlow 文档**: https://mintlify.com/explore/bytedance/deer-flow
- **LangGraph 文档**: https://langchain-ai.github.io/langgraph/
- **LangChain 文档**: https://python.langchain.com/

## 下一步

1. ✅ 安装 deer-flow 和依赖
2. ⏳ 实现各个 Agent
3. ⏳ 构建 LangGraph 工作流
4. ⏳ 集成到现有 API
5. ⏳ 编写测试用例
6. ⏳ 部署和监控
