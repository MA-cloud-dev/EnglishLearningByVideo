package com.english.service;

import com.english.dto.HistoryPlanDetailResponse;
import com.english.dto.HistoryPlanSummaryResponse;
import com.english.entity.DailyTask;
import com.english.entity.StudyPlan;
import com.english.mapper.DailyTaskMapper;
import com.english.mapper.StudyPlanMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class HistoryServiceTest {

    @Mock
    private StudyPlanMapper studyPlanMapper;

    @Mock
    private DailyTaskMapper dailyTaskMapper;

    private HistoryService historyService;

    @BeforeEach
    void setUp() {
        historyService = new HistoryService(studyPlanMapper, dailyTaskMapper);
    }

    @Test
    void getHistoryPlans_returnsSummariesAndNormalizesExpiredPlans() {
        StudyPlan completedPlan = buildPlan(1L, "COMPLETED", "https://youtu.be/aaaabbbbbcc",
                "Completed Video", LocalDate.now().minusDays(10), LocalDate.now().minusDays(4));
        StudyPlan cancelledPlan = buildPlan(2L, "CANCELLED", "https://youtu.be/dddddeeeeeff",
                "Cancelled Video", LocalDate.now().minusDays(20), LocalDate.now().minusDays(14));

        when(studyPlanMapper.selectList(any())).thenReturn(List.of(completedPlan, cancelledPlan));
        when(dailyTaskMapper.selectList(any())).thenReturn(List.of(
                buildTask(1L, 1, true),
                buildTask(1L, 2, true),
                buildTask(1L, 3, true),
                buildTask(1L, 4, true),
                buildTask(1L, 5, true),
                buildTask(1L, 6, true),
                buildTask(1L, 7, true),
                buildTask(2L, 1, true),
                buildTask(2L, 2, true),
                buildTask(2L, 3, true),
                buildTask(2L, 4, false),
                buildTask(2L, 5, false),
                buildTask(2L, 6, false),
                buildTask(2L, 7, false)));

        List<HistoryPlanSummaryResponse> result = historyService.getHistoryPlans(99L);

        verify(studyPlanMapper).update(isNull(), any());
        assertEquals(2, result.size());
        assertEquals(1L, result.get(0).getId());
        assertEquals(7, result.get(0).getCompletedDays());
        assertEquals(7, result.get(0).getTotalDays());
        assertEquals(2L, result.get(1).getId());
        assertEquals(3, result.get(1).getCompletedDays());
        assertEquals("CANCELLED", result.get(1).getStatus());
    }

    @Test
    void getHistoryPlanDetail_returnsPlanAndOrderedTasks() {
        StudyPlan plan = buildPlan(5L, "COMPLETED", "https://youtu.be/zzzzzyyyyyx",
                "History Video", LocalDate.now().minusDays(12), LocalDate.now().minusDays(6));
        List<DailyTask> tasks = List.of(
                buildTask(5L, 1, true),
                buildTask(5L, 2, true),
                buildTask(5L, 3, true),
                buildTask(5L, 4, true),
                buildTask(5L, 5, true),
                buildTask(5L, 6, true),
                buildTask(5L, 7, true));

        when(studyPlanMapper.selectOne(any())).thenReturn(plan);
        when(dailyTaskMapper.selectList(any())).thenReturn(tasks);

        HistoryPlanDetailResponse result = historyService.getHistoryPlanDetail(5L, 99L);

        verify(studyPlanMapper).update(isNull(), any());
        assertEquals(5L, result.getPlan().getId());
        assertEquals(7, result.getPlan().getCompletedDays());
        assertEquals(7, result.getTasks().size());
        assertEquals(1, result.getTasks().get(0).getDayNumber());
        assertEquals(7, result.getTasks().get(6).getDayNumber());
    }

    @Test
    void getHistoryPlanDetail_throwsWhenPlanIsMissingOrUnauthorized() {
        when(studyPlanMapper.selectOne(any())).thenReturn(null);

        RuntimeException exception = assertThrows(RuntimeException.class,
                () -> historyService.getHistoryPlanDetail(123L, 99L));

        assertTrue(exception.getMessage().contains("历史计划不存在"));
    }

    private StudyPlan buildPlan(Long id, String status, String videoUrl, String title,
            LocalDate startDate, LocalDate endDate) {
        StudyPlan plan = new StudyPlan();
        plan.setId(id);
        plan.setUserId(99L);
        plan.setVideoUrl(videoUrl);
        plan.setVideoTitle(title);
        plan.setDurationSeconds(720);
        plan.setCurrentDay(7);
        plan.setStatus(status);
        plan.setStartDate(startDate);
        plan.setEndDate(endDate);
        plan.setCreatedAt(LocalDateTime.now().minusDays(id));
        return plan;
    }

    private DailyTask buildTask(Long planId, int dayNumber, boolean completed) {
        DailyTask task = new DailyTask();
        task.setPlanId(planId);
        task.setDayNumber(dayNumber);
        task.setTaskType(dayNumber == 1 ? "PREVIEW" : (dayNumber == 7 ? "REVIEW" : "DEEP_STUDY"));
        task.setSegmentStart(dayNumber == 1 || dayNumber == 7 ? null : (dayNumber - 2) * 120);
        task.setSegmentEnd(dayNumber == 1 || dayNumber == 7 ? null : (dayNumber - 1) * 120);
        task.setCompleted(completed);
        task.setScheduledDate(LocalDate.now().minusDays(8 - dayNumber));
        task.setCompletedAt(completed ? LocalDateTime.now().minusDays(8 - dayNumber) : null);
        return task;
    }
}
