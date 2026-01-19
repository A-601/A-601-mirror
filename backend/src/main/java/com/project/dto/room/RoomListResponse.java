package com.project.dto.room;

import lombok.Builder;
import lombok.Getter;
import java.util.List;

@Getter
@Builder
public class RoomListResponse {
    private List<RoomDto> content;
    private int totalPage;
    private int totalElements;
}
