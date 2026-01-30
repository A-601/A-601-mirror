package com.project.dto.game;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.project.domain.type.DeathReason;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PlayerDeathData {
    private String userId;
    private DeathReason reason;

    @JsonProperty("Scenario")
    private String scenario;
}