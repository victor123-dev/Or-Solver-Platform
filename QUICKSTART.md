# OR Solver Platform - 快速启动指南

## 🚀 快速开始

### 前置要求

- Python 3.10+
- Node.js 18+
- npm 或 pnpm

### 1. 配置环境变量

复制环境变量示例文件并配置：

```bash
cp .env.example .env
```

编辑 `.env` 文件，设置你的 Anthropic API Key：

```bash
ANTHROPIC_API_KEY=sk-ant-your-api-key-here
```

> 💡 获取API Key: https://console.anthropic.com/

### 2. 安装依赖

#### 方式1：使用安装脚本（推荐）

```bash
chmod +x install.sh
./install.sh
```

#### 方式2：手动安装

```bash
# 后端依赖
cd backend
pip install -r requirements.txt

# 前端依赖
cd ../client
npm install
```

### 3. 初始化数据库

```bash
cd backend
python3 migrate_db.py
```

### 4. 启动服务

#### 启动后端

```bash
cd backend
python3 main.py
```

后端将运行在: http://localhost:8000

#### 启动前端（新终端）

```bash
cd client
npm run dev
```

前端将运行在: http://localhost:5173

### 5. 访问应用

打开浏览器访问: http://localhost:5173

---

## 📋 功能清单

### ✅ 已实现功能

#### 基础功能
- ✅ 无需登录，直接使用
- ✅ 统一的步骤条工作流
- ✅ 手动输入JSON/LP格式模型
- ✅ 可视化建模界面
- ✅ 导入MPS/LP文件
- ✅ 参数调优
- ✅ 多求解器支持（HiGHS, OR-Tools, CBC）
- ✅ 任务管理
- ✅ 结果展示

#### AI功能（后端已实现）
- ✅ AI文本建模API
- ✅ AI文档建模API（支持PDF/DOCX/MD）
- ✅ 模型验证API
- ✅ 模型修改API
- ✅ 文档解析服务
- ✅ DeerFlow多智能体框架集成

### 🔄 进行中

- 🔄 AI建模前端UI
- 🔄 DeerFlow工作流实现
- 🔄 业务报告生成

### ⏳ 待实现

- ⏳ 文件预览功能
- ⏳ 业务报告展示
- ⏳ 性能优化

---

## 🎯 使用流程

### 传统建模流程

1. **开始求解** → 进入步骤条工作流
2. **Step 1: 构建模型**
   - 选择建模方式：手动输入 / 可视化建模 / 文件导入
   - 输入或构建模型
   - 保存到工作流
3. **Step 2: 参数调优**
   - 设置求解参数（时间限制、MIP间隙等）
   - 或选择预设参数
4. **Step 3: 提交求解**
   - 选择求解器（默认HiGHS）
   - 提交求解
   - 查看结果

### AI辅助建模流程（即将推出）

1. **开始求解** → 进入步骤条工作流
2. **Step 1: 构建模型** → 选择"AI辅助建模"
3. **输入业务问题**
   - 方式1：直接输入文本描述
   - 方式2：上传业务文档（PDF/DOCX/MD）
4. **AI生成模型**
   - AI自动解析业务问题
   - 生成数学模型（JSON/LP/MPS格式）
   - 提供详细解释
5. **审核和修改**
   - 查看生成的模型
   - 如需修改，输入修改要求
   - AI应用修改
6. **验证模型**
   - AI验证模型正确性
   - 提供优化建议
7. **确认使用**
   - 确认模型无误
   - 进入Step 2继续流程

---

## 🔧 API测试

### 测试AI建模API

#### 1. 文本建模

```bash
curl -X POST http://localhost:8000/api/ai-modeling/generate-from-text \
  -H "Content-Type: application/json" \
  -d '{
    "description": "我需要优化生产计划。有3种产品A、B、C，每种产品的利润分别是5元、4元、3元。生产受到以下限制：1. 原材料限制：A需要2kg，B需要1kg，C需要1kg，总共有100kg原材料。2. 工时限制：A需要1小时，B需要2小时，C需要1小时，总共有80小时。目标是最大化总利润。",
    "problem_type": "LP"
  }'
```

#### 2. 文档建模

```bash
curl -X POST http://localhost:8000/api/ai-modeling/generate-from-document \
  -F "file=@your_document.pdf" \
  -F "problem_type=LP"
```

#### 3. 模型验证

```bash
curl -X POST http://localhost:8000/api/ai-modeling/validate \
  -H "Content-Type: application/json" \
  -d '{
    "model_data": "{\"objective\": {...}, \"variables\": [...], \"constraints\": [...]}",
    "input_format": "json"
  }'
```

---

## 📁 项目结构

