package dev.munit.attachment;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import dev.munit.support.IntegrationTestBase;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.net.URI;
import java.nio.file.Path;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import javax.imageio.ImageIO;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/**
 * 로컬 저장소를 거치는 첨부 전체 흐름 — presign → PUT 업로드 → confirm → 조회 → 삭제.
 * 실제 파일 IO 를 {@code @TempDir} 위에서 한다(Docker·S3 없이 검증한다는 2026-09-22 결정).
 */
@AutoConfigureMockMvc
class AttachmentApiTest extends IntegrationTestBase {

    private static final String PASSWORD = "munit-pass-1234";
    // 한도 검증을 가벼운 이미지로도 확인하려고 10MB 대신 500B 로 낮춘다
    private static final long MAX_BYTES = 500;

    @TempDir
    static Path storageRoot;

    @DynamicPropertySource
    static void storageProperties(DynamicPropertyRegistry registry) {
        registry.add("munit.storage.local-root", () -> storageRoot.toString());
        registry.add("munit.limits.attachment-max-bytes", () -> MAX_BYTES);
    }

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    private String token;
    private long transactionId;

    @BeforeEach
    void signUpAndCreateTransaction() throws Exception {
        token = signUp("tester@munit.dev");
        long userId = userIdOf("tester@munit.dev");
        long foodId = categoryId(userId, "EXPENSE", "식비");

        String response = mockMvc.perform(authed(post("/api/transactions"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(expense(foodId))))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        transactionId = objectMapper.readTree(response).get("id").asLong();
    }

    @Test
    @DisplayName("presign → 업로드 → confirm → 조회까지 한 번에 된다")
    void fullUploadFlow() throws Exception {
        byte[] png = pngOf(1, 1);

        JsonNode presign = presign("image/png").andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString().transform(this::tree);
        String storageKey = presign.get("storageKey").asText();
        String uploadUrl = presign.get("uploadUrl").asText();

        putRawBytes(uploadUrl, "image/png", png).andExpect(status().isNoContent());

        JsonNode attachment = confirm(storageKey, "image/png").andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString().transform(this::tree);
        assertThat(attachment.get("width").asInt()).isEqualTo(1);
        assertThat(attachment.get("height").asInt()).isEqualTo(1);
        assertThat(attachment.get("mime").asText()).isEqualTo("image/png");
        String viewUrl = attachment.get("viewUrl").asText();

        byte[] fetched = mockMvc.perform(get(viewUrl))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.IMAGE_PNG))
                .andReturn().getResponse().getContentAsByteArray();
        assertThat(fetched).isEqualTo(png);

