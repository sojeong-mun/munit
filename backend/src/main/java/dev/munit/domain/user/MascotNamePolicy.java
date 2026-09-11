package dev.munit.domain.user;

import java.util.List;
import java.util.Locale;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * 형식 검증(20자·한글/영문/숫자)은 DTO의 Bean Validation이 담당하고, 여기서는 금지어만 본다.
 * 금지어 목록은 munit.mascot.blocked-words로 주입한다. 기본값은 비어 있어 실질적으로 필터가 없는 상태다.
 */
@Component
public class MascotNamePolicy {

    private final List<String> blockedWords;

    public MascotNamePolicy(@Value("${munit.mascot.blocked-words:}") List<String> blockedWords) {
        this.blockedWords = blockedWords.stream()
                .filter(w -> !w.isBlank())
                .map(w -> w.toLowerCase(Locale.ROOT))
                .toList();
    }

    public boolean isBlocked(String mascotName) {
        String normalized = mascotName.toLowerCase(Locale.ROOT);
        return blockedWords.stream().anyMatch(normalized::contains);
    }
}
