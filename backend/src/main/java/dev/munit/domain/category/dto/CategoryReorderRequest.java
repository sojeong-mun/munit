package dev.munit.domain.category.dto;

import dev.munit.common.TransactionType;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import java.util.List;

/**
 * categoryIds는 해당 유형의 활성 카테고리 전체를 정렬된 순서로 보낸다.
 * 일부만 보내면 누락된 항목의 순서가 불확정이 되므로 서버가 전체 일치를 검증한다.
 */
public record CategoryReorderRequest(
        @NotNull TransactionType type,
        @NotEmpty List<Long> categoryIds
) {}
