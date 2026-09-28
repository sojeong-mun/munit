package dev.munit.attachment;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import dev.munit.config.MunitProperties;
import dev.munit.domain.attachment.AttachmentUrlSigner;
import dev.munit.domain.attachment.LocalFileAttachmentStorage;
import java.io.ByteArrayInputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Path;
import java.time.Duration;
import java.time.ZoneId;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

class LocalFileAttachmentStorageTest {

    private LocalFileAttachmentStorage storage;

    @TempDir
    Path tempDir;

    @BeforeEach
    void setUp() {
        MunitProperties properties = new MunitProperties(
                ZoneId.of("Asia/Seoul"),
                new MunitProperties.Limits(0, 0, 0, 10 * 1024 * 1024, 0),
                new MunitProperties.Auth(null, null, "test-only-secret-key-for-junit-0123456789abcdef"),
                new MunitProperties.Storage(null, Duration.ofMinutes(5), null, tempDir.toString(), Duration.ofMinutes(15)),
                null);
        storage = new LocalFileAttachmentStorage(properties, new AttachmentUrlSigner(properties));
    }

    @Test
    @DisplayName("쓴 파일을 그대로 읽고, 크기를 실제 바이트 수로 잰다")
    void writesAndReadsBack() throws Exception {
        byte[] bytes = "hello".getBytes(StandardCharsets.UTF_8);
        storage.write("a/b/c.jpg", new ByteArrayInputStream(bytes));

        assertThat(storage.exists("a/b/c.jpg")).isTrue();
        assertThat(storage.sizeOf("a/b/c.jpg")).isEqualTo(5);
        try (InputStream in = storage.open("a/b/c.jpg")) {
            assertThat(in.readAllBytes()).isEqualTo(bytes);
        }
    }

    @Test
    @DisplayName("존재하지 않는 키는 exists 가 false 다")
    void reportsMissingFile() {
        assertThat(storage.exists("no/such/key.jpg")).isFalse();
    }

    @Test
    @DisplayName("지우면 다시 존재하지 않는다")
    void deletesFile() {
        storage.write("x.jpg", new ByteArrayInputStream(new byte[]{1, 2, 3}));
        storage.delete("x.jpg");

        assertThat(storage.exists("x.jpg")).isFalse();
    }

    @Test
    @DisplayName("지우지 않은 키를 지워도 예외 없이 넘어간다")
    void deletingMissingFileIsNoop() {
        storage.delete("never-existed.jpg");
    }

    @Test
    @DisplayName("업로드·조회 URL은 서명 토큰이 실린 우리 서버 경로다")
    void presignedUrlsPointAtOurOwnServer() {
        var upload = storage.presignUpload("a/b/c.jpg", "image/jpeg");
        assertThat(upload.url()).startsWith("/api/attachments/local-upload?token=");

        String viewUrl = storage.presignView("a/b/c.jpg");
        assertThat(viewUrl).startsWith("/api/attachments/local-file?token=");
    }

    // 루트 바깥을 가리키는 경로는 정상적으로 만들어질 storageKey 형태가 아니지만, 방어적으로 한 번 더 막는다
    @Test
    @DisplayName("루트를 벗어나는 경로는 거절한다")
    void rejectsPathEscapingRoot() {
        assertThatThrownBy(() -> storage.exists("../../etc/passwd"))
                .isInstanceOf(IllegalArgumentException.class);
    }
}
