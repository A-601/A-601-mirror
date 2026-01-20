package com.project.common;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import com.project.common.exception.GoogleApiErrorException;
import com.project.common.exception.InvalidTokenException;
import com.project.common.exception.DuplicateException;
import com.project.common.exception.TooManyRequestException;

import lombok.extern.slf4j.Slf4j;

@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler {

    // 1. Validation Exception (400)
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiResponse<Void>> handleValidationException(MethodArgumentNotValidException e) {
        String message = "";
        if (e.getBindingResult().getFieldError() != null) {
            message = e.getBindingResult().getFieldError().getDefaultMessage();
        } else {
            message = "잘못된 요청입니다.";
        }
        log.warn("[Validation Error] Message: {}", message);
        return ResponseEntity
                .status(HttpStatus.BAD_REQUEST)
                .body(ApiResponse.onFailure(400, message));
    }

    // 2. IllegalStateException (409) - e.g. Email verification failed
    @ExceptionHandler(IllegalStateException.class)
    public ResponseEntity<ApiResponse<Void>> handleIllegalStateException(IllegalStateException e) {
        log.warn("[IllegalState] Message: {}", e.getMessage());
        return ResponseEntity
                .status(HttpStatus.CONFLICT)
                .body(ApiResponse.onFailure(409, e.getMessage()));
    }

    // 3. DuplicateException (409)
    @ExceptionHandler(DuplicateException.class)
    public ResponseEntity<ApiResponse<Void>> handleDuplicateException(DuplicateException e) {
        log.warn("[Duplicate] Message: {}", e.getMessage());
        return ResponseEntity
                .status(HttpStatus.CONFLICT)
                .body(ApiResponse.onFailure(409, e.getMessage()));
    }

    // 4. IllegalArgumentException (400)
    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<ApiResponse<Void>> handleIllegalArgumentException(IllegalArgumentException e) {
        log.warn("[IllegalArgument] Message: {}", e.getMessage());
        return ResponseEntity
                .status(HttpStatus.BAD_REQUEST)
                .body(ApiResponse.onFailure(400, e.getMessage()));
    }

    // 4. InvalidTokenException (401)
    @ExceptionHandler(InvalidTokenException.class)
    public ResponseEntity<ApiResponse<Void>> handleInvalidTokenException(InvalidTokenException e) {
        log.warn("[InvalidToken] Message: {}", e.getMessage());
        return ResponseEntity
                .status(HttpStatus.UNAUTHORIZED)
                .body(ApiResponse.onFailure(401, e.getMessage()));
    }

    // 5. GoogleApiErrorException (502)
    @ExceptionHandler(GoogleApiErrorException.class)
    public ResponseEntity<ApiResponse<Void>> handleGoogleApiErrorException(GoogleApiErrorException e) {
        log.error("[Google API Error] Message: {}", e.getMessage(), e);
        return ResponseEntity
                .status(HttpStatus.BAD_GATEWAY)
                .body(ApiResponse.onFailure(502, e.getMessage()));
    }

    // 6. TooManyRequestException (429)
    @ExceptionHandler(TooManyRequestException.class)
    public ResponseEntity<ApiResponse<Void>> handleTooManyRequestException(TooManyRequestException e) {
        log.warn("[Too Many Requests] Message: {}", e.getMessage());
        return ResponseEntity
                .status(HttpStatus.TOO_MANY_REQUESTS)
                .body(ApiResponse.onFailure(429, e.getMessage()));
    }

    // 4. General Exception (500)
    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiResponse<Void>> handleException(Exception e) {
        log.error("[Internal Server Error] ", e); // Log stack trace
        return ResponseEntity
                .status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(ApiResponse.onFailure(500, "서버 내부 오류가 발생했습니다."));
    }
}
