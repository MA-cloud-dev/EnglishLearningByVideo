package com.english.dto;

import com.english.entity.DailyTask;
import com.english.entity.StudyPlan;
import lombok.Data;

import java.util.List;

@Data
public class PlanDetailResponse {

    private StudyPlan plan;

    private List<DailyTask> tasks;
}
