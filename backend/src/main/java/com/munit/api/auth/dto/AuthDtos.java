package com.munit.api.auth.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public final class AuthDtos {

    private AuthDtos() {
    }

    public record SignUpRequest(
            @NotBlank(message = "이메일을 입력해주세요.")
            @Email(message = "이메일 형식이 올바르지 않아요.")
            @Size(max = 255)
            String email,

            // bcrypt 는 72바이트를 넘는 입력을 잘라내므로 상한을 둔다.
            @NotBlank(message = "비밀번호를 입력해주세요.")
            @Size(min = 8, max = 72, message = "비밀번호는 8자 이상 72자 이하로 입력해주세요.")
            String password,

            @Size(max = 20, message = "마스코트 이름은 20자 이하로 입력해주세요.")
            String mascotName) {
    }

    public record LoginRequest(
            @NotBlank(message = "이메일을 입력해주세요.")
            @Email(message = "이메일 형식이 올바르지 않아요.")
            String email,

            @NotBlank(message = "비밀번호를 입력해주세요.")
            String password) {
    }

    public record UserSummary(Long id, String email, String mascotName) {
    }

    /** 클라이언트 응답. 리프레시 토큰은 본문이 아니라 HttpOnly 쿠키로만 전달한다. */
    public record AuthResponse(String accessToken, long expiresInSeconds, UserSummary user) {
    }
}
