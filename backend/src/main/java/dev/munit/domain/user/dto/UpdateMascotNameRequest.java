package dev.munit.domain.user.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record UpdateMascotNameRequest(
        @NotBlank
        @Size(max = 20, message = "이름은 20자까지 쓸 수 있어요")
        @Pattern(regexp = "^[가-힣a-zA-Z0-9]+$", message = "한글·영문·숫자만 쓸 수 있어요")
        String mascotName
) {}
