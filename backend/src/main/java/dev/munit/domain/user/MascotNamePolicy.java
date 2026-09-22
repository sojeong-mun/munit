package dev.munit.domain.user;

import dev.munit.config.MunitProperties;
import java.util.List;
import java.util.Locale;
import org.springframework.stereotype.Component;

/**
 * 형식 검증(20자·한글/영문/숫자)은 DTO의 Bean Validation이 담당하고, 여기서는 금지어만 본다.
 * 금지어 목록은 munit.mascot.blocked-words 로 주입한다(application.yml, 할 일 #8).
 * 목록이 비어 있으면 실질적으로 필터가 없는 상태다.
 */
@Component
public class MascotNamePolicy {

    private final List<String> blockedWords;

    public MascotNamePolicy(MunitProperties properties) {
        List<String> configured = properties.mascot() == null || properties.mascot().blockedWords() == null
                ? List.of()
                : properties.mascot().blockedWords();
        this.blockedWords = configured.stream()
                .filter(w -> !w.isBlank())
                .map(w -> w.toLowerCase(Locale.ROOT))
                .toList();
    }

    public boolean isBlocked(String mascotName) {
        String normalized = mascotName.toLowerCase(Locale.ROOT);
        return blockedWords.stream().anyMatch(normalized::contains);
    }
}
