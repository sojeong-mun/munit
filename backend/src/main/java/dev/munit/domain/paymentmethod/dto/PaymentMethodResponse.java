package dev.munit.domain.paymentmethod.dto;

import dev.munit.common.PaymentMethodType;
import dev.munit.domain.paymentmethod.PaymentMethod;

public record PaymentMethodResponse(
        Long id,
        String name,
        PaymentMethodType type,
        int sortOrder,
        boolean isDefault,
        boolean deleted
) {

    public static PaymentMethodResponse from(PaymentMethod paymentMethod) {
        return new PaymentMethodResponse(
                paymentMethod.getId(),
                paymentMethod.getName(),
                paymentMethod.getType(),
                paymentMethod.getSortOrder(),
                paymentMethod.isDefaultMethod(),
                paymentMethod.isDeleted());
    }
}
