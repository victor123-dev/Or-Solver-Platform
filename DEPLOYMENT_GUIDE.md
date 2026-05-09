# OR Solver Platform - 性能优化与部署指南

## 📊 性能优化

### 后端优化

#### 1. 数据库优化

**索引优化**
```python
# models.py - 添加索引
class SolveTask(Base):
    __tablename__ = "solve_tasks"
    
    # 添加索引
    __table_args__ = (
        Index('idx_user_status', 'user_id', 'status'),
        Index('idx_created_at', 'created_at'),
        Index('idx_status', 'status'),
    )
```

**查询优化**
```python
# 使用分页
from sqlalchemy import desc

def list_tasks_paginated(db: Session, user_id: int, page: int = 1, page_size: int = 20):
    offset = (page - 1) * page_size
    return db.query(SolveTask)\
        .filter(SolveTask.user_id == user_id)\
        .order_by(desc(SolveTask.created_at))\
        .limit(page_size)\
        .offset(offset)\
        .all()
```

#### 2. API响应缓存

**使用Redis缓存**
```python
# requirements.txt
redis==5.0.1
```

```python
# cache.py
import redis
import json
from functools import wraps

redis_client = redis.Redis(host='localhost', port=6379, db=0)

def cache_response(expire_time=300):
    def decorator(func):
        @wraps(func)
        async def wrapper(*args, **kwargs):
            # Generate cache key
            cache_key = f"{func.__name__}:{str(args)}:{str(kwargs)}"
            
            # Try to get from cache
            cached = redis_client.get(cache_key)
            if cached:
                return json.loads(cached)
            
            # Execute function
            result = await func(*args, **kwargs)
            
            # Store in cache
            redis_client.setex(
                cache_key,
                expire_time,
                json.dumps(result)
            )
            
            return result
        return wrapper
    return decorator
```

#### 3. AI请求优化

**批量处理**
```python
# ai_modeling_service.py
async def batch_generate_models(descriptions: List[str]):
    """Batch process multiple model generation requests"""
    tasks = [
        run_modeling_workflow(desc, "LP")
        for desc in descriptions
    ]
    return await asyncio.gather(*tasks)
```

**请求限流**
```python
# rate_limiter.py
from slowapi import Limiter
from slowapi.util import get_remote_address

limiter = Limiter(key_func=get_remote_address)

# main.py
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# routes/ai_modeling.py
@router.post("/generate-from-text")
@limiter.limit("10/minute")  # 限制每分钟10次
async def generate_from_text(request: Request, ...):
    ...
```

#### 4. 异步任务队列

**使用Celery**
```python
# requirements.txt
celery==5.3.4
```

```python
# celery_app.py
from celery import Celery

celery_app = Celery(
    'or_solver',
    broker='redis://localhost:6379/0',
    backend='redis://localhost:6379/0'
)

@celery_app.task
def solve_task_async(task_id: int):
    """Async task for solving"""
    # Solve logic here
    pass
```

---

### 前端优化

#### 1. 代码分割

**React.lazy + Suspense**
```typescript
// App.tsx
import { lazy, Suspense } from 'react';

const SolveWorkflow = lazy(() => import('./pages/SolveWorkflow'));
const TaskDetail = lazy(() => import('./pages/TaskDetailEnhanced'));

function App() {
  return (
    <Suspense fallback={<LoadingSpinner />}>
      <Routes>
        <Route path="/solve" element={<SolveWorkflow />} />
        <Route path="/tasks/:id" element={<TaskDetail />} />
      </Routes>
    </Suspense>
  );
}
```

#### 2. 数据缓存

**TanStack Query配置**
```typescript
// main.tsx
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5分钟
      cacheTime: 10 * 60 * 1000, // 10分钟
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});
```

#### 3. 虚拟滚动

**大列表优化**
```typescript
// 使用react-window
import { FixedSizeList } from 'react-window';

function TaskList({ tasks }) {
  const Row = ({ index, style }) => (
    <div style={style}>
      <TaskItem task={tasks[index]} />
    </div>
  );

  return (
    <FixedSizeList
      height={600}
      itemCount={tasks.length}
      itemSize={80}
      width="100%"
    >
      {Row}
    </FixedSizeList>
  );
}
```

#### 4. 图片优化

