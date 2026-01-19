package com.project.dto.user;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.annotation.JsonPropertyOrder;
import lombok.AllArgsConstructor;

@AllArgsConstructor
@JsonPropertyOrder({ "isAvailable" })
public class IdCheckResponse {

    private boolean isAvailable;

    @JsonProperty("isAvailable")
    public boolean isAvailable() {
        return isAvailable;
    }
}
