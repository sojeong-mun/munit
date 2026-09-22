package dev.munit.domain.attachment.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record ConfirmAttachmentRequest(
        @NotNull Long transactionId,
        @NotBlank String storageKey,
        @NotBlank String mime
) {}
