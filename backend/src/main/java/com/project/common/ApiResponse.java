package com.project.common;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonPropertyOrder;
import lombok.AllArgsConstructor;
import lombok.Getter;

@Getter
@AllArgsConstructor
@JsonPropertyOrder({ "isSuccess", "code", "message", "result" })
public class ApiResponse<T> {

    private final Boolean isSuccess;
    private final int code;
    private final String message;

    @JsonInclude(JsonInclude.Include.NON_NULL)
    private final T result;

    // 성공 (결과 있음)
    public static <T> ApiResponse<T> onSuccess(T result) {
        return new ApiResponse<>(true, 1000, "요청에 성공하였습니다.", result);
    }

    // 성공 (결과 있음, 커스텀 메시지)
    public static <T> ApiResponse<T> onSuccess(T result, String message) {
        return new ApiResponse<>(true, 1000, message, result);
    }

    // 성공 (결과 없음)
    public static ApiResponse<Void> onSuccess() {
        return new ApiResponse<>(true, 1000, "요청에 성공하였습니다.", null);
    }

    // 실패 (커스텀 메시지) - 추후 예외 처리 시 사용
    // 실패 (커스텀 메시지) - 추후 예외 처리 시 사용
    public static <T> ApiResponse<T> onFailure(int code, String message) {
        return new ApiResponse<>(false, code, message, null);
    }
}