```
or_solver_platform/
├── backend/                    # 后端服务
│   ├── main.py                # FastAPI应用入口
│   ├── config.py              # 配置管理
│   ├── models.py              # 数据模型
│   ├── schemas.py             # API Schema
│   ├── database.py            # 数据库连接
│   ├── migrate_db.py          # 数据库迁移
│   ├── routes/                # API路由
│   │   ├── ai_modeling.py    # AI建模API
│   │   ├── task.py           # 任务管理API
│   │   ├── model.py          # 模型管理API
│   │   └── ...
│   ├── services/              # 业务服务
│   │   ├── ai_modeling_service.py      # AI建模服务
│   │   ├── document_parser.py          # 文档解析
│   │   └── deerflow_agent.py           # DeerFlow集成
│   └── solver/                # 求解器适配器
│       ├── highs_adapter.py
│       ├── ortools_adapter.py
│       └── cbc_adapter.py
│
├── client/                     # 前端应用
│   ├── src/
│   │   ├── pages/             # 页面组件
│   │   │   ├── SolveWorkflow.tsx      # 工作流主页
│   │   │   ├── TaskList.tsx           # 任务列表
│   │   │   ├── TaskDetail.tsx         # 任务详情
│   │   │   └── steps/                 # 步骤组件
│   │   │       ├── ModelStep.tsx      # 模型构建步骤
│   │   │       ├── ParametersStep.tsx # 参数调优步骤
│   │   │       └── SolveStep.tsx      # 求解提交步骤
│   │   ├── components/        # 通用组件
│   │   │   ├── DashboardLayout.tsx
│   │   │   └── ui/            # UI组件库
│   │   └── lib/               # 工具库
│   │       ├── api.ts         # API客户端
│   │       └── modelParser.ts # 模型解析器
│   └── package.json
│
├── data/                       # 数据目录
│   ├── app.db                 # SQLite数据库
│   └── uploads/               # 上传文件
│
├── output_files/              # 输出文件
│   └── task_{id}/             # 每个任务的输出
│
├── .env                       # 环境变量（需创建）
├── .env.example              # 环境变量示例
├── install.sh                # 安装脚本
├── PROGRESS_REPORT.md        # 进度报告
├── DEERFLOW_INTEGRATION.md   # DeerFlow集成文档
└── README.md                 # 项目说明
```

---

## 🐛 故障排除

### 问题1：后端启动失败

**错误**: `ModuleNotFoundError: No module named 'anthropic'`

**解决**:
```bash
cd backend
pip install -r requirements.txt
```

### 问题2：AI功能不可用

**错误**: `AI service not available: ANTHROPIC_API_KEY is not set`

**解决**:
1. 确保 `.env` 文件存在
2. 设置 `ANTHROPIC_API_KEY=your-api-key`
3. 重启后端服务

### 问题3：数据库错误

**错误**: `no such table: ai_generated_models`

**解决**:
```bash
cd backend
python3 migrate_db.py
```

### 问题4：前端无法连接后端

**错误**: `Network Error` 或 `CORS Error`

**解决**:
1. 确保后端运行在 http://localhost:8000
2. 检查 `client/src/lib/api.ts` 中的 baseURL 配置
3. 确保后端CORS配置正确

---

## 📚 相关文档

- [进度报告](PROGRESS_REPORT.md) - 详细的开发进度
- [DeerFlow集成文档](DEERFLOW_INTEGRATION.md) - 多智能体架构说明
- [API文档](http://localhost:8000/docs) - FastAPI自动生成的API文档

---

## 💡 提示和技巧

### 1. 使用示例模型

平台内置了多个示例模型，可以在【经典示例】页面查看和使用。

### 2. 保存常用参数

在【参数调优】步骤中，可以保存常用的参数配置为预设，方便下次使用。

### 3. 查看求解历史

在【任务管理】页面可以查看所有历史求解任务，包括模型、参数和结果。

### 4. 导出结果

求解完成后，可以下载多种格式的结果文件：
- JSON格式（程序可读）
- LP/MPS格式（标准格式）
- PDF报告（业务报告，即将推出）

---

## 🤝 获取帮助

如果遇到问题：

1. 查看 [故障排除](#-故障排除) 部分
2. 查看 [进度报告](PROGRESS_REPORT.md) 了解当前功能状态
3. 查看后端日志：`backend/main.py` 的控制台输出
4. 查看前端控制台：浏览器开发者工具

---

## 🎉 开始使用

现在你已经准备好使用OR Solver Platform了！

1. 访问 http://localhost:5173
2. 点击【开始求解】
3. 按照步骤条指引完成建模和求解

祝你使用愉快！🚀
