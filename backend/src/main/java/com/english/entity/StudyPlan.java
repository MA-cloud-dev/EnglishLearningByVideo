package com.english.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@TableName("study_plan")
public class StudyPlan {

    @TableId(type = IdType.AUTO)
    private Long id;

    private Long userId;

    private String videoUrl;

    private String videoTitle;

    private Integer durationSeconds;

    private Integer currentDay;

    private String status;

    private LocalDate startDate;

    private LocalDate endDate;

    private LocalDateTime createdAt;
}
