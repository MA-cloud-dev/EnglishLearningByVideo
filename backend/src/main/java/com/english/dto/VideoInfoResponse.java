package com.english.dto;

import lombok.Data;

@Data
public class VideoInfoResponse {

    private String title;
    private Integer durationSeconds;
    private String thumbnailUrl;
}
