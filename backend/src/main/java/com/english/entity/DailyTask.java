package com.english.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@TableName("daily_task")
public class DailyTask {

    @TableId(type = IdType.AUTO)
    private Long id;

    private Long planId;

    private Integer dayNumber;

    private String taskType;

    private Integer segmentStart;

    private Integer segmentEnd;

    private Boolean completed;

    private LocalDate scheduledDate;

    private LocalDateTime completedAt;
}
