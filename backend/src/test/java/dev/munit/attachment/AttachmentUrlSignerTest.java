package dev.munit.attachment;

import static org.assertj.core.api.Assertions.assertThat;

import dev.munit.config.MunitProperties;
import dev.munit.domain.attachment.AttachmentUrlSigner;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

class AttachmentUrlSignerTest {

    private final AttachmentUrlSigner signer = new AttachmentUrlSigner(new MunitProperties(
            ZoneId.of("Asia/Seoul"),
            null,
            new MunitProperties.Auth(null, null, "test-only-secret-key-for-junit-0123456789abcdef"),
            null,
            null));

    @Test
    @DisplayName("서명한 토큰에서 storageKey 를 되돌린다")
    void resolvesStorageKeyFromSignedToken() {
        String token = signer.sign("attachments/1/2/uuid.jpg", Instant.now().plusSeconds(60));

        assertThat(signer.verify(token)).contains("attachments/1/2/uuid.jpg");
    }

    @Test
    @DisplayName("만료된 토큰은 거절한다")
    void rejectsExpiredToken() {
        String token = signer.sign("attachments/1/2/uuid.jpg", Instant.now().minus(Duration.ofSeconds(1)));

        assertThat(signer.verify(token)).isEmpty();
    }

    @Test
    @DisplayName("위조한 토큰은 거절한다")
    void rejectsTamperedToken() {
        String token = signer.sign("attachments/1/2/uuid.jpg", Instant.now().plusSeconds(60));
        String tampered = token.substring(0, token.length() - 1) + (token.endsWith("a") ? "b" : "a");

        assertThat(signer.verify(tampered)).isEmpty();
    }

    @Test
    @DisplayName("형식이 다른 토큰은 거절한다")
    void rejectsMalformedToken() {
        assertThat(signer.verify("not-a-token")).isEmpty();
        assertThat(signer.verify("")).isEmpty();
    }

    @Test
    @DisplayName("서로 다른 storageKey 로 만든 서명은 섞이지 않는다 — 인증 토큰과 같은 비밀키를 써도 용도 접두어가 갈라 둔다")
    void differentKeysProduceDifferentSignatures() {
        Instant expiresAt = Instant.now().plusSeconds(60);
        String tokenA = signer.sign("a.jpg", expiresAt);
        String tokenB = signer.sign("b.jpg", expiresAt);

        assertThat(tokenA).isNotEqualTo(tokenB);
        assertThat(signer.verify(tokenA)).contains("a.jpg");
        assertThat(signer.verify(tokenB)).contains("b.jpg");
    }
}
