# OR Solver Platform v2.0

> 基于DeerFlow多智能体的智能运筹优化平台

[![Python](https://img.shields.io/badge/Python-3.10+-blue.svg)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115.0-green.svg)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/React-18+-61DAFB.svg)](https://reactjs.org/)
[![LangGraph](https://img.shields.io/badge/LangGraph-1.1.10-orange.svg)](https://github.com/langchain-ai/langgraph)
[![License](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

## 🌟 特性

### 核心功能
- ✅ **无需登录**：简化的用户体验，直接开始使用
- ✅ **步骤条工作流**：构建模型 → 参数调优 → 提交求解
- ✅ **多种建模方式**：手动输入、可视化建模、文件导入、AI辅助
- ✅ **多求解器支持**：HiGHS、OR-Tools、CBC
- ✅ **任务管理**：历史记录、结果查看、文件下载

### AI功能（DeerFlow多智能体）
- 🤖 **智能建模**：从业务描述自动生成数学模型
- 📄 **文档解析**：支持PDF、DOCX、Markdown格式
- ✅ **模型验证**：自动检查正确性和可行性
- 💡 **优化建议**：AI提供模型改进建议
- 🔄 **格式转换**：JSON、LP、MPS格式互转

---

## 🚀 快速开始

### 前置要求

- Python 3.10+
- Node.js 18+
- Anthropic API Key（用于AI功能）

### 1. 克隆项目

```bash
git clone <repository-url>
cd or_solver_platform
```

### 2. 配置环境变量

```bash
cp .env.example .env
# 编辑 .env 文件，设置 ANTHROPIC_API_KEY
```

### 3. 安装依赖

```bash
# 使用安装脚本（推荐）
chmod +x install.sh
./install.sh

# 或手动安装
cd backend && pip install -r requirements.txt
cd ../client && npm install
```

### 4. 初始化数据库

```bash
cd backend
python3 migrate_db.py
```

### 5. 启动服务

```bash
# 终端1：启动后端
cd backend
python3 main.py

# 终端2：启动前端
cd client
npm run dev
```

### 6. 访问应用

- 前端：http://localhost:5173
- 后端API文档：http://localhost:8000/docs

---

## 📖 文档

- [快速启动指南](QUICKSTART.md) - 详细的安装和使用说明
- [DeerFlow集成文档](DEERFLOW_INTEGRATION.md) - 多智能体架构说明
- [DeerFlow完成报告](DEERFLOW_COMPLETION_REPORT.md) - 实施总结
- [进度报告](PROGRESS_REPORT.md) - 开发进度追踪

---

## 🏗️ 架构

### 技术栈

**后端**
- FastAPI - Web框架
- SQLAlchemy - ORM
- LangGraph - 工作流编排
- Anthropic Claude - AI模型
- PyMuPDF, python-docx - 文档解析

**前端**
- React + TypeScript
- Shadcn UI - 组件库
- TanStack Query - 数据获取
- Wouter - 路由

### DeerFlow多智能体架构

```
用户输入业务问题
        ↓
┌───────────────────┐
│  Parser Agent     │ ← 提取结构化信息
└────────┬──────────┘
         ↓
┌───────────────────┐
│  Modeler Agent    │ ← 构建数学模型
└────────┬──────────┘
         ↓
┌───────────────────┐
│  Validator Agent  │ ← 验证和优化
└────────┬──────────┘
         ↓
┌───────────────────┐
│  Formatter Agent  │ ← 格式转换
└────────┬──────────┘
         ↓
    输出结果
```

---

## 🎯 使用示例

### 1. AI文本建模

```bash
curl -X POST http://localhost:8000/api/ai-modeling/deerflow/generate-from-text \
  -H "Content-Type: application/json" \
  -d '{
    "description": "我需要优化生产计划。有3种产品A、B、C，利润分别是5元、4元、3元。约束：原材料100kg，工时80小时。目标最大化利润。",
    "problem_type": "LP"
  }'
```

### 2. AI文档建模

```bash
curl -X POST http://localhost:8000/api/ai-modeling/deerflow/generate-from-document \
  -F "file=@problem.pdf" \
  -F "problem_type=LP"
```

### 3. 模型验证

```bash
curl -X POST http://localhost:8000/api/ai-modeling/validate \
  -H "Content-Type: application/json" \
  -d '{
    "model_data": "{...}",
    "input_format": "json"
  }'
```

---

## 🧪 测试

### 运行测试

```bash
cd backend
python3 test_deerflow.py
```

### 测试覆盖

- ✅ 文档解析测试
- ✅ 工具函数测试
- ✅ Agent单元测试
- ✅ 工作流集成测试

---

## 📊 API端点

### AI建模

| 端点 | 方法 | 描述 |
|------|------|------|
| `/api/ai-modeling/generate-from-text` | POST | 标准文本建模 |
| `/api/ai-modeling/generate-from-document` | POST | 标准文档建模 |
| `/api/ai-modeling/deerflow/generate-from-text` | POST | DeerFlow文本建模 |
| `/api/ai-modeling/deerflow/generate-from-document` | POST | DeerFlow文档建模 |
| `/api/ai-modeling/validate` | POST | 模型验证 |
| `/api/ai-modeling/modify` | POST | 模型修改 |
| `/api/ai-modeling/list` | GET | 列出AI模型 |
| `/api/ai-modeling/{id}` | GET | 获取AI模型 |

### 任务管理

| 端点 | 方法 | 描述 |
|------|------|------|
| `/api/task/submit` | POST | 提交求解任务 |
| `/api/task/list` | GET | 列出任务 |
| `/api/task/{id}` | GET | 获取任务详情 |
| `/api/task/download/{task_id}/{filename}` | GET | 下载文件 |

---

## 💰 成本估算

### DeerFlow工作流成本（Claude 3.5 Sonnet）

| 使用量 | Token/次 | 成本/次 | 每日成本 |
|--------|----------|---------|----------|
| 轻度（100次/天） | 9,500 | $0.0285 | $2.85 |
| 中度（500次/天） | 9,500 | $0.0285 | $14.25 |
| 重度（1000次/天） | 9,500 | $0.0285 | $28.50 |

---

## 🛠️ 开发

### 项目结构

```
or_solver_platform/
├── backend/                    # 后端服务
│   ├── services/              # 业务服务
│   │   ├── deerflow_tools.py      # DeerFlow工具集
│   │   ├── deerflow_agents.py     # 4个专业Agent
│   │   ├── deerflow_workflow.py   # LangGraph工作流
│   │   ├── document_parser.py     # 文档解析
│   │   └── ai_modeling_service.py # AI建模服务
│   ├── routes/                # API路由
│   ├── models.py              # 数据模型
│   └── main.py                # 应用入口
├── client/                    # 前端应用
│   ├── src/
│   │   ├── pages/            # 页面组件
│   │   ├── components/       # 通用组件
│   │   └── lib/              # 工具库
│   └── package.json
├── data/                      # 数据目录
├── output_files/             # 输出文件
└── docs/                     # 文档
```

### 添加新的Agent

1. 在 `deerflow_tools.py` 中定义工具
2. 在 `deerflow_agents.py` 中创建Agent类
3. 在 `deerflow_workflow.py` 中添加节点
4. 更新工作流边

---

## 🤝 贡献

欢迎贡献！请遵循以下步骤：

1. Fork 项目
2. 创建特性分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 开启 Pull Request

---

## 📝 更新日志

### v2.0.0 (2026-05-08)

#### 新增
- ✨ DeerFlow多智能体系统
- ✨ AI辅助建模功能
- ✨ 文档解析（PDF/DOCX/MD）
- ✨ 模型验证和优化建议
- ✨ 无登录模式

#### 改进
- 🎨 统一的步骤条工作流
- 🎨 更新的导航菜单
- 🎨 数据库Schema升级

#### 技术
- 📦 集成LangGraph工作流编排
- 📦 集成Anthropic Claude API
- 📦 完整的测试套件

---

## 🐛 故障排除

### 问题：后端启动失败

```bash
# 检查依赖
pip install -r backend/requirements.txt

# 检查数据库
python3 backend/migrate_db.py
```

### 问题：AI功能不可用

```bash
# 检查API Key
cat .env | grep ANTHROPIC_API_KEY

# 测试连接
python3 backend/test_deerflow.py
```

### 问题：前端无法连接后端

```bash
# 检查后端是否运行
curl http://localhost:8000/

# 检查CORS配置
# 查看 backend/main.py 中的 CORS 设置
```

---

## 📄 许可证

本项目采用 MIT 许可证 - 详见 [LICENSE](LICENSE) 文件

---

## 🙏 致谢

- [ByteDance DeerFlow](https://github.com/bytedance/deer-flow) - 多智能体框架灵感
- [LangGraph](https://github.com/langchain-ai/langgraph) - 工作流编排
- [Anthropic Claude](https://www.anthropic.com/) - AI模型
- [FastAPI](https://fastapi.tiangolo.com/) - Web框架
- [React](https://reactjs.org/) - 前端框架

---

## 📞 联系方式

- 项目主页：[GitHub Repository]
- 问题反馈：[GitHub Issues]
- 文档：[Documentation]

---

**Made with ❤️ by OR Solver Team**

**Powered by DeerFlow Multi-Agent System**
