-- EnglishLearningByVideo MVP 数据库初始化脚本
-- 请先手动执行此脚本

-- 创建数据库
CREATE DATABASE IF NOT EXISTS english_learning DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE english_learning;

-- 学习计划表
CREATE TABLE IF NOT EXISTS study_plan (
    id BIGINT AUTO_INCREMENT PRIMARY KEY COMMENT '主键',
    video_url VARCHAR(500) NOT NULL COMMENT '视频地址',
    video_title VARCHAR(255) NOT NULL COMMENT '视频标题',
    duration_seconds INT NOT NULL COMMENT '视频总时长（秒）',
    current_day INT NOT NULL DEFAULT 1 COMMENT '当前天数 (1-7)',
    status VARCHAR(20) NOT NULL DEFAULT 'NOT_STARTED' COMMENT '状态: NOT_STARTED / IN_PROGRESS / COMPLETED',
    start_date DATE DEFAULT NULL COMMENT '计划开始日期',
    end_date DATE DEFAULT NULL COMMENT '计划结束日期（start_date + 6天）',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间'
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci COMMENT = '学习计划';

-- 每日任务表
CREATE TABLE IF NOT EXISTS daily_task (
    id BIGINT AUTO_INCREMENT PRIMARY KEY COMMENT '主键',
    plan_id BIGINT NOT NULL COMMENT '关联计划 ID',
    day_number INT NOT NULL COMMENT '第几天 (1-7)',
    task_type VARCHAR(20) NOT NULL COMMENT '任务类型: PREVIEW / DEEP_STUDY / REVIEW',
    segment_start INT DEFAULT NULL COMMENT '片段起始秒 (null=全片)',
    segment_end INT DEFAULT NULL COMMENT '片段结束秒 (null=全片)',
    completed BOOLEAN NOT NULL DEFAULT FALSE COMMENT '是否完成',
    scheduled_date DATE DEFAULT NULL COMMENT '该任务对应的实际日期',
    completed_at DATETIME DEFAULT NULL COMMENT '完成时间',
    CONSTRAINT fk_daily_task_plan FOREIGN KEY (plan_id) REFERENCES study_plan (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci COMMENT = '每日任务';