package com.english.dto;

import lombok.Data;

@Data
public class CreatePlanRequest {

    private String youtubeUrl;

    private String startDate; // 格式: yyyy-MM-dd
}
