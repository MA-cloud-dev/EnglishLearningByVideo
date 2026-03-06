# English Learning By Video

通过观看 YouTube 视频来学习英语的渐进式学习系统。系统自动将视频拆分为 7 天学习计划，帮助用户通过 预习→精研→复盘 的方式深度学习视频内容。

## 🎯 核心理念

- **每天只需投入少量时间**：将视频内容拆分到每日小任务
- **三阶段学习法**：Day1 全片预习 → Day2-6 分段精研 → Day7 全片复盘
- **时间锁机制**：不能提前执行未来日期的任务，保持学习节奏

## 🛠 技术栈

| 层 | 技术 |
|---|------|
| **前端** | React 19 + TypeScript + Vite 7 + Ant Design 6 |
| **后端** | Spring Boot 3.2 + MyBatis-Plus 3.5 + Java 17 |
| **数据库** | MySQL 8.0 |
| **认证** | JWT (jjwt 0.11) + BCrypt |

## 📁 项目结构

```
├── backend/                  # Spring Boot 后端
│   ├── src/main/java/com/english/
│   │   ├── config/           # WebConfig, JwtInterceptor
│   │   ├── controller/       # AuthController, PlanController
│   │   ├── dto/              # Request/Response DTOs
│   │   ├── entity/           # User, StudyPlan, DailyTask
│   │   ├── mapper/           # MyBatis-Plus Mappers
│   │   ├── service/          # AuthService, StudyPlanService, YouTubeService
│   │   └── util/             # JwtUtil
│   └── src/main/resources/
│       └── application.yml
├── frontend/                 # React + Vite 前端
│   ├── src/
│   │   ├── pages/            # Login, PlanCreate, PlanStudy
│   │   ├── components/       # VideoPlayer
│   │   ├── api.ts            # Axios 客户端 (含 JWT 拦截器)
│   │   └── App.tsx           # 路由 + 鉴权守卫
│   └── index.html
└── README.md
```

## 🚀 快速开始

### 前置条件
- Java 17+
- Maven 3.6+
- Node.js 18+ & npm
- MySQL 8.0

### 1. 数据库准备

```sql
CREATE DATABASE english_learning DEFAULT CHARACTER SET utf8mb4;
```

### 2. 配置环境变量

在 `backend/` 目录创建 `.env` 文件：

```env
DB_HOST=localhost
DB_PORT=3306
DB_NAME=english_learning
DB_USERNAME=root
DB_PASSWORD=your_password

JWT_SECRET=YourSecretKeyAtLeast32CharactersLong
JWT_EXPIRATION_DAYS=7

# 格式: username:password,username:password
INIT_USERS=admin:123456
```

### 3. 启动后端

```bash
cd backend
mvn spring-boot:run
```

后端启动时会自动：
- 创建数据库表（MyBatis-Plus 自动映射）
- 初始化 `INIT_USERS` 中配置的用户（BCrypt 加密存储）

### 4. 启动前端

```bash
cd frontend
npm install
npm run dev
```

### 5. 访问

打开浏览器访问 `http://localhost:5173`，使用 `.env` 中配置的用户登录。

## 🔐 认证机制

- **JWT Token**：登录成功后返回 JWT，有效期 7 天
- **自动附加**：前端 Axios 拦截器自动在每个请求头添加 `Authorization: Bearer <token>`
- **401 处理**：Token 过期或无效时自动跳转登录页
- **数据隔离**：每个用户只能看到和操作自己的学习计划

## 📋 API 接口

| 方法 | 路径 | 说明 | 鉴权 |
|------|------|------|------|
| POST | `/api/auth/login` | 用户登录 | ❌ |
| POST | `/api/plan` | 创建学习计划 | ✅ |
| GET | `/api/plan/active` | 获取当前活跃计划 | ✅ |
| GET | `/api/plan/{id}` | 获取计划详情 | ✅ |
| GET | `/api/plan/{id}/today` | 获取今日任务 | ✅ |
| PUT | `/api/plan/{id}/day/{day}/complete` | 标记任务完成 | ✅ |
| DELETE | `/api/plan/{id}/cancel` | 取消计划 | ✅ |
| GET | `/api/plan/calendar?yearMonth=yyyy-MM` | 获取日历数据 | ✅ |

## 🎨 设计风格

采用 **Swiss Minimalism**（瑞士极简主义）设计风格：
- 网格系统布局
- 有限的颜色调色板（黑、白、红色点缀）
- 大写无衬线字体
- 清晰的视觉层次
