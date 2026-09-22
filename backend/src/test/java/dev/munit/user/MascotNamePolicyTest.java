package dev.munit.user;

import static org.assertj.core.api.Assertions.assertThat;

import dev.munit.config.MunitProperties;
import dev.munit.domain.user.MascotNamePolicy;
import java.util.Arrays;
import java.util.List;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

class MascotNamePolicyTest {

    private final MascotNamePolicy policy = policyOf(List.of("금지어", "Bad"));

    private static MascotNamePolicy policyOf(List<String> words) {
        return new MascotNamePolicy(new MunitProperties(null, null, null, null, new MunitProperties.Mascot(words)));
    }

    @Test
    @DisplayName("금지어를 포함하면 막는다")
    void blocksContainingWord() {
        assertThat(policy.isBlocked("완전금지어야")).isTrue();
    }

    @Test
    @DisplayName("금지어가 없으면 통과한다")
    void allowsCleanName() {
        assertThat(policy.isBlocked("코이니")).isFalse();
    }

    @Test
    @DisplayName("영문은 대소문자를 가리지 않는다")
    void isCaseInsensitiveForLatinWords() {
        assertThat(policy.isBlocked("SoBadName")).isTrue();
        assertThat(policy.isBlocked("sobadname")).isTrue();
    }

    @Test
    @DisplayName("목록이 비어 있으면 아무것도 막지 않는다")
    void blocksNothingWhenListIsEmpty() {
        MascotNamePolicy empty = policyOf(List.of());

        assertThat(empty.isBlocked("금지어")).isFalse();
    }

    @Test
    @DisplayName("빈 문자열 항목은 무시한다 — 있으면 모든 이름이 '포함'돼 걸린다")
    void ignoresBlankEntries() {
        MascotNamePolicy withBlank = policyOf(Arrays.asList("", "  ", "금지어"));

        assertThat(withBlank.isBlocked("코이니")).isFalse();
    }
}
