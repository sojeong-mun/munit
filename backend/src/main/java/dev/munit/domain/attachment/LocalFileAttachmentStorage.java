package dev.munit.domain.attachment;

import dev.munit.config.MunitProperties;
import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.time.Instant;
import org.springframework.stereotype.Component;

/**
 * Phase 1 기본 저장소. 디스크에 직접 쓰고 읽는다 — Docker·AWS 계정 없이 로컬에서 업로드·조회·삭제를
 * 실제로 검증할 수 있어야 한다는 제약에서 나온 선택이다(할 일 #3, 2026-09-22 결정).
 *
 * <p>업로드·조회 URL은 우리 서버 자신을 가리킨다({@link AttachmentController}). S3 라면 이 URL이
 * 버킷을 직접 가리켜 서버를 거치지 않는다 — 그 차이는 이 클래스 안에만 있고 서비스·컨트롤러는
 * {@link AttachmentStorage} 인터페이스만 본다.
 */
@Component
public class LocalFileAttachmentStorage implements AttachmentStorage {

    private final Path root;
    private final MunitProperties properties;
    private final AttachmentUrlSigner signer;

    public LocalFileAttachmentStorage(MunitProperties properties, AttachmentUrlSigner signer) {
        this.properties = properties;
        this.signer = signer;
        this.root = Path.of(properties.storage().localRoot()).toAbsolutePath().normalize();
    }

    @Override
    public PresignedUpload presignUpload(String storageKey, String mime) {
        Instant expiresAt = Instant.now().plus(properties.storage().presignTtl());
        String token = signer.sign(storageKey, expiresAt);
        String url = "/api/attachments/local-upload?token=" + encode(token);
        return new PresignedUpload(url, expiresAt);
    }

    @Override
    public String presignView(String storageKey) {
        Instant expiresAt = Instant.now().plus(properties.storage().viewTtl());
        String token = signer.sign(storageKey, expiresAt);
        return "/api/attachments/local-file?token=" + encode(token);
    }

    @Override
    public boolean exists(String storageKey) {
        return Files.isRegularFile(resolve(storageKey));
    }

    @Override
    public long sizeOf(String storageKey) {
        try {
            return Files.size(resolve(storageKey));
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    @Override
    public InputStream open(String storageKey) {
        try {
            return Files.newInputStream(resolve(storageKey));
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    @Override
    public void delete(String storageKey) {
        try {
            Files.deleteIfExists(resolve(storageKey));
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    /** {@link AttachmentController#uploadLocal} 가 받은 바이트를 쓴다. 로컬 저장소 전용이라 인터페이스에는 없다 */
    public void write(String storageKey, InputStream body) {
        Path target = resolve(storageKey);
        try {
            Files.createDirectories(target.getParent());
            Files.copy(body, target, StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    /**
     * storageKey 는 서버가 UUID 로만 만들어 "..", 절대경로가 섞일 일이 없지만,
     * 루트를 벗어나는 경로는 방어적으로 한 번 더 막는다.
     */
    private Path resolve(String storageKey) {
        Path target = root.resolve(storageKey).normalize();
        if (!target.startsWith(root)) {
            throw new IllegalArgumentException("잘못된 저장 경로: " + storageKey);
        }
        return target;
    }

    private String encode(String value) {
        return URLEncoder.encode(value, StandardCharsets.UTF_8);
    }
}
