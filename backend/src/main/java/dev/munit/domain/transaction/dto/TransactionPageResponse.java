package dev.munit.domain.transaction.dto;

import java.util.List;

/**
 * 커서 페이지. nextCursor 가 null 이면 마지막 장이다.
 * 오프셋을 쓰지 않는 이유는 조회 중 새 기록이 들어와도 항목이 밀리거나 중복되지 않게 하기 위함이다.
 */
public record TransactionPageResponse(
        List<TransactionResponse> items,
        String nextCursor
) {}