**懒加载**
```typescript
// LazyImage.tsx
import { useState, useEffect, useRef } from 'react';

function LazyImage({ src, alt }) {
  const [isLoaded, setIsLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsLoaded(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );

    if (imgRef.current) {
      observer.observe(imgRef.current);
    }

    return () => observer.disconnect();
  }, []);

  return (
    <img
      ref={imgRef}
      src={isLoaded ? src : '/placeholder.png'}
      alt={alt}
      loading="lazy"
    />
  );
}
```

---

## 🚀 部署指南

### 生产环境配置

#### 1. 环境变量

**生产环境.env**
```bash
# API Keys
ANTHROPIC_API_KEY=sk-ant-prod-key

# Database
DATABASE_URL=postgresql://user:pass@localhost/or_solver_prod

# Redis
REDIS_URL=redis://localhost:6379/0

# Security
SECRET_KEY=your-secret-key-here
ALLOWED_ORIGINS=https://yourdomain.com

# Performance
WORKERS=4
MAX_CONNECTIONS=100

# Logging
LOG_LEVEL=INFO
LOG_FILE=/var/log/or_solver/app.log
```

#### 2. Docker部署

**Dockerfile (后端)**
```dockerfile
FROM python:3.10-slim

WORKDIR /app

# Install dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy application
COPY . .

# Run migrations
RUN python migrate_db.py

# Expose port
EXPOSE 8000

# Start application
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000", "--workers", "4"]
```

**Dockerfile (前端)**
```dockerfile
FROM node:18-alpine AS builder

WORKDIR /app

# Install dependencies
COPY package*.json ./
RUN npm ci

# Build application
COPY . .
RUN npm run build

# Production image
FROM nginx:alpine

COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
```

**docker-compose.yml**
```yaml
version: '3.8'

services:
  backend:
    build: ./backend
    ports:
      - "8000:8000"
    environment:
      - ANTHROPIC_API_KEY=${ANTHROPIC_API_KEY}
      - DATABASE_URL=postgresql://postgres:password@db:5432/or_solver
      - REDIS_URL=redis://redis:6379/0
    depends_on:
      - db
      - redis
    volumes:
      - ./data:/app/data
      - ./output_files:/app/output_files

  frontend:
    build: ./client
    ports:
      - "80:80"
    depends_on:
      - backend

  db:
    image: postgres:15-alpine
    environment:
      - POSTGRES_DB=or_solver
      - POSTGRES_USER=postgres
      - POSTGRES_PASSWORD=password
    volumes:
      - postgres_data:/var/lib/postgresql/data

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"

volumes:
  postgres_data:
```

#### 3. Nginx配置

**nginx.conf**
```nginx
server {
    listen 80;
    server_name yourdomain.com;

    # Frontend
    location / {
        root /usr/share/nginx/html;
        try_files $uri $uri/ /index.html;
    }

    # Backend API
    location /api {
        proxy_pass http://backend:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        
        # Timeouts for long-running requests
        proxy_read_timeout 300s;
        proxy_connect_timeout 75s;
    }

    # WebSocket support (if needed)
    location /ws {
        proxy_pass http://backend:8000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }

    # Gzip compression
    gzip on;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml application/xml+rss text/javascript;
    gzip_min_length 1000;
}
```

#### 4. SSL配置 (Let's Encrypt)

```bash
# Install certbot
sudo apt-get install certbot python3-certbot-nginx

# Get certificate
sudo certbot --nginx -d yourdomain.com

# Auto-renewal
sudo certbot renew --dry-run
```

#### 5. 进程管理 (Systemd)

**or-solver.service**
```ini
[Unit]
Description=OR Solver Platform
After=network.target

[Service]
Type=simple
User=www-data
WorkingDirectory=/opt/or_solver/backend
Environment="PATH=/opt/or_solver/venv/bin"
ExecStart=/opt/or_solver/venv/bin/uvicorn main:app --host 0.0.0.0 --port 8000 --workers 4
Restart=always

[Install]
WantedBy=multi-user.target
```

```bash
# Enable and start service
sudo systemctl enable or-solver
sudo systemctl start or-solver
sudo systemctl status or-solver
```

---

## 📊 监控与日志

### 1. 应用监控

**Prometheus + Grafana**
```python
# requirements.txt
prometheus-client==0.19.0

# metrics.py
from prometheus_client import Counter, Histogram, generate_latest

request_count = Counter('http_requests_total', 'Total HTTP requests')
request_duration = Histogram('http_request_duration_seconds', 'HTTP request duration')

@app.middleware("http")
async def metrics_middleware(request: Request, call_next):
    request_count.inc()
    
    with request_duration.time():
        response = await call_next(request)
    
    return response

@app.get("/metrics")
def metrics():
    return Response(generate_latest(), media_type="text/plain")
```

