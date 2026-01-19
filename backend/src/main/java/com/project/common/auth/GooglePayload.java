package com.project.common.auth;

import lombok.AllArgsConstructor;
import lombok.Getter;

@Getter
@AllArgsConstructor
public class GooglePayload {
    private String sub;
    private String email;
    private String name;
}
