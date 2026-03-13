package com.english.dto;

import com.english.entity.DailyTask;
import lombok.Data;

import java.util.List;

@Data
public class HistoryPlanDetailResponse {

    private HistoryPlanSummaryResponse plan;

    private List<DailyTask> tasks;
}
