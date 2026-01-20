package com.project.service;

import com.project.dto.game.GameRuleResponse;
import com.project.dto.game.GameStorageResponse;
import org.springframework.stereotype.Service;

import java.util.Arrays;
import java.util.List;

@Service
public class GameService {
    
        /**
         * 게임 규칙 및 설명 목록을 반환합니다.
         *
         * <p>반환되는 {@link GameRuleResponse}는 UI에 표시할 수 있는
         * {@code RuleContent} 객체들의 리스트를 포함합니다.
         *
         * @return 게임 규칙 및 설명을 포함한 {@link GameRuleResponse}
         */
        public GameRuleResponse getRules() {
        List<GameRuleResponse.RuleContent> rules = Arrays.asList(
                new GameRuleResponse.RuleContent("게임 소개", "이 게임은 외계인을 찾아서 죽이는 게임"),
                new GameRuleResponse.RuleContent("게임 규칙", "규칙은 AI 판사를 통해 처형을 함"),
                new GameRuleResponse.RuleContent("직업 설명", "직업은 연구자")
        );
        return GameRuleResponse.builder()
                .rules(rules)
                .build();
    }
        /**
         * 게임에서 사용하는 정적 리소스의 URL 목록을 반환합니다.
         *
         * <p>{@link GameStorageResponse}에는 메인 콘텐츠 URL과 추가 자원들의 CDN URL 리스트가 포함됩니다.
         * 클라이언트는 이 정보를 이용해 리소스 프리페치(prefetch) 또는 렌더링을 수행할 수 있습니다.
         *
         * @return 정적 리소스 URL 정보를 담은 {@link GameStorageResponse}
         */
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
