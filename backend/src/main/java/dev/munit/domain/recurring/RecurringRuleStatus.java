package dev.munit.domain.recurring;

import java.time.LocalDate;

/**
 * 고정 규칙의 표시 상태(제품 결정 #6).
 *
 * <p>사용자가 끈 규칙({@code is_active = FALSE})과 종료일이 지난 규칙은 동시에 성립할 수 있다.
 * 그때는 <b>종료가 이긴다</b> — 기간이 끝난 규칙은 다시 켜도 아무것도 생성되지 않으므로
 * "중지됨"이라고 적으면 켜면 되살아난다는 뜻으로 읽힌다.
 */
public enum RecurringRuleStatus {

    ACTIVE,
    PAUSED,
    ENDED;

    public static RecurringRuleStatus of(RecurringRule rule, LocalDate today) {
        if (rule.isEnded(today)) {
            return ENDED;
        }
        return rule.isActive() ? ACTIVE : PAUSED;
    }
}
