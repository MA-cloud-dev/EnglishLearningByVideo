package com.english.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.english.dto.CalendarResponse;
import com.english.dto.CreatePlanRequest;
import com.english.dto.PlanDetailResponse;
import com.english.dto.VideoInfoResponse;
import com.english.entity.DailyTask;
import com.english.entity.StudyPlan;
import com.english.mapper.DailyTaskMapper;
import com.english.mapper.StudyPlanMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class StudyPlanService {

    private final StudyPlanMapper studyPlanMapper;
    private final DailyTaskMapper dailyTaskMapper;
    private final YouTubeService youTubeService;

    /**
     * 创建学习计划：
     * 1. 检查是否有活跃计划
     * 2. 从 YouTube 获取视频信息并校验时长
     * 3. 自动将视频拆分为 5 个片段，生成 7 天任务
     */
    @Transactional
    public StudyPlan createPlan(CreatePlanRequest request, Long userId) {
        // 1. 检查是否存在活跃计划（IN_PROGRESS 且未过期）
        StudyPlan activePlan = getActivePlan(userId);
        if (activePlan != null) {
            throw new IllegalStateException("当前已有进行中的计划，请完成后再创建新计划");
        }

        // 2. 获取视频信息
        VideoInfoResponse videoInfo = youTubeService.fetchVideoInfo(request.getYoutubeUrl());

        // 3. 校验时长
        youTubeService.validateDuration(videoInfo.getDurationSeconds());

        // 4. 解析起始日期
        LocalDate startDate = LocalDate.parse(request.getStartDate(), DateTimeFormatter.ISO_LOCAL_DATE);
        LocalDate endDate = startDate.plusDays(6);

        // 5. 创建计划
        StudyPlan plan = new StudyPlan();
        plan.setUserId(userId);
        plan.setVideoUrl(request.getYoutubeUrl());
        plan.setVideoTitle(videoInfo.getTitle());
        plan.setDurationSeconds(videoInfo.getDurationSeconds());
        plan.setCurrentDay(1);
        plan.setStatus("IN_PROGRESS");
        plan.setStartDate(startDate);
        plan.setEndDate(endDate);
        plan.setCreatedAt(LocalDateTime.now());
        studyPlanMapper.insert(plan);

        // 6. 自动生成 7 天任务
        List<DailyTask> tasks = generateDailyTasks(plan.getId(), videoInfo.getDurationSeconds(), startDate);
        for (DailyTask task : tasks) {
            dailyTaskMapper.insert(task);
        }

        return plan;
    }

    /**
     * 获取当前活跃的计划（IN_PROGRESS 且在有效期内，或尚未开始）
     */
    public StudyPlan getActivePlan(Long userId) {
        List<StudyPlan> plans = studyPlanMapper.selectList(
                new LambdaQueryWrapper<StudyPlan>()
                        .eq(StudyPlan::getUserId, userId)
                        .eq(StudyPlan::getStatus, "IN_PROGRESS")
                        .orderByDesc(StudyPlan::getCreatedAt));

        if (plans.isEmpty())
            return null;

        StudyPlan plan = plans.get(0);
        LocalDate today = LocalDate.now();

        // 如果计划已过期（超过 end_date），自动标记为 COMPLETED
        if (plan.getEndDate() != null && today.isAfter(plan.getEndDate())) {
            plan.setStatus("COMPLETED");
            studyPlanMapper.updateById(plan);
            return null;
        }

        return plan;
    }

    /**
     * 获取计划详情（含所有每日任务）
     */
    public PlanDetailResponse getPlanDetail(Long planId, Long userId) {
        StudyPlan plan = studyPlanMapper.selectById(planId);
        if (plan == null || !plan.getUserId().equals(userId)) {
            throw new RuntimeException("计划不存在或无权限: " + planId);
        }

        List<DailyTask> tasks = dailyTaskMapper.selectList(
                new LambdaQueryWrapper<DailyTask>()
                        .eq(DailyTask::getPlanId, planId)
                        .orderByAsc(DailyTask::getDayNumber));

        PlanDetailResponse response = new PlanDetailResponse();
        response.setPlan(plan);
        response.setTasks(tasks);
        return response;
    }

    /**
     * 获取今日任务
     */
    public DailyTask getTodayTask(Long planId, Long userId) {
        StudyPlan plan = studyPlanMapper.selectById(planId);
        if (plan == null || !plan.getUserId().equals(userId)) {
            throw new RuntimeException("计划不存在或无权限: " + planId);
        }

        return dailyTaskMapper.selectOne(
                new LambdaQueryWrapper<DailyTask>()
                        .eq(DailyTask::getPlanId, planId)
                        .eq(DailyTask::getDayNumber, plan.getCurrentDay()));
    }

    /**
     * 标记某天完成（支持补学）
     * 规则：只要当前日期在计划的 start_date ~ end_date 范围内，就可以完成任意未完成的任务
     */
    @Transactional
    public StudyPlan completeDay(Long planId, Integer day, Long userId) {
        StudyPlan plan = studyPlanMapper.selectById(planId);
        if (plan == null || !plan.getUserId().equals(userId)) {
            throw new RuntimeException("计划不存在或无权限: " + planId);
        }

        // 检查是否在有效期内
        LocalDate today = LocalDate.now();
        if (plan.getEndDate() != null && today.isAfter(plan.getEndDate())) {
            throw new IllegalStateException("计划已过期，无法完成任务");
        }

        // 标记当天任务完成
        DailyTask task = dailyTaskMapper.selectOne(
                new LambdaQueryWrapper<DailyTask>()
                        .eq(DailyTask::getPlanId, planId)
                        .eq(DailyTask::getDayNumber, day));
        if (task == null) {
            throw new RuntimeException("任务不存在: day " + day);
        }

        // 时间锁：不允许提前完成未来日期的任务
        if (task.getScheduledDate() != null && task.getScheduledDate().isAfter(today)) {
            throw new IllegalStateException("该任务计划在 " + task.getScheduledDate() + " 执行，暂时无法提前完成");
        }

        task.setCompleted(true);
        task.setCompletedAt(LocalDateTime.now());
        dailyTaskMapper.updateById(task);

        // 检查是否全部完成
        long pendingCount = dailyTaskMapper.selectCount(
                new LambdaQueryWrapper<DailyTask>()
                        .eq(DailyTask::getPlanId, planId)
                        .eq(DailyTask::getCompleted, false));

        if (pendingCount == 0) {
            plan.setStatus("COMPLETED");
        }

        // 更新 currentDay 为下一个未完成的任务
        DailyTask nextPending = dailyTaskMapper.selectOne(
                new LambdaQueryWrapper<DailyTask>()
                        .eq(DailyTask::getPlanId, planId)
                        .eq(DailyTask::getCompleted, false)
                        .orderByAsc(DailyTask::getDayNumber)
                        .last("LIMIT 1"));
        if (nextPending != null) {
            plan.setCurrentDay(nextPending.getDayNumber());
        } else {
            plan.setCurrentDay(7);
        }

        studyPlanMapper.updateById(plan);
        return plan;
    }

    /**
     * 取消计划（将状态设为 CANCELLED，保留历史数据）
     */
    @Transactional
    public void cancelPlan(Long planId, Long userId) {
        StudyPlan plan = studyPlanMapper.selectById(planId);
        if (plan == null || !plan.getUserId().equals(userId)) {
            throw new RuntimeException("计划不存在或无权限: " + planId);
        }
        if (!"IN_PROGRESS".equals(plan.getStatus())) {
            throw new IllegalStateException("只能取消进行中的计划");
        }
        plan.setStatus("CANCELLED");
        studyPlanMapper.updateById(plan);
    }

    /**
     * 获取日历数据
     * 
     * @param yearMonth 格式: "2026-03"
     */
    public CalendarResponse getCalendarData(String yearMonth, Long userId) {
        YearMonth ym = YearMonth.parse(yearMonth, DateTimeFormatter.ofPattern("yyyy-MM"));
        LocalDate monthStart = ym.atDay(1);
        LocalDate monthEnd = ym.atEndOfMonth();

        // 只查询当前活跃计划（IN_PROGRESS），历史计划不显示
        List<StudyPlan> plans = studyPlanMapper.selectList(
                new LambdaQueryWrapper<StudyPlan>()
                        .eq(StudyPlan::getUserId, userId)
                        .eq(StudyPlan::getStatus, "IN_PROGRESS")
                        .le(StudyPlan::getStartDate, monthEnd)
                        .ge(StudyPlan::getEndDate, monthStart));

        // 收集所有计划的任务
        Map<LocalDate, DailyTask> taskMap = new java.util.HashMap<>();
        for (StudyPlan plan : plans) {
            List<DailyTask> tasks = dailyTaskMapper.selectList(
                    new LambdaQueryWrapper<DailyTask>()
                            .eq(DailyTask::getPlanId, plan.getId()));
            for (DailyTask task : tasks) {
                if (task.getScheduledDate() != null) {
                    taskMap.put(task.getScheduledDate(), task);
                }
            }
        }

        // 构建日历数据
        CalendarResponse response = new CalendarResponse();
        List<CalendarResponse.CalendarDay> days = new ArrayList<>();
        LocalDate today = LocalDate.now();

        for (LocalDate date = monthStart; !date.isAfter(monthEnd); date = date.plusDays(1)) {
            CalendarResponse.CalendarDay calDay = new CalendarResponse.CalendarDay();
            calDay.setDate(date.toString());

            DailyTask task = taskMap.get(date);
            if (task != null) {
                calDay.setDayNumber(task.getDayNumber());
                if (task.getCompleted()) {
                    calDay.setStatus("completed");
                } else if (date.isBefore(today)) {
                    calDay.setStatus("missed");
                } else {
                    calDay.setStatus("pending");
                }
            } else {
                calDay.setStatus("none");
            }
            days.add(calDay);
        }

        response.setDays(days);
        return response;
    }

    /**
     * 生成 7 天每日任务
     * Day 1: PREVIEW (全片)
     * Day 2-6: DEEP_STUDY (各片段)
     * Day 7: REVIEW (全片)
     */
    private List<DailyTask> generateDailyTasks(Long planId, int durationSeconds, LocalDate startDate) {
        List<DailyTask> tasks = new ArrayList<>();
        int segmentDuration = durationSeconds / 5;

        // Day 1 - 准备日：完整视频
        DailyTask day1 = new DailyTask();
        day1.setPlanId(planId);
        day1.setDayNumber(1);
        day1.setTaskType("PREVIEW");
        day1.setSegmentStart(null);
        day1.setSegmentEnd(null);
        day1.setCompleted(false);
        day1.setScheduledDate(startDate);
        tasks.add(day1);

        // Day 2~6 - 精研日：每天一个片段
        for (int i = 0; i < 5; i++) {
            DailyTask dayTask = new DailyTask();
            dayTask.setPlanId(planId);
            dayTask.setDayNumber(i + 2);
            dayTask.setTaskType("DEEP_STUDY");
            dayTask.setSegmentStart(i * segmentDuration);
            dayTask.setSegmentEnd((i + 1) * segmentDuration);
            dayTask.setCompleted(false);
            dayTask.setScheduledDate(startDate.plusDays(i + 1));
            tasks.add(dayTask);
        }

        // Day 7 - 复盘日：完整视频
        DailyTask day7 = new DailyTask();
        day7.setPlanId(planId);
        day7.setDayNumber(7);
        day7.setTaskType("REVIEW");
        day7.setSegmentStart(null);
        day7.setSegmentEnd(null);
        day7.setCompleted(false);
        day7.setScheduledDate(startDate.plusDays(6));
        tasks.add(day7);

        return tasks;
    }
}
