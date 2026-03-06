# 技术规格说明书 - EnglishLearningByVideo

## 1. 项目概述

一个基于 Web 的英语学习平台，通过结构化的视频学习流程（周计划 + 日 SOP），帮助用户以"每天 40 分钟、每周一个视频"的节奏持续提升英语能力。

## 2. 系统架构

```
┌─────────────────────────────────────────────┐
│                  前端 (Web)                  │
│         React / Next.js + TypeScript         │
├─────────────────────────────────────────────┤
│                 后端 (API)                   │
│            Spring Boot (Java)                │
├──────────┬──────────┬───────────────────────┤
│  MySQL   │  Redis   │   YouTube Data API    │
│ (持久化)  │ (缓存)   │   (视频/字幕获取)      │
└──────────┴──────────┴───────────────────────┘
```

## 3. 核心数据模型

### 3.1 用户 (User)

| 字段 | 类型 | 说明 |
|------|------|------|
| id | BIGINT | 主键 |
| email | VARCHAR(255) | 邮箱 |
| password_hash | VARCHAR(255) | 密码哈希 |
| nickname | VARCHAR(100) | 昵称 |
| created_at | DATETIME | 注册时间 |

### 3.2 月计划 (MonthlyPlan)

| 字段 | 类型 | 说明 |
|------|------|------|
| id | BIGINT | 主键 |
| user_id | BIGINT | 用户 ID |
| year_month | VARCHAR(7) | 如 "2026-03" |
| status | ENUM | ACTIVE / COMPLETED |
| created_at | DATETIME | 创建时间 |

### 3.3 视频 (Video)

| 字段 | 类型 | 说明 |
|------|------|------|
| id | BIGINT | 主键 |
| youtube_url | VARCHAR(500) | YouTube 链接 |
| title | VARCHAR(255) | 视频标题 |
| duration_seconds | INT | 视频时长（秒） |
| thumbnail_url | VARCHAR(500) | 缩略图 |

### 3.4 周计划 (WeeklyPlan)

| 字段 | 类型 | 说明 |
|------|------|------|
| id | BIGINT | 主键 |
| monthly_plan_id | BIGINT | 月计划 ID |
| video_id | BIGINT | 视频 ID |
| week_number | INT | 第几周 (1-4) |
| start_date | DATE | 开始日期 |
| status | ENUM | NOT_STARTED / IN_PROGRESS / COMPLETED |

### 3.5 每日任务 (DailyTask)

| 字段 | 类型 | 说明 |
|------|------|------|
| id | BIGINT | 主键 |
| weekly_plan_id | BIGINT | 周计划 ID |
| day_number | INT | 第几天 (1-7) |
| task_type | ENUM | PREVIEW / DEEP_STUDY / REVIEW |
| segment_start | INT | 片段起始秒数 |
| segment_end | INT | 片段结束秒数 |
| status | ENUM | PENDING / COMPLETED |
| completed_at | DATETIME | 完成时间 |

### 3.6 学习记录 (StudyRecord)

| 字段 | 类型 | 说明 |
|------|------|------|
| id | BIGINT | 主键 |
| daily_task_id | BIGINT | 每日任务 ID |
| step_number | INT | 步骤 (1-4) |
| blind_listen_rate | INT | 盲听理解度 (%) |
| vocab_chunks | TEXT | 摘录的词块 (JSON) |
| hardest_sentence | TEXT | 最难句 |
| shadow_read_count | INT | 跟读次数 |
| output_content | TEXT | 造句/总结输出 |
| created_at | DATETIME | 记录时间 |

## 4. 页面结构

```
/                        → 着陆页/登录
/dashboard               → 学习主页（当前进度、今日任务）
/plan/monthly             → 月计划总览
/plan/weekly/:weekId      → 周计划详情
/study/:dailyTaskId       → 每日学习页（四步 SOP 流程）
/review/:weeklyPlanId     → 周末复盘页
/history                  → 历史学习记录
/settings                 → 设置页
```

## 5. 每日学习页核心交互流程

```mermaid
flowchart TD
    A[进入每日学习页] --> B{Day 类型?}
    B -->|Day 1 准备日| C[播放完整视频<br/>中英双语字幕]
    B -->|Day 2~6 精研日| D[Step 1: 盲听<br/>关闭字幕 × 2遍<br/>记录理解度]
    B -->|Day 7 复盘日| H[无字幕通看全片]

    D --> E[Step 2: 英文字幕查漏<br/>暂停/回退<br/>摘录 3~5 词块]
    E --> F[Step 3: 影子跟读<br/>逐句模仿<br/>记录跟读次数]
    F --> G[Step 4: 闭环输出<br/>造句/写总结]
    G --> I[打卡完成 ✅]
    C --> I
    H --> J[展示周量化数据]
    J --> I
```

## 6. API 设计（RESTful）

### 6.1 用户

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/auth/register` | 注册 |
| POST | `/api/auth/login` | 登录 |
| GET | `/api/user/profile` | 获取用户信息 |

### 6.2 计划

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/plan/monthly` | 创建月计划 |
| GET | `/api/plan/monthly/:id` | 获取月计划详情 |
| GET | `/api/plan/weekly/:id` | 获取周计划详情 |
| GET | `/api/plan/daily/today` | 获取今日任务 |

### 6.3 学习

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/study/record` | 提交学习记录 |
| GET | `/api/study/record/:dailyTaskId` | 获取某天学习记录 |
| POST | `/api/study/checkin` | 打卡 |

### 6.4 视频

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/video/import` | 导入 YouTube 视频 |
| GET | `/api/video/:id` | 获取视频信息 |
| GET | `/api/video/:id/segments` | 获取视频片段列表 |

### 6.5 统计

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/stats/weekly/:weeklyPlanId` | 周维度统计 |
| GET | `/api/stats/monthly/:monthlyPlanId` | 月维度统计 |
| GET | `/api/stats/overview` | 总览数据 |

## 7. 技术选型

| 层级 | 技术 | 理由 |
|------|------|------|
| 前端 | React + TypeScript | 组件化、类型安全 |
| UI 库 | Ant Design / Material UI | 成熟生态，开发效率高 |
| 后端 | Spring Boot (Java) | 项目目录名 JavaProject，贴合技术栈 |
| ORM | MyBatis-Plus / JPA | 简化数据库操作 |
| 数据库 | MySQL | 结构化数据存储 |
| 缓存 | Redis | 会话管理、热数据缓存 |
| 视频 | YouTube IFrame API | 嵌入式播放、字幕控制 |
| 构建 | Maven / Gradle | Java 项目标准构建工具 |

## 8. 视频播放器要求

- 嵌入 YouTube 播放器（IFrame API）
- 支持指定时间段播放（如 00:00~02:00）
- 支持字幕模式切换：
  - 关闭字幕
  - 仅英文字幕
  - 中英双语字幕
- 支持暂停/回退操作
- 播放进度与学习步骤联动

## 9. 开发分期建议

### Phase 1 — MVP（最小可用版本）

- 用户注册/登录
- 手动创建月计划、添加视频链接
- 自动生成周计划和每日任务
- 每日学习页（四步 SOP 引导）
- 基础打卡功能

### Phase 2 — 数据增强

- 学习数据可视化（图表）
- 词块管理（查看、复习）
- 周/月复盘报告

### Phase 3 — 体验优化

- 视频推荐
- 社交功能（学习小组、排行榜）
- 移动端 PWA 支持
- AI 辅助（发音评测、智能造句反馈）
