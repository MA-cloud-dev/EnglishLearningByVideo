package com.english.service;

import com.baomidou.mybatisplus.core.conditions.query.QueryWrapper;
import com.baomidou.mybatisplus.core.conditions.update.UpdateWrapper;
import com.english.dto.HistoryPlanDetailResponse;
import com.english.dto.HistoryPlanSummaryResponse;
import com.english.entity.DailyTask;
import com.english.entity.StudyPlan;
import com.english.mapper.DailyTaskMapper;
import com.english.mapper.StudyPlanMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class HistoryService {

    private static final Set<String> HISTORY_STATUSES = Set.of("COMPLETED", "CANCELLED");
    private static final int TOTAL_DAYS = 7;

    private final StudyPlanMapper studyPlanMapper;
    private final DailyTaskMapper dailyTaskMapper;

    public List<HistoryPlanSummaryResponse> getHistoryPlans(Long userId) {
        normalizeExpiredPlans(userId);

        List<StudyPlan> plans = studyPlanMapper.selectList(
                new QueryWrapper<StudyPlan>()
                        .eq("user_id", userId)
                        .in("status", HISTORY_STATUSES)
                        .orderByDesc("created_at"));

        if (plans.isEmpty()) {
            return Collections.emptyList();
        }

        List<Long> planIds = plans.stream().map(StudyPlan::getId).toList();
        Map<Long, Long> completedCountMap = dailyTaskMapper.selectList(
                new QueryWrapper<DailyTask>()
                        .in("plan_id", planIds))
                .stream()
                .filter(task -> Boolean.TRUE.equals(task.getCompleted()))
                .collect(Collectors.groupingBy(DailyTask::getPlanId, Collectors.counting()));

        return plans.stream()
                .map(plan -> toSummary(plan, completedCountMap.getOrDefault(plan.getId(), 0L).intValue()))
                .toList();
    }

    public HistoryPlanDetailResponse getHistoryPlanDetail(Long planId, Long userId) {
        normalizeExpiredPlans(userId);

        StudyPlan plan = findHistoryPlan(planId, userId);

        List<DailyTask> tasks = dailyTaskMapper.selectList(
                new QueryWrapper<DailyTask>()
                        .eq("plan_id", planId)
                        .orderByAsc("day_number"));

        int completedDays = (int) tasks.stream()
                .filter(task -> Boolean.TRUE.equals(task.getCompleted()))
                .count();

        HistoryPlanDetailResponse response = new HistoryPlanDetailResponse();
        response.setPlan(toSummary(plan, completedDays));
        response.setTasks(tasks);
        return response;
    }

    @Transactional
    public void deleteHistoryPlan(Long planId, Long userId) {
        normalizeExpiredPlans(userId);
        findHistoryPlan(planId, userId);

        dailyTaskMapper.delete(new QueryWrapper<DailyTask>().eq("plan_id", planId));
        studyPlanMapper.deleteById(planId);
    }

    private void normalizeExpiredPlans(Long userId) {
        LocalDate today = LocalDate.now();
        studyPlanMapper.update(null,
                new UpdateWrapper<StudyPlan>()
                        .eq("user_id", userId)
                        .eq("status", "IN_PROGRESS")
                        .isNotNull("end_date")
                        .lt("end_date", today)
                        .set("status", "COMPLETED"));
    }

    private StudyPlan findHistoryPlan(Long planId, Long userId) {
        StudyPlan plan = studyPlanMapper.selectOne(
                new QueryWrapper<StudyPlan>()
                        .eq("id", planId)
                        .eq("user_id", userId)
                        .in("status", HISTORY_STATUSES)
                        .last("LIMIT 1"));

        if (plan == null) {
            throw new RuntimeException("历史计划不存在");
        }

        return plan;
    }

    private HistoryPlanSummaryResponse toSummary(StudyPlan plan, int completedDays) {
        HistoryPlanSummaryResponse response = new HistoryPlanSummaryResponse();
        response.setId(plan.getId());
        response.setVideoUrl(plan.getVideoUrl());
        response.setVideoTitle(plan.getVideoTitle());
        response.setDurationSeconds(plan.getDurationSeconds());
        response.setStatus(plan.getStatus());
        response.setStartDate(plan.getStartDate());
        response.setEndDate(plan.getEndDate());
        response.setCreatedAt(plan.getCreatedAt());
        response.setCompletedDays(completedDays);
        response.setTotalDays(TOTAL_DAYS);
        return response;
    }
}
