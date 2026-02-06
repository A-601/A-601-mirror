package com.project.domain.redis;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RoomDefense {
    private String userId;   // 변론한 유저 ID
    private String sttText;  // 변론 내용 (Speech To Text)
}
