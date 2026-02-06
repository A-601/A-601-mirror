package com.project.common.exception;

public class GoogleApiErrorException extends RuntimeException {
    public GoogleApiErrorException(String message) {
        super(message);
    }

    public GoogleApiErrorException(String message, Throwable cause) {
        super(message, cause);
    }
}
