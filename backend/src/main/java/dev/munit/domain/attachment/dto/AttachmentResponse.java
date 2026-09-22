package dev.munit.domain.attachment.dto;

import dev.munit.domain.attachment.Attachment;

/** viewUrl 은 응답마다 새로 서명한다 — 저장된 값이 아니다(만료 시간이 짧다) */
public record AttachmentResponse(
        Long id,
        String viewUrl,
        String mime,
        Integer width,
        Integer height,
        int sortOrder
) {

    public static AttachmentResponse of(Attachment attachment, String viewUrl) {
        return new AttachmentResponse(
                attachment.getId(),
                viewUrl,
                attachment.getMime(),
                attachment.getWidth(),
                attachment.getHeight(),
                attachment.getSortOrder());
    }
}
