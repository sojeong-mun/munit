package dev.munit.domain.attachment;

import dev.munit.common.error.BusinessException;
import dev.munit.common.error.ErrorCode;
import dev.munit.config.MunitProperties;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.io.UncheckedIOException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.nio.file.FileVisitResult;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.SimpleFileVisitor;
import java.nio.file.StandardOpenOption;
import java.nio.file.attribute.BasicFileAttributes;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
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

    /**
     * {@link AttachmentController#uploadLocal} 가 받은 바이트를 쓴다. 로컬 저장소 전용이라 인터페이스에는 없다.
     * confirm() 의 사후 크기 검증만으로는 그 전에 이미 디스크에 무제한으로 쓴 뒤라 늦다 — 쓰는
     * 동안 바로 잘라서 한도를 넘으면 그 자리에서 지운다(할 일 코드 리뷰 Warning #3, 2026-09-22).
     */
    public void write(String storageKey, InputStream body) {
        Path target = resolve(storageKey);
        long maxBytes = properties.limits().attachmentMaxBytes();
        try {
            Files.createDirectories(target.getParent());
            boolean tooLarge = false;
            try (OutputStream out = Files.newOutputStream(
                    target, StandardOpenOption.CREATE, StandardOpenOption.TRUNCATE_EXISTING, StandardOpenOption.WRITE)) {
                byte[] buffer = new byte[8192];
                long written = 0;
                int read;
                while ((read = body.read(buffer)) != -1) {
                    written += read;
                    if (written > maxBytes) {
                        tooLarge = true;
                        break;
                    }
                    out.write(buffer, 0, read);
                }
            }
            // 핸들을 닫은 뒤 지운다 — 열린 채로 지우면 윈도우에서 파일 잠금 때문에 실패한다
            if (tooLarge) {
                Files.deleteIfExists(target);
                throw new BusinessException(ErrorCode.ATTACHMENT_TOO_LARGE);
            }
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    /**
     * confirm 없이 버려진 업로드를 찾는다. cutoff 보다 오래된 파일의 storageKey(루트 기준 상대경로)를
     * 모두 돌려준다 — 실제로 고아인지(attachments 테이블에 행이 없는지)는 호출부가 가린다
     * (코드 리뷰 Warning #3, 2026-09-22 — {@link AttachmentCleanupScheduler} 가 매일 돌린다).
     */
    public List<String> listStorageKeysOlderThan(Instant cutoff) {
        List<String> keys = new ArrayList<>();
        if (!Files.isDirectory(root)) {
            return keys;
        }
        try {
            Files.walkFileTree(root, new SimpleFileVisitor<>() {
                @Override
                public FileVisitResult visitFile(Path file, BasicFileAttributes attrs) {
                    if (attrs.lastModifiedTime().toInstant().isBefore(cutoff)) {
                        keys.add(root.relativize(file).toString().replace('\\', '/'));
                    }
                    return FileVisitResult.CONTINUE;
                }
            });
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
        return keys;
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
