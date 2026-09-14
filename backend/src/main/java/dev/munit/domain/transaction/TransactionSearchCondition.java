package dev.munit.domain.transaction;

import dev.munit.common.TransactionType;
import java.time.Instant;
import java.util.List;

/**
 * 목록 조회 조건. 기간은 반개구간 [from, to) 이다 —
 * 월 경계를 다음 달 1일 0시로 넘기면 말일의 23:59:59.999 를 놓치지 않는다.
 *
 * @param from            null 이면 하한 없음
 * @param to              null 이면 상한 없음
 * @param type            null 이면 지출·수입 모두
 * @param categoryIds     비어 있으면 전체 카테고리
 * @param paymentMethodIds 비어 있으면 전체 결제수단
 * @param cursor          null 이면 첫 장
 * @param size            가져올 최대 건수
 */
public record TransactionSearchCondition(
        Instant from,
        Instant to,
        TransactionType type,
        List<Long> categoryIds,
        List<Long> paymentMethodIds,
        TransactionCursor cursor,
        int size
) {}
