package dev.munit.domain.paymentmethod.dto;

import dev.munit.common.PaymentMethodType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record PaymentMethodUpdateRequest(
        @NotBlank @Size(max = 30) String name,
        @NotNull(message = "유형을 선택해주세요") PaymentMethodType type
) {}
