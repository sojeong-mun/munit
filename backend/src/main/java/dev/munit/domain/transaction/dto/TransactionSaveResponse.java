package dev.munit.domain.transaction.dto;

import com.fasterxml.jackson.annotation.JsonUnwrapped;
import dev.munit.domain.budget.dto.BudgetAlert;
import java.util.List;

/**
 * 저장(생성·수정) 응답만 예산 경고를 싣는다. 거래 필드는 평평하게 펼쳐 기존 응답과 같은 모양을 유지한다 —
 * 목록·단건 조회는 그대로 {@link TransactionResponse} 다.
 */
public record TransactionSaveResponse(
        @JsonUnwrapped TransactionResponse transaction,
        List<BudgetAlert> budgetAlerts
) {}
