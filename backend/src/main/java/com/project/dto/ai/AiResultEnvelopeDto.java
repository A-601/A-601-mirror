package com.project.dto.ai;

import com.project.domain.type.MessageType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AiResultEnvelopeDto {
    private MessageType type;
    private String executionUser;
    private List<String> summary;
}
