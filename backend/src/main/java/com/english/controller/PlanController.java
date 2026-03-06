package com.english.controller;

import com.english.dto.CalendarResponse;
import com.english.dto.CreatePlanRequest;
import com.english.dto.PlanDetailResponse;
import com.english.entity.DailyTask;
import com.english.entity.StudyPlan;
import com.english.service.StudyPlanService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import jakarta.servlet.http.HttpServletRequest;

import java.util.Map;

@RestController
@RequestMapping("/api/plan")
@RequiredArgsConstructor
public class PlanController {

    private final StudyPlanService studyPlanService;

    /**
     * 创建学习计划
     */
    @PostMapping
    public ResponseEntity<?> createPlan(@RequestBody CreatePlanRequest request, HttpServletRequest httpRequest) {
        Long userId = (Long) httpRequest.getAttribute("userId");
        try {
            StudyPlan plan = studyPlanService.createPlan(request, userId);
            return ResponseEntity.ok(plan);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        } catch (IllegalStateException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(Map.of("error", e.getMessage()));
        }
    }

    /**
     * 获取当前活跃计划
     */
    @GetMapping("/active")
    public ResponseEntity<?> getActivePlan(HttpServletRequest httpRequest) {
        Long userId = (Long) httpRequest.getAttribute("userId");
        StudyPlan plan = studyPlanService.getActivePlan(userId);
        if (plan == null) {
            return ResponseEntity.ok(Map.of("plan", (Object) "none"));
        }
        PlanDetailResponse detail = studyPlanService.getPlanDetail(plan.getId(), userId);
        return ResponseEntity.ok(detail);
    }

    /**
     * 获取计划详情（含所有每日任务）
     */
    @GetMapping("/{id}")
    public ResponseEntity<PlanDetailResponse> getPlanDetail(@PathVariable Long id, HttpServletRequest httpRequest) {
        Long userId = (Long) httpRequest.getAttribute("userId");
        PlanDetailResponse detail = studyPlanService.getPlanDetail(id, userId);
        return ResponseEntity.ok(detail);
    }

    /**
     * 获取今日任务
     */
    @GetMapping("/{id}/today")
    public ResponseEntity<DailyTask> getTodayTask(@PathVariable Long id, HttpServletRequest httpRequest) {
        Long userId = (Long) httpRequest.getAttribute("userId");
        DailyTask task = studyPlanService.getTodayTask(id, userId);
        return ResponseEntity.ok(task);
    }

    /**
     * 标记某天完成（支持补学）
     */
    @PutMapping("/{id}/day/{day}/complete")
    public ResponseEntity<?> completeDay(@PathVariable Long id, @PathVariable Integer day,
            HttpServletRequest httpRequest) {
        Long userId = (Long) httpRequest.getAttribute("userId");
        try {
            StudyPlan plan = studyPlanService.completeDay(id, day, userId);
            return ResponseEntity.ok(plan);
        } catch (IllegalStateException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    /**
     * 取消计划
     */
    @DeleteMapping("/{id}/cancel")
    public ResponseEntity<?> cancelPlan(@PathVariable Long id, HttpServletRequest httpRequest) {
        Long userId = (Long) httpRequest.getAttribute("userId");
        try {
            studyPlanService.cancelPlan(id, userId);
            return ResponseEntity.ok(Map.of("message", "计划已取消"));
        } catch (IllegalStateException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    /**
     * 获取日历数据
     */
    @GetMapping("/calendar")
    public ResponseEntity<CalendarResponse> getCalendarData(@RequestParam String yearMonth,
            HttpServletRequest httpRequest) {
        Long userId = (Long) httpRequest.getAttribute("userId");
        CalendarResponse calendar = studyPlanService.getCalendarData(yearMonth, userId);
        return ResponseEntity.ok(calendar);
    }
}
