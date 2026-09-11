package dev.munit.domain.user.dto;

import dev.munit.domain.user.User;

public record MeResponse(Long id, String email, String mascotName) {

    public static MeResponse from(User user) {
        return new MeResponse(user.getId(), user.getEmail(), user.getMascotName());
    }
}
