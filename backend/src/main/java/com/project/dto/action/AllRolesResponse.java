package com.project.dto.action;

import com.project.domain.type.MessageType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.util.List;

@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AllRolesResponse {
    private MessageType type; // MessageType.ALL_ROLES
    private List<UserRole> userRole;

    @Getter
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class UserRole {
        private String userId;
        private String role;
    }
}
