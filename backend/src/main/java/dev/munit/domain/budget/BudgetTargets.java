package dev.munit.domain.budget;

import dev.munit.domain.stats.StatsPeriod;
import java.util.Map;

/** 경고 토스트·목록이 같은 이름을 쓰도록 한 곳에 둔다 */
public final class BudgetTargets {

    private BudgetTargets() {
    }

    public static String unitLabel(StatsPeriod unit) {
        return switch (unit) {
            case DAY -> "일";
            case WEEK -> "주";
            case MONTH -> "월";
        };
    }

    public static String targetName(Budget budget, Map<Long, String> categoryNames, Map<Long, String> paymentNames) {
        return switch (budget.getScope()) {
            case TOTAL -> "전체";
            case CATEGORY -> categoryNames.getOrDefault(budget.getTargetId(), "카테고리");
            case PAYMENT_METHOD -> paymentNames.getOrDefault(budget.getTargetId(), "결제수단");
        };
    }

    /** 예: "식비 · 주 예산" */
    public static String label(Budget budget, Map<Long, String> categoryNames, Map<Long, String> paymentNames) {
        return targetName(budget, categoryNames, paymentNames) + " · " + unitLabel(budget.getPeriodUnit()) + " 예산";
    }
}