        mockMvc.perform(authed(get("/api/transactions/" + transactionId)))
                .andExpect(jsonPath("$.attachments", org.hamcrest.Matchers.hasSize(1)))
                .andExpect(jsonPath("$.attachments[0].id").value(attachment.get("id").asInt()));
    }

    @Test
    @DisplayName("거래당 3장을 넘기면 presign 이 막는다")
    void limitsToThreePerTransaction() throws Exception {
        for (int i = 0; i < 3; i++) {
            uploadAndConfirm(pngOf(1, 1));
        }

        presign("image/png")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("ATTACHMENT_LIMIT_EXCEEDED"));
    }

    @Test
    @DisplayName("허용하지 않는 mime 은 presign 단계에서 거절한다")
    void rejectsDisallowedMime() throws Exception {
        presign("image/gif")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("ATTACHMENT_INVALID_MIME"));
    }

    @Test
    @DisplayName("업로드하지 않고 confirm 하면 거절한다")
    void rejectsConfirmWithoutUpload() throws Exception {
        JsonNode presign = presign("image/png").andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString().transform(this::tree);

        confirm(presign.get("storageKey").asText(), "image/png")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("ATTACHMENT_UPLOAD_NOT_FOUND"));
    }

    @Test
    @DisplayName("실제 바이트가 한도를 넘으면 confirm 이 거절하고 파일을 지운다")
    void rejectsOversizedUpload() throws Exception {
        // PNG 압축 탓에 큰 캔버스도 작게 나올 수 있어, 크기 검증은 실제 바이트 수로 직접 채운다.
        // confirm 은 이미지로 못 읽으면 width·height 만 비울 뿐 거절하지 않으니 굳이 진짜 이미지일 필요가 없다
        byte[] big = new byte[(int) MAX_BYTES + 50];
        assertThat(big.length).isGreaterThan((int) MAX_BYTES);

        JsonNode presign = presign("image/png").andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString().transform(this::tree);
        String storageKey = presign.get("storageKey").asText();
        putRawBytes(presign.get("uploadUrl").asText(), "image/png", big).andExpect(status().isNoContent());

        confirm(storageKey, "image/png")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("ATTACHMENT_TOO_LARGE"));

        // 거절 뒤에는 같은 storageKey 로 다시 confirm 해도 파일이 없다 — 지워졌다는 뜻
        confirm(storageKey, "image/png")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("ATTACHMENT_UPLOAD_NOT_FOUND"));
    }

    @Test
    @DisplayName("무효한 업로드 토큰은 거절한다")
    void rejectsInvalidUploadToken() throws Exception {
        putRawBytes("/api/attachments/local-upload?token=garbage", "image/png", pngOf(1, 1))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("ATTACHMENT_UPLOAD_LINK_INVALID"));
    }

    @Test
    @DisplayName("삭제하면 목록에서 빠지고 조회 URL도 더는 파일을 못 찾는다")
    void deleteRemovesFileAndRow() throws Exception {
        JsonNode attachment = uploadAndConfirm(pngOf(1, 1));
        long id = attachment.get("id").asLong();
        String viewUrl = attachment.get("viewUrl").asText();

        mockMvc.perform(authed(delete("/api/attachments/" + id)))
                .andExpect(status().isNoContent());

        mockMvc.perform(authed(get("/api/transactions/" + transactionId)))
                .andExpect(jsonPath("$.attachments", org.hamcrest.Matchers.hasSize(0)));
        mockMvc.perform(get(viewUrl))
                .andExpect(status().isNotFound());
    }

    @Test
    @DisplayName("거래를 지우면 첨부도 함께 지워진다")
    void deletingTransactionCascadesToAttachments() throws Exception {
        JsonNode attachment = uploadAndConfirm(pngOf(1, 1));
        String viewUrl = attachment.get("viewUrl").asText();

        mockMvc.perform(authed(delete("/api/transactions/" + transactionId)))
                .andExpect(status().isNoContent());

        mockMvc.perform(get(viewUrl)).andExpect(status().isNotFound());
    }

    @Test
    @DisplayName("남의 거래에는 사진을 붙일 수 없다")
    void rejectsOtherUsersTransaction() throws Exception {
        String otherToken = signUp("other@munit.dev");

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("transactionId", transactionId);
        body.put("mime", "image/png");
        mockMvc.perform(post("/api/attachments/presign")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + otherToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(body)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("TRANSACTION_NOT_FOUND"));
    }

    // --- 도우미 -------------------------------------------------------------

    private JsonNode uploadAndConfirm(byte[] png) throws Exception {
        JsonNode presign = presign("image/png").andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString().transform(this::tree);
        putRawBytes(presign.get("uploadUrl").asText(), "image/png", png).andExpect(status().isNoContent());
        return confirm(presign.get("storageKey").asText(), "image/png")
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString().transform(this::tree);
    }

    private org.springframework.test.web.servlet.ResultActions presign(String mime) throws Exception {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("transactionId", transactionId);
        body.put("mime", mime);
        return mockMvc.perform(authed(post("/api/attachments/presign"))
                .contentType(MediaType.APPLICATION_JSON)
                .content(json(body)));
    }

    private org.springframework.test.web.servlet.ResultActions confirm(String storageKey, String mime)
            throws Exception {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("transactionId", transactionId);
        body.put("storageKey", storageKey);
        body.put("mime", mime);
        return mockMvc.perform(authed(post("/api/attachments/confirm"))
                .contentType(MediaType.APPLICATION_JSON)
                .content(json(body)));
    }

    private org.springframework.test.web.servlet.ResultActions putRawBytes(String url, String mime, byte[] body)
            throws Exception {
        return mockMvc.perform(put(URI.create(url)).contentType(mime).content(body));
    }

    private byte[] pngOf(int width, int height) throws Exception {
        BufferedImage image = new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB);
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        ImageIO.write(image, "png", out);
        return out.toByteArray();
    }

    private JsonNode tree(String json) {
        try {
            return objectMapper.readTree(json);
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
    }

    private Map<String, Object> expense(Long categoryId) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("type", "EXPENSE");
        body.put("amount", 5000L);
        body.put("categoryId", categoryId);
        body.put("occurredAt", Instant.parse("2026-09-22T03:00:00Z").toString());
        return body;
    }

    private String json(Object value) throws Exception {
        return objectMapper.writeValueAsString(value);
    }

    private MockHttpServletRequestBuilder authed(MockHttpServletRequestBuilder builder) {
        return builder.header(HttpHeaders.AUTHORIZATION, "Bearer " + token);
    }

    private String signUp(String email) throws Exception {
        String response = mockMvc.perform(post("/api/auth/signup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("email", email, "password", PASSWORD))))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(response).get("accessToken").asText();
    }

    private long userIdOf(String email) {
        return jdbcTemplate.queryForObject("SELECT id FROM users WHERE email = ?", Long.class, email);
    }
}
