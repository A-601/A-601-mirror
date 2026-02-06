package com.project.dto.mypage;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class GetMyInfoResponse {
    private Integer profile_image_id;
    private String nickname;
    private Integer total_games;
    private Integer wins_human;
    private Integer wins_alien;
}
