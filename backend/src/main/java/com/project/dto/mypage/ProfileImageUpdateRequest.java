package com.project.dto.mypage;

import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor
public class ProfileImageUpdateRequest {

    @NotNull(message = "프로필 이미지 ID는 필수 입력 값입니다.")
    private Integer profile_image_id;
}
