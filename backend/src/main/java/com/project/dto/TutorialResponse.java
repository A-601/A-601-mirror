package com.project.dto;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class TutorialResponse {
    private Boolean tutorialViewed;
    private String url;
}
