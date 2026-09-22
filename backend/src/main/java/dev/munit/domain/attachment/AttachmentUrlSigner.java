package dev.munit.domain.attachment;

import dev.munit.config.MunitProperties;
import java.nio.charset.StandardCharsets;
import java.security.InvalidKeyException;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Optional;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.stereotype.Component;

/**
 * 로컬 파일시스템 업로드·조회 URL에 실리는 서명 토큰.
 *
 * <p>실제 S3 라면 presigned URL 자체가 서명을 담아, 우리 서버를 거치지 않고 클라이언트가 S3에
 * 직접 PUT·GET한다. 로컬 저장소는 그 흉내를 우리 서버의 엔드포인트로 낸다 — 토큰이 곧
 * "이 storageKey 에 한해, 이 시각까지" 라는 권한이다. 인증 토큰(JWT)과 같은 비밀키를 쓰되
 * 접두어로 용도를 갈라 두 서명 체계가 서로의 토큰으로 오인되지 않게 한다.
 */
@Component
public class AttachmentUrlSigner {

    private static final String PURPOSE_PREFIX = "attachment-url:";
    private static final Base64.Encoder ENCODER = Base64.getUrlEncoder().withoutPadding();
    private static final Base64.Decoder DECODER = Base64.getUrlDecoder();

    private final byte[] secret;

    public AttachmentUrlSigner(MunitProperties properties) {
        this.secret = properties.auth().jwtSecret().getBytes(StandardCharsets.UTF_8);
    }

    /** storageKey 에 한해 expiresAt 까지 유효한 토큰을 만든다. */
    public String sign(String storageKey, Instant expiresAt) {
        String key = ENCODER.encodeToString(storageKey.getBytes(StandardCharsets.UTF_8));
        String exp = Long.toString(expiresAt.toEpochMilli());
        String mac = hmac(key + "." + exp);
        return key + "." + exp + "." + mac;
    }

    /** 서명·만료를 확인하고 storageKey 를 돌려준다. 무효하면 빈 값이다. */
    public Optional<String> verify(String token) {
        String[] parts = token.split("\\.", 3);
        if (parts.length != 3) {
            return Optional.empty();
        }
        String key = parts[0];
        String exp = parts[1];
        String mac = parts[2];

        if (!hmac(key + "." + exp).equals(mac)) {
            return Optional.empty();
        }
        long expiresAtMillis;
        try {
            expiresAtMillis = Long.parseLong(exp);
        } catch (NumberFormatException e) {
            return Optional.empty();
        }
        if (Instant.ofEpochMilli(expiresAtMillis).isBefore(Instant.now())) {
            return Optional.empty();
        }
        return Optional.of(new String(DECODER.decode(key), StandardCharsets.UTF_8));
    }

    private String hmac(String message) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret, "HmacSHA256"));
            byte[] out = mac.doFinal((PURPOSE_PREFIX + message).getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(out);
        } catch (NoSuchAlgorithmException | InvalidKeyException e) {
            throw new IllegalStateException("HMAC 서명 실패", e);
        }
    }
}
