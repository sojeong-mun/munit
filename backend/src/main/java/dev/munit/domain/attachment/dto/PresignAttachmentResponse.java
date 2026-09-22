package dev.munit.domain.attachment.dto;

import java.time.Instant;

/**
 * 클라이언트는 uploadUrl 에 파일 바이트를 그대로 PUT 한 뒤, storageKey 를 그대로
 * {@code POST /api/attachments/confirm} 에 실어 보낸다.
 */
public record PresignAttachmentResponse(
        String storageKey,
        String uploadUrl,
        Instant expiresAt
) {}