### 2. 日志配置

**logging_config.py**
```python
import logging
from logging.handlers import RotatingFileHandler

def setup_logging():
    logger = logging.getLogger("or_solver")
    logger.setLevel(logging.INFO)

    # File handler
    file_handler = RotatingFileHandler(
        "logs/app.log",
        maxBytes=10*1024*1024,  # 10MB
        backupCount=5
    )
    file_handler.setFormatter(
        logging.Formatter(
            '%(asctime)s - %(name)s - %(levelname)s - %(message)s'
        )
    )
    logger.addHandler(file_handler)

    # Console handler
    console_handler = logging.StreamHandler()
    console_handler.setFormatter(
        logging.Formatter('%(levelname)s - %(message)s')
    )
    logger.addHandler(console_handler)

    return logger
```

### 3. 错误追踪

**Sentry集成**
```python
# requirements.txt
sentry-sdk==1.40.0

# main.py
import sentry_sdk
from sentry_sdk.integrations.fastapi import FastApiIntegration

sentry_sdk.init(
    dsn="your-sentry-dsn",
    integrations=[FastApiIntegration()],
    traces_sample_rate=0.1,
    environment="production"
)
```

---

## 🔒 安全加固

### 1. API安全

**速率限制**
```python
from slowapi import Limiter

limiter = Limiter(key_func=get_remote_address)

@app.middleware("http")
async def rate_limit_middleware(request: Request, call_next):
    # Apply rate limiting
    response = await call_next(request)
    return response
```

**CORS配置**
```python
from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=["https://yourdomain.com"],
    allow_credentials=True,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)
```

### 2. 输入验证

**Pydantic严格模式**
```python
from pydantic import BaseModel, validator

class TaskCreate(BaseModel):
    name: str
    model_data: str
    
    @validator('name')
    def name_must_not_be_empty(cls, v):
        if not v.strip():
            raise ValueError('Name cannot be empty')
        return v
    
    @validator('model_data')
    def validate_json(cls, v):
        try:
            json.loads(v)
        except:
            raise ValueError('Invalid JSON')
        return v
```

### 3. 敏感数据保护

**环境变量加密**
```bash
# 使用vault或AWS Secrets Manager
export ANTHROPIC_API_KEY=$(vault kv get -field=api_key secret/or_solver)
```

---

## 📈 性能基准

### 预期性能指标

| 指标 | 目标值 | 说明 |
|------|--------|------|
| API响应时间 | <200ms | 普通API请求 |
| AI建模时间 | 5-15s | DeerFlow工作流 |
| 报告生成时间 | 3-8s | AI报告生成 |
| 求解时间 | <5s | 小规模问题 |
| 并发用户 | 100+ | 同时在线用户 |
| 数据库查询 | <50ms | 单次查询 |

### 性能测试

**使用Locust**
```python
# locustfile.py
from locust import HttpUser, task, between

class ORSolverUser(HttpUser):
    wait_time = between(1, 3)

    @task
    def list_tasks(self):
        self.client.get("/api/task/list")

    @task(3)
    def get_task(self):
        self.client.get("/api/task/1")
```

```bash
# 运行测试
locust -f locustfile.py --host=http://localhost:8000
```

---

## 🎯 部署检查清单

### 部署前
- [ ] 所有测试通过
- [ ] 环境变量配置完成
- [ ] 数据库迁移完成
- [ ] SSL证书配置
- [ ] 备份策略制定

### 部署中
- [ ] 构建Docker镜像
- [ ] 启动服务
- [ ] 健康检查通过
- [ ] 日志正常输出
- [ ] 监控配置完成

### 部署后
- [ ] 功能测试
- [ ] 性能测试
- [ ] 安全扫描
- [ ] 文档更新
- [ ] 团队培训

---

## 📞 故障排查

### 常见问题

**1. API响应慢**
- 检查数据库查询
- 检查AI API调用
- 查看日志文件
- 监控系统资源

**2. 内存泄漏**
- 检查长连接
- 检查缓存大小
- 重启服务
- 升级资源

**3. 数据库连接池耗尽**
- 增加连接池大小
- 检查慢查询
- 优化查询逻辑

---

**更新时间**：2026-05-08  
**版本**：v2.0-production-ready
