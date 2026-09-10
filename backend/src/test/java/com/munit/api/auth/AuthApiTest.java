package com.munit.api.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import tools.jackson.databind.ObjectMapper;
import com.munit.api.support.IntegrationTestBase;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@AutoConfigureMockMvc
class AuthApiTest extends IntegrationTestBase {

    private static final String EMAIL = "tester@munit.dev";
    private static final String PASSWORD = "munit-pass-1234";
    private static final String REFRESH_COOKIE = "munit_rt";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    @DisplayName("가입하면 201 과 액세스 토큰을 받고 기본 카테고리·결제수단이 함께 생성된다")
    void signUpCreatesUserWithDefaults() throws Exception {
        MvcResult result = signUp(EMAIL, PASSWORD)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.accessToken").isNotEmpty())
                .andExpect(jsonPath("$.expiresInSeconds").value(1800))
                .andExpect(jsonPath("$.user.email").value(EMAIL))
                .andExpect(jsonPath("$.user.mascotName").value("코이니"))
                .andReturn();

        Cookie cookie = result.getResponse().getCookie(REFRESH_COOKIE);
        assertThat(cookie).isNotNull();
        assertThat(cookie.isHttpOnly()).isTrue();
        assertThat(cookie.getValue()).isNotBlank();

        Integer categories = jdbcTemplate.queryForObject("SELECT count(*) FROM categories", Integer.class);
        Integer paymentMethods = jdbcTemplate.queryForObject("SELECT count(*) FROM payment_methods", Integer.class);
        assertThat(categories).isEqualTo(16);
        assertThat(paymentMethods).isEqualTo(3);
    }

    @Test
    @DisplayName("리프레시 토큰 원문은 응답 본문에 노출되지 않는다")
    void doesNotExposeRefreshTokenInBody() throws Exception {
        MvcResult result = signUp(EMAIL, PASSWORD).andExpect(status().isCreated()).andReturn();

        String body = result.getResponse().getContentAsString();
        String rawRefreshToken = result.getResponse().getCookie(REFRESH_COOKIE).getValue();
        assertThat(body).doesNotContain(rawRefreshToken);
    }

    @Test
    @DisplayName("DB 에는 리프레시 토큰 원문이 아니라 SHA-256 해시만 저장된다")
    void storesOnlyHashedRefreshToken() throws Exception {
        MvcResult result = signUp(EMAIL, PASSWORD).andExpect(status().isCreated()).andReturn();
        String rawRefreshToken = result.getResponse().getCookie(REFRESH_COOKIE).getValue();

        String storedHash = jdbcTemplate.queryForObject(
                "SELECT token_hash FROM refresh_tokens", String.class);
        assertThat(storedHash).hasSize(64).isNotEqualTo(rawRefreshToken);
    }

