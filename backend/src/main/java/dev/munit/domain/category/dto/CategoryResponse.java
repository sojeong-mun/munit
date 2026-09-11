package dev.munit.domain.category.dto;

import dev.munit.common.TransactionType;
import dev.munit.domain.category.Category;

/**
 * deleted는 삭제된 카테고리를 참조하는 과거 내역·통계 응답에서 쓴다.
 * 목록 조회 응답에서는 항상 false다.
 */
public record CategoryResponse(
        Long id,
        TransactionType type,
        String name,
        String icon,
        String color,
        int sortOrder,
        boolean isDefault,
        boolean deleted
) {

    public static CategoryResponse from(Category category) {
        return new CategoryResponse(
                category.getId(),
                category.getType(),
                category.getName(),
                category.getIcon(),
                category.getColor(),
                category.getSortOrder(),
                category.isDefaultCategory(),
                category.isDeleted());
    }
}
