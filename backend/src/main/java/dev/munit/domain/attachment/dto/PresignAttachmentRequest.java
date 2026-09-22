package dev.munit.domain.attachment.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record PresignAttachmentRequest(
        @NotNull Long transactionId,
        @NotBlank String mime
) {}
