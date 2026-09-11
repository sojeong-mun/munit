package dev.munit.common.error;

import java.util.List;

public record ErrorResponse(String code, String message, List<FieldError> errors) {

    public record FieldError(String field, String message) {}

    public static ErrorResponse of(ErrorCode code, String message) {
        return new ErrorResponse(code.name(), message, null);
    }

    public static ErrorResponse of(ErrorCode code, String message, List<FieldError> errors) {
        return new ErrorResponse(code.name(), message, errors);
    }
}
