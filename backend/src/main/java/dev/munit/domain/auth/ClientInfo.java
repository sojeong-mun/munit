package dev.munit.domain.auth;

import jakarta.servlet.http.HttpServletRequest;

public record ClientInfo(String userAgent, String clientIp) {

    private static final int USER_AGENT_MAX = 255;
    private static final int IP_MAX = 45;

    public static ClientInfo from(HttpServletRequest request) {
        return new ClientInfo(
                truncate(request.getHeader("User-Agent"), USER_AGENT_MAX),
                truncate(resolveIp(request), IP_MAX));
    }

    // 프록시 뒤에 배치되면 X-Forwarded-For가 신뢰 가능한지 먼저 확인해야 한다
    private static String resolveIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }

    private static String truncate(String value, int max) {
        if (value == null) {
            return null;
        }
        return value.length() <= max ? value : value.substring(0, max);
    }
}
