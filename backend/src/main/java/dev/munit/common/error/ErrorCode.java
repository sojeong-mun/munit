package dev.munit.common.error;

import org.springframework.http.HttpStatus;

public enum ErrorCode {

    INVALID_REQUEST(HttpStatus.BAD_REQUEST, "요청 값을 확인해주세요"),

    EMAIL_ALREADY_EXISTS(HttpStatus.CONFLICT, "이미 가입된 이메일이에요"),
    INVALID_CREDENTIALS(HttpStatus.UNAUTHORIZED, "이메일 또는 비밀번호가 올바르지 않아요"),
    INVALID_REFRESH_TOKEN(HttpStatus.UNAUTHORIZED, "다시 로그인해주세요"),
    UNAUTHENTICATED(HttpStatus.UNAUTHORIZED, "로그인이 필요해요"),
    USER_NOT_FOUND(HttpStatus.NOT_FOUND, "사용자를 찾을 수 없어요"),
    INVALID_MASCOT_NAME(HttpStatus.BAD_REQUEST, "사용할 수 없는 이름이에요"),

    CATEGORY_NOT_FOUND(HttpStatus.NOT_FOUND, "카테고리를 찾을 수 없어요"),
    CATEGORY_NAME_DUPLICATED(HttpStatus.CONFLICT, "이미 있는 카테고리예요"),
    CATEGORY_LIMIT_EXCEEDED(HttpStatus.BAD_REQUEST, "카테고리를 더 만들 수 없어요"),
    CATEGORY_LAST_ONE(HttpStatus.BAD_REQUEST, "카테고리는 유형별로 최소 1개가 필요해요"),
    CATEGORY_REORDER_MISMATCH(HttpStatus.BAD_REQUEST, "순서 정보가 최신이 아니에요. 새로고침 후 다시 시도해주세요"),

    PAYMENT_METHOD_NOT_FOUND(HttpStatus.NOT_FOUND, "결제수단을 찾을 수 없어요"),
    PAYMENT_METHOD_NAME_DUPLICATED(HttpStatus.CONFLICT, "이미 있는 결제수단이에요"),
    PAYMENT_METHOD_LIMIT_EXCEEDED(HttpStatus.BAD_REQUEST, "결제수단을 더 만들 수 없어요"),

    BUDGET_NOT_FOUND(HttpStatus.NOT_FOUND, "예산을 찾을 수 없어요"),
    BUDGET_DUPLICATE(HttpStatus.CONFLICT, "같은 대상·기간 단위의 예산이 이미 있어요"),
    BUDGET_LIMIT_EXCEEDED(HttpStatus.BAD_REQUEST, "예산을 더 만들 수 없어요"),
    BUDGET_TARGET_INVALID(HttpStatus.BAD_REQUEST, "예산 대상을 확인해 주세요"),

    TRANSACTION_NOT_FOUND(HttpStatus.NOT_FOUND, "기록을 찾을 수 없어요"),
    TRANSACTION_CATEGORY_TYPE_MISMATCH(HttpStatus.BAD_REQUEST, "카테고리 유형이 거래 유형과 달라요"),
    INVALID_CURSOR(HttpStatus.BAD_REQUEST, "목록 위치 정보가 올바르지 않아요. 새로고침 후 다시 시도해주세요"),

    RECURRING_RULE_NOT_FOUND(HttpStatus.NOT_FOUND, "고정 거래 규칙을 찾을 수 없어요"),
    RECURRING_RULE_INVALID_REPEAT_DAY(HttpStatus.BAD_REQUEST, "반복 주기와 반복일이 맞지 않아요"),
    RECURRING_RULE_INVALID_PERIOD(HttpStatus.BAD_REQUEST, "종료일은 시작일보다 앞설 수 없어요"),

    STATS_RANGE_TOO_LONG(HttpStatus.BAD_REQUEST, "조회 기간이 너무 길어요"),

    ATTACHMENT_NOT_FOUND(HttpStatus.NOT_FOUND, "사진을 찾을 수 없어요"),
    ATTACHMENT_LIMIT_EXCEEDED(HttpStatus.BAD_REQUEST, "사진은 최대 3장까지 붙일 수 있어요"),
    ATTACHMENT_INVALID_MIME(HttpStatus.BAD_REQUEST, "jpg·png 사진만 올릴 수 있어요"),
    ATTACHMENT_TOO_LARGE(HttpStatus.BAD_REQUEST, "사진은 10MB를 넘을 수 없어요"),
    ATTACHMENT_UPLOAD_LINK_INVALID(HttpStatus.BAD_REQUEST, "업로드 주소가 올바르지 않거나 시간이 지났어요. 다시 시도해주세요"),
    ATTACHMENT_UPLOAD_NOT_FOUND(HttpStatus.BAD_REQUEST, "사진이 아직 올라오지 않았어요. 다시 시도해주세요"),

    INTERNAL_ERROR(HttpStatus.INTERNAL_SERVER_ERROR, "잠시 후 다시 시도해주세요");

    private final HttpStatus status;
    private final String defaultMessage;

    ErrorCode(HttpStatus status, String defaultMessage) {
        this.status = status;
        this.defaultMessage = defaultMessage;
    }

    public HttpStatus status() {
        return status;
    }

    public String defaultMessage() {
        return defaultMessage;
    }
}
