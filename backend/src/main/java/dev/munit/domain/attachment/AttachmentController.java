package dev.munit.domain.attachment;

import dev.munit.common.error.BusinessException;
import dev.munit.common.error.ErrorCode;
import dev.munit.domain.attachment.dto.AttachmentResponse;
import dev.munit.domain.attachment.dto.ConfirmAttachmentRequest;
import dev.munit.domain.attachment.dto.PresignAttachmentRequest;
import dev.munit.domain.attachment.dto.PresignAttachmentResponse;
import dev.munit.security.AuthPrincipal;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.InputStreamResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/attachments")
@RequiredArgsConstructor
public class AttachmentController {

    /** 파일 확장자 → mime. {@link LocalFileAttachmentStorage} 가 만드는 storageKey 규칙과 짝이다 */
    private static final Map<String, String> MIME_BY_EXTENSION = Map.of(
            "jpg", "image/jpeg",
            "png", "image/png");

    private final AttachmentService attachmentService;
    private final AttachmentUrlSigner signer;
    private final LocalFileAttachmentStorage localStorage;

    @PostMapping("/presign")
    public PresignAttachmentResponse presign(
            @AuthenticationPrincipal AuthPrincipal principal,
            @Valid @RequestBody PresignAttachmentRequest request) {
        return attachmentService.presign(principal.userId(), request);
    }

    @PostMapping("/confirm")
    @ResponseStatus(HttpStatus.CREATED)
    public AttachmentResponse confirm(
            @AuthenticationPrincipal AuthPrincipal principal,
            @Valid @RequestBody ConfirmAttachmentRequest request) {
        return attachmentService.confirm(principal.userId(), request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@AuthenticationPrincipal AuthPrincipal principal, @PathVariable Long id) {
        attachmentService.delete(principal.userId(), id);
    }

    /**
     * 로컬 저장소 전용 엔드포인트 — S3 라면 클라이언트가 버킷에 직접 PUT 해 이 경로 자체가
     * 없다. 인증은 JWT 가 아니라 {@code token} 서명으로 한다(presign 이 이미 소유권을 확인했다).
     */
    @PutMapping("/local-upload")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void uploadLocal(@RequestParam String token, HttpServletRequest request) {
        String storageKey = signer.verify(token)
                .orElseThrow(() -> new BusinessException(ErrorCode.ATTACHMENT_UPLOAD_LINK_INVALID));
        // byte[] 로 받으면 크기 제한 전에 스프링이 요청 본문 전체를 먼저 메모리에 올린다 —
        // 요청 스트림을 그대로 넘겨 write() 가 쓰면서 바로 자르게 한다(코드 리뷰 Warning #3)
        try (InputStream body = request.getInputStream()) {
            localStorage.write(storageKey, body);
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    /** 로컬 저장소 전용 조회 — 위와 같은 이유로 token 서명이 곧 인증이다 */
    @GetMapping("/local-file")
    public ResponseEntity<InputStreamResource> viewLocal(@RequestParam String token) {
        String storageKey = signer.verify(token)
                .orElseThrow(() -> new BusinessException(ErrorCode.ATTACHMENT_UPLOAD_LINK_INVALID));
        if (!localStorage.exists(storageKey)) {
            throw new BusinessException(ErrorCode.ATTACHMENT_NOT_FOUND);
        }
        InputStream in = localStorage.open(storageKey);
        MediaType mime = MediaType.parseMediaType(mimeOf(storageKey));
        return ResponseEntity.ok()
                .contentType(mime)
                .header(HttpHeaders.CACHE_CONTROL, "private, max-age=600")
                .body(new InputStreamResource(in));
    }

    private String mimeOf(String storageKey) {
        int dot = storageKey.lastIndexOf('.');
        String ext = dot < 0 ? "" : storageKey.substring(dot + 1);
        return MIME_BY_EXTENSION.getOrDefault(ext, MediaType.APPLICATION_OCTET_STREAM_VALUE);
    }
}
