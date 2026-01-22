package com.project.dto.room;

import lombok.Builder;
import lombok.Getter;
import java.util.List;

@Getter
@Builder
public class PlayerListDto {
    private String type;
    private List<String> players;
}
