package com.project.service;

import com.project.dto.game.GameRuleResponse;
import com.project.dto.game.GameStorageResponse;
import org.springframework.stereotype.Service;

import java.util.Arrays;
import java.util.List;

@Service
public class GameService {

    public GameRuleResponse getRules() {
        List<GameRuleResponse.RuleContent> rules = Arrays.asList(
                new GameRuleResponse.RuleContent("게임 소개", "이 게임은 ..."),
                new GameRuleResponse.RuleContent("게임 규칙", "규칙은 ..."),
                new GameRuleResponse.RuleContent("직업 설명", "직업은 ...")
        );
        return GameRuleResponse.builder()
                .rules(rules)
                .build();
    }

    public GameStorageResponse getStorage() {
        List<String> urls = Arrays.asList(
                "https://cdn.example.com/asset1",
                "https://cdn.example.com/asset2"
        );
        return GameStorageResponse.builder()
                .urls(urls)
                .url("https://cdn.example.com/main_content")
                .build();
    }
}
