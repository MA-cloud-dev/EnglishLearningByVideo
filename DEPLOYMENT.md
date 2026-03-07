# EnglishLearningByVideo 部署文档

> **版本**: MVP 1.0  
> **最后更新**: 2026-03-07  
> **设计风格**: Swiss Minimalism（瑞士极简主义）

---

## 目录

- [1. 项目概览](#1-项目概览)
- [2. 环境要求](#2-环境要求)
- [3. 技术栈详情](#3-技术栈详情)
- [4. 项目结构](#4-项目结构)
- [5. 数据库部署](#5-数据库部署)
- [6. 后端部署](#6-后端部署)
- [7. 前端部署](#7-前端部署)
- [8. 测试用户](#8-测试用户)
- [9. API 接口文档](#9-api-接口文档)
- [10. 认证机制](#10-认证机制)
- [11. 核心业务逻辑](#11-核心业务逻辑)
- [12. 常见问题排查](#12-常见问题排查)
- [13. 生产环境部署建议](#13-生产环境部署建议)

---

## 1. 项目概览

**EnglishLearningByVideo** 是一个通过观看 YouTube 视频来学习英语的渐进式学习系统。系统自动将 10-15 分钟的视频拆分为 **7 天学习计划**，帮助用户通过 **预习 → 精研 → 复盘** 三阶段学习法深度学习视频内容。

### 核心特性

| 特性 | 说明 |
|------|------|
| 三阶段学习法 | Day 1 全片预习 → Day 2-6 分段精研 → Day 7 全片复盘 |
| 时间锁机制 | 按日期驱动任务，保持学习节奏 |
| 视频自动拆分 | 10-15 分钟视频自动拆为 5 个等长片段 |
| JWT 认证 | 基于 Token 的无状态认证，数据隔离 |
| 日历打卡 | 可视化学习进度追踪 |

---

## 2. 环境要求

### 2.1 必需软件

| 软件 | 最低版本 | 推荐版本 | 用途 |
|------|---------|---------|------|
| **Java (JDK)** | 17 | 17+ | 后端运行时 |
| **Maven** | 3.6 | 3.9+ | 后端构建工具 |
| **Node.js** | 18 | 20+ | 前端运行时 |
| **npm** | 9 | 10+ | 前端包管理 |
| **MySQL** | 8.0 | 8.0+ | 数据存储 |

### 2.2 验证安装

```powershell
# 检查 Java 版本
java -version

# 检查 Maven 版本
mvn -v

# 检查 Node.js / npm 版本
node -v
npm -v

# 检查 MySQL 版本
mysql --version
```

### 2.3 端口占用

| 服务 | 端口 | 说明 |
|------|------|------|
| 后端 API | `8080` | Spring Boot 应用 |
| 前端 Dev Server | `5173` | Vite 开发服务器 |
| MySQL | `3306` | 数据库服务 |

> **注意**: 请确保上述端口未被其他程序占用。

---

## 3. 技术栈详情

### 3.1 前端

| 技术 | 版本 | 说明 |
|------|------|------|
| React | 19.2.0 | 核心 UI 框架 |
| TypeScript | ~5.9.3 | 类型安全 |
| Vite | 7.3.1 | 构建工具 + 开发服务器 |
| Ant Design | 6.3.1 | UI 组件库 |
| React Router DOM | 7.13.1 | 路由管理 |
| Axios | 1.13.6 | HTTP 客户端 |
| Archivo (Google Font) | - | 主字体 |

### 3.2 后端

| 技术 | 版本 | 说明 |
|------|------|------|
| Spring Boot | 3.2.5 | 核心框架 |
| MyBatis-Plus | 3.5.7 | ORM 框架 |
| MySQL Connector/J | (由 Spring 管理) | JDBC 驱动 |
| spring-dotenv | 4.0.0 | `.env` 文件支持 |
| JJWT | 0.11.5 | JWT 生成/验证 |
| Spring Security Crypto | (由 Spring 管理) | BCrypt 密码加密 |
| Lombok | (由 Spring 管理) | 代码简化 |

---

## 4. 项目结构

```
EnglishLearningByVideo/
├── backend/                          # Spring Boot 后端
│   ├── .env                          # 环境变量（不入版本控制）
│   ├── pom.xml                       # Maven 依赖配置
│   ├── mvnw / mvnw.cmd              # Maven Wrapper
│   └── src/main/
│       ├── java/com/english/
│       │   ├── Application.java      # 应用入口（@SpringBootApplication）
│       │   ├── config/
│       │   │   ├── WebConfig.java     # CORS 配置 + JWT 拦截器注册
│       │   │   ├── JwtInterceptor.java # JWT Token 校验拦截器
│       │   │   └── GlobalExceptionHandler.java # 全局异常处理
│       │   ├── controller/
│       │   │   ├── AuthController.java   # 认证接口（POST /api/auth/login）
│       │   │   └── PlanController.java   # 学习计划接口（CRUD）
│       │   ├── dto/                   # 数据传输对象
│       │   │   ├── AuthRequest.java   # 登录请求
│       │   │   ├── AuthResponse.java  # 登录响应（token + username）
│       │   │   ├── CreatePlanRequest.java  # 创建计划请求
│       │   │   ├── PlanDetailResponse.java # 计划详情响应
│       │   │   ├── CalendarResponse.java   # 日历数据响应
│       │   │   └── VideoInfoResponse.java  # 视频信息响应
│       │   ├── entity/                # 数据库实体
│       │   │   ├── User.java          # 用户表实体
│       │   │   ├── StudyPlan.java     # 学习计划表实体
│       │   │   └── DailyTask.java     # 每日任务表实体
│       │   ├── mapper/                # MyBatis-Plus Mapper 接口
│       │   │   ├── UserMapper.java
│       │   │   ├── StudyPlanMapper.java
│       │   │   └── DailyTaskMapper.java
│       │   ├── service/               # 业务逻辑层
│       │   │   ├── AuthService.java   # 认证 + 用户初始化
│       │   │   ├── StudyPlanService.java # 学习计划核心逻辑
│       │   │   └── YouTubeService.java  # YouTube 视频信息解析
│       │   └── util/
│       │       └── JwtUtil.java       # JWT 工具类
│       └── resources/
│           └── application.yml        # Spring Boot 配置文件
│
├── frontend/                         # React + Vite 前端
│   ├── index.html                    # 入口 HTML
│   ├── package.json                  # npm 依赖配置
│   ├── vite.config.ts                # Vite 配置
│   ├── tsconfig.json                 # TypeScript 配置
│   ├── public/                       # 静态资源
│   │   ├── sample-video.mp4          # 示例视频文件（~74MB）
│   │   ├── sample-subtitle.vtt       # 中英双语字幕
│   │   ├── sample-video.en.vtt       # 英文字幕
│   │   └── sample-video.zh-Hans.vtt  # 中文字幕
│   └── src/
│       ├── main.tsx                   # React 入口
│       ├── App.tsx                    # 路由 + 鉴权守卫 + 导航栏
│       ├── App.css                    # 全局样式（Swiss Minimalism）
│       ├── api.ts                     # Axios API 客户端（含 JWT 拦截器）
│       ├── components/
│       │   └── VideoPlayer.tsx        # 视频播放器组件
│       └── pages/
│           ├── Login.tsx              # 登录页
│           ├── PlanCreate.tsx         # 计划创建页（My Plan）
│           └── PlanStudy.tsx          # 学习页（Study Room）
│
├── sql/
│   └── init.sql                      # 数据库初始化脚本
│
├── doc/                              # 项目文档
│   ├── requirement.md                # 需求文档
│   ├── spec.md                       # 技术规格说明书
│   └── mvp.md                        # MVP 开发规格
│
├── FrontendDesign/                   # 前端设计稿 / 样式参考
├── .gitignore                        # Git 忽略规则
└── README.md                         # 项目简介
```

---

## 5. 数据库部署

### 5.1 创建数据库

连接 MySQL 并执行：

```sql
CREATE DATABASE IF NOT EXISTS english_learning 
  DEFAULT CHARACTER SET utf8mb4 
  COLLATE utf8mb4_unicode_ci;
```

### 5.2 初始化表结构

#### 方式一：执行 SQL 脚本（推荐首次部署）

```powershell
mysql -u root -p < sql/init.sql
```

脚本会自动创建以下表：

#### 方式二：自动建表

MyBatis-Plus 配合代码中的 `@TableName` 注解会自动映射，但 **建议首次部署仍通过 SQL 脚本创建，以确保字段约束和注释完整**。

### 5.3 数据库表结构

#### `user` 表 — 用户

| 字段 | 类型 | 约束 | 说明 |
|------|------|------|------|
| `id` | BIGINT | PK, AUTO_INCREMENT | 主键 |
| `username` | VARCHAR(255) | NOT NULL | 用户名 |
| `password` | VARCHAR(255) | NOT NULL | 密码（BCrypt 加密存储） |
| `created_at` | DATETIME | NOT NULL | 创建时间 |

> **注意**: `user` 表由后端 `AuthService.initUsers()` 在启动时自动创建并初始化。如果 SQL 脚本中没有此表的建表语句，需确保 MyBatis-Plus 自动建表功能开启，或手动执行：

```sql
USE english_learning;

CREATE TABLE IF NOT EXISTS `user` (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(255) NOT NULL,
    password VARCHAR(255) NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci COMMENT = '用户表';
```

#### `study_plan` 表 — 学习计划

| 字段 | 类型 | 约束 | 说明 |
|------|------|------|------|
| `id` | BIGINT | PK, AUTO_INCREMENT | 主键 |
| `user_id` | BIGINT | | 所属用户 ID |
| `video_url` | VARCHAR(500) | NOT NULL | YouTube 视频地址 |
| `video_title` | VARCHAR(255) | NOT NULL | 视频标题 |
| `duration_seconds` | INT | NOT NULL | 视频总时长（秒） |
| `current_day` | INT | NOT NULL, DEFAULT 1 | 当前学习天数 (1-7) |
| `status` | VARCHAR(20) | NOT NULL, DEFAULT 'NOT_STARTED' | 状态: NOT_STARTED / IN_PROGRESS / COMPLETED / CANCELLED |
| `start_date` | DATE | | 计划开始日期 |
| `end_date` | DATE | | 计划结束日期（start_date + 6 天） |
| `created_at` | DATETIME | NOT NULL, DEFAULT NOW() | 创建时间 |

#### `daily_task` 表 — 每日任务

| 字段 | 类型 | 约束 | 说明 |
|------|------|------|------|
| `id` | BIGINT | PK, AUTO_INCREMENT | 主键 |
| `plan_id` | BIGINT | NOT NULL, FK → study_plan.id | 关联计划 ID |
| `day_number` | INT | NOT NULL | 第几天 (1-7) |
| `task_type` | VARCHAR(20) | NOT NULL | 任务类型: PREVIEW / DEEP_STUDY / REVIEW |
| `segment_start` | INT | NULL | 片段起始秒（null = 全片） |
| `segment_end` | INT | NULL | 片段结束秒（null = 全片） |
| `completed` | BOOLEAN | NOT NULL, DEFAULT FALSE | 是否完成 |
| `scheduled_date` | DATE | | 该任务对应的实际日期 |
| `completed_at` | DATETIME | NULL | 完成时间 |

### 5.4 ER 关系图

```
User (1) ──── (N) StudyPlan (1) ──── (7) DailyTask
```

- 一个用户可以有多个学习计划（同一时刻只能有一个活跃计划）
- 一个学习计划固定生成 7 个每日任务

---

## 6. 后端部署

### 6.1 配置环境变量

在 `backend/` 目录下创建 `.env` 文件：

```env
# ========== 数据库配置 ==========
DB_HOST=localhost
DB_PORT=3306
DB_NAME=english_learning
DB_USERNAME=root
DB_PASSWORD=your_password

# ========== JWT 配置 ==========
# 密钥至少 32 个字符
JWT_SECRET=YourSecretKeyAtLeast32CharactersLong
# Token 有效期（天）
JWT_EXPIRATION_DAYS=7

# ========== 初始化用户 ==========
# 格式: username:password,username:password
# 应用启动时自动创建（已存在则跳过）
INIT_USERS=admin:123456
```

> ⚠️ **安全提醒**: `.env` 文件已在 `.gitignore` 中排除，**切勿提交到版本控制**。

### 6.2 application.yml 配置说明

```yaml
server:
  port: ${SERVER_PORT:8080}        # 可通过 SERVER_PORT 环境变量覆盖

spring:
  datasource:
    url: jdbc:mysql://${DB_HOST}:${DB_PORT}/${DB_NAME}?useUnicode=true&characterEncoding=utf-8&serverTimezone=Asia/Shanghai
    username: ${DB_USERNAME}
    password: ${DB_PASSWORD}
    driver-class-name: com.mysql.cj.jdbc.Driver

mybatis-plus:
  configuration:
    map-underscore-to-camel-case: true        # 自动驼峰映射
    log-impl: org.apache.ibatis.logging.stdout.StdOutImpl  # SQL 日志（生产环境建议关闭）
  global-config:
    db-config:
      id-type: auto                           # 主键自增
```

### 6.3 启动后端

```powershell
cd backend
mvn spring-boot:run
```

或者使用 Maven Wrapper（无需本地安装 Maven）：

```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

### 6.4 构建生产包

```powershell
cd backend
mvn clean package -DskipTests
```

生成的 JAR 包位于 `backend/target/english-learning-by-video-0.1.0.jar`

运行：

```powershell
java -jar target/english-learning-by-video-0.1.0.jar
```

### 6.5 后端启动验证

后端启动成功后，控制台会输出：

```
Initialized user: admin
Started Application in X.XX seconds
```

验证接口可用性：

```powershell
# 测试登录接口
curl -X POST http://localhost:8080/api/auth/login `
  -H "Content-Type: application/json" `
  -d '{"username":"admin","password":"123456"}'
```

期望返回：

```json
{
  "token": "eyJhbGciOiJIUzI1NiJ9...",
  "username": "admin"
}
```

### 6.6 CORS 配置

后端默认允许以下前端源跨域访问：

- `http://localhost:5173`
- `http://127.0.0.1:5173`

如需修改，编辑 `WebConfig.java` 中的 `corsFilter()` 方法。

---

## 7. 前端部署

### 7.1 安装依赖

```powershell
cd frontend
npm install
```

### 7.2 环境变量（可选）

前端 API 地址通过 `VITE_API_BASE_URL` 环境变量配置，默认值为 `http://localhost:8080/api`。

如需自定义，在 `frontend/` 目录创建 `.env` 文件：

```env
VITE_API_BASE_URL=http://your-api-server:8080/api
```

### 7.3 开发模式启动

```powershell
cd frontend
npm run dev
```

启动后访问 `http://localhost:5173`

### 7.4 构建生产包

```powershell
cd frontend
npm run build
```

构建产物位于 `frontend/dist/` 目录，可部署到任意静态文件服务器（Nginx、Caddy、Vercel 等）。

### 7.5 前端路由说明

| 路由 | 页面 | 鉴权 | 说明 |
|------|------|------|------|
| `/login` | Login.tsx | ❌ | 登录页 |
| `/plan/create` | PlanCreate.tsx | ✅ | 创建学习计划 / 我的计划 |
| `/plan/study/:id` | PlanStudy.tsx | ✅ | 学习房间（视频播放 + 任务完成） |
| `/plan/study/active` | PlanStudy.tsx | ✅ | 自动跳转当前活跃计划 |
| `*` | 重定向 | - | 默认跳转到 `/plan/create` |

### 7.6 静态资源说明

`frontend/public/` 目录下包含用于本地测试的视频和字幕文件：

| 文件 | 大小 | 说明 |
|------|------|------|
| `sample-video.mp4` | ~74 MB | 示例视频 |
| `sample-subtitle.vtt` | ~43 KB | 中英双语合并字幕 |
| `sample-video.en.vtt` | ~26 KB | 英文字幕 |
| `sample-video.zh-Hans.vtt` | ~25 KB | 中文字幕 |

> **注意**: `.mp4` 文件已在 `.gitignore` 中排除，部署时需单独处理视频文件。

---

## 8. 测试用户

### 8.1 预置用户

后端通过 `.env` 文件中的 `INIT_USERS` 配置自动创建初始用户。应用**每次启动时**检查用户是否存在，不存在则自动创建。

| 用户名 | 密码 | 说明 |
|--------|------|------|
| `admin` | `123456` | 默认管理员账户 |
| `Haren` | `123456` | 测试用户（可选，按 .env 配置） |

### 8.2 添加新用户

编辑 `backend/.env` 文件中的 `INIT_USERS`，格式为逗号分隔的 `用户名:密码` 对：

```env
INIT_USERS=admin:123456,Haren:123456,newuser:mypassword
```

**重启后端**后新用户将自动创建。

### 8.3 密码存储

- 所有密码以 **BCrypt** 哈希存储，不可逆
- 初始密码仅在 `.env` 文件中以明文存在

### 8.4 登录流程

1. 访问 `http://localhost:5173/login`
2. 输入用户名和密码（登录页默认预填 `admin` / `123456`）
3. 登录成功后自动跳转到 `/plan/create`
4. Token 存储在 `localStorage` 中，有效期 7 天

---

## 9. API 接口文档

### 9.1 认证接口

#### POST `/api/auth/login` — 用户登录

**请求体**:

```json
{
  "username": "admin",
  "password": "123456"
}
```

**成功响应** (200):

```json
{
  "token": "eyJhbGciOiJIUzI1NiJ9...",
  "username": "admin"
}
```

**失败响应** (400):

```json
{
  "error": "用户名或密码错误"
}
```

### 9.2 学习计划接口

> 以下接口均需在请求头添加 `Authorization: Bearer <token>`

#### POST `/api/plan` — 创建学习计划

**请求体**:

```json
{
  "youtubeUrl": "https://youtu.be/XrAoDZLZZ1g",
  "startDate": "2026-03-10"
}
```

**成功响应** (200): 返回创建的 `StudyPlan` 对象

**业务规则**:
- 视频时长必须在 10-15 分钟范围内
- 同一用户同时只能有一个活跃计划
- 系统自动将视频拆分为 5 个等长片段，生成 7 天任务

#### GET `/api/plan/active` — 获取当前活跃计划

**成功响应** (200):

- 有活跃计划: 返回 `PlanDetailResponse`（含计划信息 + 7 天任务列表）
- 无活跃计划: 返回 `{"plan": "none"}`

#### GET `/api/plan/{id}` — 获取计划详情

返回计划信息及其所有每日任务。

#### GET `/api/plan/{id}/today` — 获取今日任务

返回当天对应的 `DailyTask` 对象。

#### PUT `/api/plan/{id}/day/{day}/complete` — 标记任务完成

- 支持补学：只要在计划有效期内（start_date ~ end_date），可完成任意未完成任务
- 完成最后一天（Day 7）时，计划状态自动变为 `COMPLETED`

#### DELETE `/api/plan/{id}/cancel` — 取消计划

将计划状态设为 `CANCELLED`，保留历史数据。

#### GET `/api/plan/calendar?yearMonth=yyyy-MM` — 获取日历数据

返回指定月份的学习日历，每天标记状态：`completed` / `missed` / `pending` / `none`

---

## 10. 认证机制

### 10.1 流程概览

```
┌──────────┐     POST /api/auth/login      ┌──────────┐
│  前端    │ ──── username + password ────→ │  后端    │
│ (React)  │ ←──── JWT Token ──────────── │ (Spring) │
└──────────┘                               └──────────┘
     │                                          │
     │  后续请求: Authorization: Bearer <token>  │
     │ ──────────────────────────────────────→   │
     │         JwtInterceptor 校验 Token         │
     │ ←──── 200 数据 / 401 未授权 ────────────  │
```

### 10.2 Token 细节

| 属性 | 值 |
|------|-----|
| 算法 | HS256 |
| Subject | userId |
| Claim | username |
| 有效期 | 7 天（可配置） |
| 签名密钥 | `JWT_SECRET` 环境变量 |

### 10.3 前端处理

- **Axios 请求拦截器**: 自动从 `localStorage` 读取 token 附加到请求头
- **Axios 响应拦截器**: 收到 401 时清除本地 token，重定向到 `/login`
- **路由守卫**: `RequireAuth` 组件检查 token，无 token 则重定向登录页

### 10.4 放行规则

| 路径 | 是否需要认证 |
|------|-------------|
| `/api/auth/**` | ❌ 放行 |
| `/api/**` (其余) | ✅ 需要 JWT |
| OPTIONS 预检请求 | ❌ 放行 |

---

## 11. 核心业务逻辑

### 11.1 创建学习计划流程

```
用户提交 YouTube URL + 开始日期
        │
        ▼
  检查是否有活跃计划（同时只能一个）
        │
        ▼
  调用 YouTubeService 获取视频信息
   ├── 已知测试视频 → 直接返回 mock 数据
   ├── 网络可用 → oembed API 取标题, 页面解析取时长
   └── 网络不可达 → 回退 mock 数据（12 分钟）
        │
        ▼
  校验视频时长（10 分钟 ≤ 时长 ≤ 15 分钟）
        │
        ▼
  创建 StudyPlan 记录 + 生成 7 个 DailyTask
```

### 11.2 七天任务分配

| 天数 | 类型 | 片段范围 | 说明 |
|------|------|---------|------|
| Day 1 | PREVIEW | 全片 (null) | 中英双语字幕预习全片 |
| Day 2 | DEEP_STUDY | 0s ~ 片段1结束 | 精研第 1 段 |
| Day 3 | DEEP_STUDY | 片段1结束 ~ 片段2结束 | 精研第 2 段 |
| Day 4 | DEEP_STUDY | 片段2结束 ~ 片段3结束 | 精研第 3 段 |
| Day 5 | DEEP_STUDY | 片段3结束 ~ 片段4结束 | 精研第 4 段 |
| Day 6 | DEEP_STUDY | 片段4结束 ~ 视频结尾 | 精研第 5 段 |
| Day 7 | REVIEW | 全片 (null) | 无字幕复盘全片 |

### 11.3 已知测试视频

代码中硬编码了两个测试视频 ID，无需网络请求即可使用：

| Video ID | 标题 | 时长 |
|----------|------|------|
| `XrAoDZLZZ1g` | MVP Sample Video - 10 Years of Minecraft | 14 分 24 秒 |
| `7J0ru0g3RUw` | I Spent 50 Hours In Solitary Confinement | 12 分 35 秒 |

---

## 12. 常见问题排查

### 12.1 后端启动失败

**问题**: `Communications link failure` 或数据库连接错误

**解决**:
1. 确认 MySQL 服务已启动
2. 确认 `backend/.env` 中的数据库连接信息正确
3. 确认数据库 `english_learning` 已创建

---

**问题**: `Table 'english_learning.user' doesn't exist`

**解决**:
MyBatis-Plus 不会自动建表，需先执行 SQL 脚本：

```powershell
mysql -u root -p english_learning < sql/init.sql
```

同时手动创建 `user` 表（init.sql 中未包含此表）：

```sql
USE english_learning;
CREATE TABLE IF NOT EXISTS `user` (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(255) NOT NULL,
    password VARCHAR(255) NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;
```

---

**问题**: `JWT_SECRET` 长度不足导致签名失败

**解决**:
确保 `JWT_SECRET` 至少 32 个字符（256 位 HMAC 密钥要求）。

### 12.2 前端启动失败

**问题**: `npm install` 失败

**解决**:
```powershell
# 清除缓存重试
cd frontend
Remove-Item -Recurse -Force node_modules, package-lock.json
npm install
```

---

**问题**: 前端无法连接后端 API

**检查清单**:
1. 后端是否运行在 `http://localhost:8080`
2. 浏览器控制台是否有 CORS 错误
3. 如果后端端口不是 8080，配置 `VITE_API_BASE_URL` 环境变量

### 12.3 登录失败

**问题**: 登录返回 `用户名或密码错误`

**解决**:
1. 确认 `backend/.env` 中的 `INIT_USERS` 配置
2. 重启后端，查看控制台是否输出 `Initialized user: admin`
3. 如果之前修改过 `INIT_USERS` 的密码，旧密码已存储在数据库中，新密码不会覆盖已存在的用户

---

## 13. 生产环境部署建议

### 13.1 安全加固

- [ ] 修改 `JWT_SECRET` 为随机生成的 64 位字符串
- [ ] 修改所有测试用户密码
- [ ] 移除 `application.yml` 中的 SQL 日志（`log-impl` 行）
- [ ] 配置 HTTPS
- [ ] 更新 CORS 白名单为实际域名

### 13.2 部署检查清单

- [ ] MySQL 数据库已创建并执行了初始化脚本
- [ ] `user` 表已手动创建（init.sql 未包含）
- [ ] `backend/.env` 已正确配置
- [ ] 后端 JAR 包已构建（`mvn clean package`）
- [ ] 前端已构建（`npm run build`）
- [ ] CORS 白名单已更新
- [ ] JWT_SECRET 已替换为高强度密钥
- [ ] 测试用户密码已修改
- [ ] HTTPS 已启用

### 13.3 快速启动命令汇总

```powershell
# ===== 1. 数据库 =====
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS english_learning DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
mysql -u root -p english_learning < sql/init.sql

# ===== 2. 后端 =====
cd backend
# 编辑 .env 文件配置数据库和 JWT
mvn spring-boot:run

# ===== 3. 前端（新终端窗口）=====
cd frontend
npm install
npm run dev

# ===== 4. 访问 =====
# 浏览器打开: http://localhost:5173
# 默认账号: admin / 123456
```

---

> 📝 **文档维护**: 本文档应随项目迭代同步更新。如有任何部署问题，请参考 `doc/` 目录下的需求文档和技术规格说明书。
