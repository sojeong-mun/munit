package dev.munit.domain.category.dto;

import dev.munit.common.TransactionType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record CategoryCreateRequest(
        @NotNull TransactionType type,
        @NotBlank @Size(max = 30) String name,
        @Size(max = 50) String icon,
        @Pattern(regexp = "^#[0-9A-Fa-f]{6}$", message = "색상 형식이 올바르지 않아요") String color
) {}