    @Test
    @DisplayName("같은 이메일로 다시 가입하면 409 로 막는다")
    void rejectsDuplicateEmail() throws Exception {
        signUp(EMAIL, PASSWORD).andExpect(status().isCreated());

        signUp(EMAIL.toUpperCase(), PASSWORD)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("EMAIL_ALREADY_EXISTS"));
    }

    @Test
    @DisplayName("비밀번호가 8자 미만이면 400 과 필드 오류를 돌려준다")
    void rejectsShortPassword() throws Exception {
        signUp(EMAIL, "short")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_REQUEST"))
                .andExpect(jsonPath("$.errors[0].field").value("password"));
    }

    @Test
    @DisplayName("올바른 비밀번호로 로그인하면 200 과 새 토큰을 받는다")
    void loginSucceeds() throws Exception {
        signUp(EMAIL, PASSWORD).andExpect(status().isCreated());

        login(EMAIL, PASSWORD)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").isNotEmpty());
    }

    @Test
    @DisplayName("비밀번호가 틀리면 401 이고 계정 존재 여부를 드러내지 않는다")
    void loginFailsWithWrongPassword() throws Exception {
        signUp(EMAIL, PASSWORD).andExpect(status().isCreated());

        login(EMAIL, "wrong-password-1234")
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("INVALID_CREDENTIALS"));

        login("nobody@munit.dev", PASSWORD)
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("INVALID_CREDENTIALS"));
    }

    @Test
    @DisplayName("리프레시하면 토큰이 회전하고 이전 토큰은 사용 처리된다")
    void refreshRotatesToken() throws Exception {
        Cookie first = refreshCookieAfterSignUp();

        MvcResult refreshed = mockMvc.perform(post("/api/auth/refresh").cookie(first))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").isNotEmpty())
                .andReturn();

        Cookie second = refreshed.getResponse().getCookie(REFRESH_COOKIE);
        assertThat(second).isNotNull();
        assertThat(second.getValue()).isNotEqualTo(first.getValue());

        Integer tokenCount = jdbcTemplate.queryForObject("SELECT count(*) FROM refresh_tokens", Integer.class);
        Integer usedCount = jdbcTemplate.queryForObject(
                "SELECT count(*) FROM refresh_tokens WHERE used_at IS NOT NULL", Integer.class);
        Integer chained = jdbcTemplate.queryForObject(
                "SELECT count(*) FROM refresh_tokens WHERE parent_id IS NOT NULL", Integer.class);
        assertThat(tokenCount).isEqualTo(2);
        assertThat(usedCount).isEqualTo(1);
        assertThat(chained).isEqualTo(1);
    }

    @Test
    @DisplayName("이미 쓴 리프레시 토큰이 다시 오면 탈취로 보고 family 전체를 폐기한다")
    void detectsRefreshTokenReuse() throws Exception {
        Cookie first = refreshCookieAfterSignUp();
        mockMvc.perform(post("/api/auth/refresh").cookie(first)).andExpect(status().isOk());

        mockMvc.perform(post("/api/auth/refresh").cookie(first))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("REFRESH_TOKEN_INVALID"));

        Integer alive = jdbcTemplate.queryForObject(
                "SELECT count(*) FROM refresh_tokens WHERE revoked_at IS NULL", Integer.class);
        assertThat(alive).isZero();
    }

    @Test
    @DisplayName("쿠키 없이 리프레시하면 401 이다")
    void refreshWithoutCookieFails() throws Exception {
        mockMvc.perform(post("/api/auth/refresh"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("REFRESH_TOKEN_MISSING"));
    }

    @Test
    @DisplayName("로그아웃하면 쿠키가 만료되고 해당 family 가 폐기된다")
    void logoutRevokesFamily() throws Exception {
        Cookie cookie = refreshCookieAfterSignUp();

        MvcResult result = mockMvc.perform(post("/api/auth/logout").cookie(cookie))
                .andExpect(status().isNoContent())
                .andReturn();

        assertThat(result.getResponse().getCookie(REFRESH_COOKIE).getMaxAge()).isZero();
        Integer alive = jdbcTemplate.queryForObject(
                "SELECT count(*) FROM refresh_tokens WHERE revoked_at IS NULL", Integer.class);
        assertThat(alive).isZero();
    }

    @Test
    @DisplayName("액세스 토큰 없이 보호 엔드포인트에 접근하면 401 이다")
    void meRequiresAccessToken() throws Exception {
        mockMvc.perform(get("/api/auth/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("UNAUTHORIZED"));
    }

    @Test
    @DisplayName("액세스 토큰으로 내 정보를 조회할 수 있다")
    void meReturnsCurrentUser() throws Exception {
        MvcResult signUp = signUp(EMAIL, PASSWORD).andExpect(status().isCreated()).andReturn();
        String accessToken = objectMapper.readTree(signUp.getResponse().getContentAsString())
                .get("accessToken").asText();

        mockMvc.perform(get("/api/auth/me").header(HttpHeaders.AUTHORIZATION, "Bearer " + accessToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(EMAIL));
    }

    private Cookie refreshCookieAfterSignUp() throws Exception {
        MvcResult result = signUp(EMAIL, PASSWORD).andExpect(status().isCreated()).andReturn();
        return result.getResponse().getCookie(REFRESH_COOKIE);
    }

    private org.springframework.test.web.servlet.ResultActions signUp(String email, String password) throws Exception {
        String body = objectMapper.writeValueAsString(
                java.util.Map.of("email", email, "password", password));
        return mockMvc.perform(post("/api/auth/signup")
                .contentType(MediaType.APPLICATION_JSON)
                .content(body));
    }

    private org.springframework.test.web.servlet.ResultActions login(String email, String password) throws Exception {
        String body = objectMapper.writeValueAsString(
                java.util.Map.of("email", email, "password", password));
        return mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(body));
    }
}
