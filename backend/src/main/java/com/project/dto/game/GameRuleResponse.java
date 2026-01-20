package com.project.dto.game;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class GameRuleResponse {
    private java.util.List<RuleContent> rules;

    @Getter
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class RuleContent {
        private String title;
        private String content;
    }
}
