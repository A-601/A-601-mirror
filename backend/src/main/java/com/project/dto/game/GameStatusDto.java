package com.project.dto.game;

import lombok.Builder;
import lombok.Getter;
import java.util.List;

@Getter
@Builder
public class GameStatusDto {
    private String type;
    private GameStatusData data;
    
    @Getter
    @Builder
    public static class GameStatusData {
        private String hostId;
        private String title;
        private int currentUsers;
        private int maxUsers;
        private String status;
        private List<UserInfo> userList;
    }
    
    @Getter
    @Builder
    public static class UserInfo {
        private String userId;
        private String nickName;
        private Boolean isReady;
        private String status;
    }
}