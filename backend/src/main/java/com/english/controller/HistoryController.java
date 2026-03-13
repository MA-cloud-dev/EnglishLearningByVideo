package com.english.controller;

import com.english.dto.HistoryPlanDetailResponse;
import com.english.dto.HistoryPlanSummaryResponse;
import com.english.service.HistoryService;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/history")
@RequiredArgsConstructor
public class HistoryController {

    private final HistoryService historyService;

    @GetMapping("/plans")
    public ResponseEntity<List<HistoryPlanSummaryResponse>> getHistoryPlans(HttpServletRequest httpRequest) {
        Long userId = (Long) httpRequest.getAttribute("userId");
        return ResponseEntity.ok(historyService.getHistoryPlans(userId));
    }

    @GetMapping("/plans/{id}")
    public ResponseEntity<HistoryPlanDetailResponse> getHistoryPlanDetail(@PathVariable Long id,
            HttpServletRequest httpRequest) {
        Long userId = (Long) httpRequest.getAttribute("userId");
        return ResponseEntity.ok(historyService.getHistoryPlanDetail(id, userId));
    }

    @DeleteMapping("/plans/{id}")
    public ResponseEntity<Map<String, String>> deleteHistoryPlan(@PathVariable Long id, HttpServletRequest httpRequest) {
        Long userId = (Long) httpRequest.getAttribute("userId");
        historyService.deleteHistoryPlan(id, userId);
        return ResponseEntity.ok(Map.of("message", "历史记录已删除"));
    }
}
