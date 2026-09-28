package dev.munit.budget;

import static org.assertj.core.api.Assertions.assertThat;

import dev.munit.domain.budget.BudgetAmountChange;
import dev.munit.domain.budget.BudgetLevel;
import dev.munit.domain.budget.BudgetOutcome;
import dev.munit.domain.budget.BudgetRules;
import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class BudgetRulesTest {

    private static final Instant T0 = Instant.parse("2026-08-31T15:00:00Z"); // 서울 9/1 00:00

    @Test
    @DisplayName("판정 금액은 기간 시작 이전 마지막 이력이다 — 기간 중 변경은 판정에 안 들어간다")
    void judgedAmountIsLastChangeBeforeStart() {
        List<BudgetAmountChange> history = List.of(
                BudgetAmountChange.of(1L, 300_000, T0.minusSeconds(86_400 * 10)),
                BudgetAmountChange.of(1L, 350_000, T0.minusSeconds(60)),
                BudgetAmountChange.of(1L, 400_000, T0.plusSeconds(86_400 * 5)));

        assertThat(BudgetRules.judgedAmount(history, T0)).contains(350_000L);
    }

    @Test
    @DisplayName("기간 시작과 같은 시각의 변경은 판정 금액으로 인정한다")
    void changeAtExactStartCounts() {
        List<BudgetAmountChange> history = List.of(BudgetAmountChange.of(1L, 500_000, T0));
        assertThat(BudgetRules.judgedAmount(history, T0)).contains(500_000L);
        assertThat(BudgetRules.isJudgedPeriod(history, T0)).isTrue();
    }

    @Test
    @DisplayName("기간 중에 만든 예산은 그 기간을 판정하지 않는다")
    void creationPeriodIsNotJudged() {
        List<BudgetAmountChange> history = List.of(BudgetAmountChange.of(1L, 500_000, T0.plusSeconds(1)));
        assertThat(BudgetRules.judgedAmount(history, T0)).isEmpty();
        assertThat(BudgetRules.isJudgedPeriod(history, T0)).isFalse();
    }

    @ParameterizedTest(name = "judged={0}, spent={1}, recorded={2} → {3}")
    @CsvSource({
            "100000, 0, false, NO_RECORD",
            "100000, 0, true, SUCCESS",
            "100000, 100000, true, SUCCESS",
            "100000, 100001, true, OVER",
            "100000, 999999, false, NO_RECORD"
    })
    void judges(long judged, long spent, boolean recorded, BudgetOutcome expected) {
        assertThat(BudgetRules.judge(judged, spent, recorded)).isEqualTo(expected);
    }

    @Test
    @DisplayName("절약액은 음수가 되지 않는다")
    void savedIsNeverNegative() {
        assertThat(BudgetRules.saved(100_000, 30_000)).isEqualTo(70_000);
        assertThat(BudgetRules.saved(100_000, 130_000)).isZero();
    }

    @ParameterizedTest(name = "{1}/{0} → {2}")
    @CsvSource({
            "1000, 799, NORMAL",
            "1000, 800, WARN",
            "1000, 1000, WARN",
            "1000, 1001, OVER"
    })
    void levels(long amount, long spent, BudgetLevel expected) {
        assertThat(BudgetRules.level(amount, spent)).isEqualTo(expected);
    }

    @ParameterizedTest(name = "{1}→{2} of {0} → {3}")
    @CsvSource({
            "1000, 700, 799, 0",
            "1000, 700, 800, 80",
            "1000, 800, 900, 0",
            "1000, 900, 1000, 0",
            "1000, 900, 1001, 100",
            "1000, 700, 1200, 100",
            "1000, 1200, 1300, 0",
            "1000, 1200, 700, 0"
    })
    void crossedThreshold(long amount, long before, long after, int expected) {
        assertThat(BudgetRules.crossedThreshold(amount, before, after)).isEqualTo(expected);
    }
}
