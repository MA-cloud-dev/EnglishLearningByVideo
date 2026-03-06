package com.english.dto;

import lombok.Data;

import java.util.List;

@Data
public class CalendarResponse {

    private List<CalendarDay> days;

    @Data
    public static class CalendarDay {
        private String date; // yyyy-MM-dd
        private String status; // completed / missed / pending / none
        private Integer dayNumber; // 计划中的第几天 (1-7), null 表示无计划
    }
}
