package com.english.dto;

import lombok.Data;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
public class HistoryPlanSummaryResponse {

    private Long id;

    private String videoUrl;

    private String videoTitle;

    private Integer durationSeconds;

    private String status;

    private LocalDate startDate;

    private LocalDate endDate;

    private LocalDateTime createdAt;

    private Integer completedDays;

    private Integer totalDays;
}
