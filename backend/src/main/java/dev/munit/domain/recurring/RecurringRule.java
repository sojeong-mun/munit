package dev.munit.domain.recurring;

import dev.munit.common.BaseEntity;
import dev.munit.common.RecurringFrequency;
import dev.munit.common.TransactionType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.LocalDate;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * category_id·payment_method_id는 (user_id, id) 복합 FK로 categories·payment_methods를 참조한다.
 * 연관관계 대신 id 스칼라로 매핑해 컬럼 중복 매핑(@JoinColumns + user_id insertable=false)을 피한다.
 * 타 사용자 리소스 참조는 DB 복합 FK가 차단한다.
 */
@Getter
@Entity
@Table(name = "recurring_rules")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class RecurringRule extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private TransactionType type;

    @Column(name = "category_id", nullable = false)
    private Long categoryId;

    @Column(name = "payment_method_id")
    private Long paymentMethodId;

    @Column(nullable = false)
    private Long amount;

    @Column(length = 500)
    private String memo;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private RecurringFrequency frequency;

    /** WEEKLY: ISO 요일(1=월~7=일), MONTHLY: 1~31, DAILY: null */
    @Column(name = "repeat_day")
    private Short repeatDay;

    @Column(name = "start_date", nullable = false)
    private LocalDate startDate;

    @Column(name = "end_date")
    private LocalDate endDate;

    @Column(name = "is_active", nullable = false)
    private boolean active;

    @Column(name = "last_generated_date")
    private LocalDate lastGeneratedDate;

    private RecurringRule(Long userId, TransactionType type, Long categoryId, Long paymentMethodId,
                          Long amount, String memo, RecurringFrequency frequency, Short repeatDay,
                          LocalDate startDate, LocalDate endDate) {
        this.userId = userId;
        this.type = type;
        this.categoryId = categoryId;
        this.paymentMethodId = paymentMethodId;
        this.amount = amount;
        this.memo = memo;
        this.frequency = frequency;
        this.repeatDay = repeatDay;
        this.startDate = startDate;
        this.endDate = endDate;
        this.active = true;
    }

    public static RecurringRule create(Long userId, TransactionType type, Long categoryId,
                                       Long paymentMethodId, Long amount, String memo,
                                       RecurringFrequency frequency, Short repeatDay,
                                       LocalDate startDate, LocalDate endDate) {
        return new RecurringRule(userId, type, categoryId, paymentMethodId, amount, memo,
                frequency, repeatDay, startDate, endDate);
    }

    public void changeActive(boolean active) {
        this.active = active;
    }

    public void markGenerated(LocalDate occurrenceDate) {
        this.lastGeneratedDate = occurrenceDate;
    }

    /** 기간 만료(종료)와 사용자가 끈 상태(비활성)는 별개다. */
    public boolean isEnded(LocalDate today) {
        return endDate != null && endDate.isBefore(today);
    }

    /**
     * 그날이 이 규칙의 회차인지 판정한다. 기간·활성 여부는 보지 않는다 — 호출부의 몫이다.
     *
     * <p>MONTHLY 는 반복일이 그 달에 없으면 <b>말일</b>로 보정한다(PRD 5-1 확정).
     * 31일 규칙은 2월에 28/29일, 4월에 30일에 생성된다. 카드 결제일과 같은 방식이다.
     */
    public boolean occursOn(LocalDate date) {
        if (date.isBefore(startDate) || (endDate != null && date.isAfter(endDate))) {
            return false;
        }
        return switch (frequency) {
            case DAILY -> true;
            // ISO 요일: 1=월 ~ 7=일
            case WEEKLY -> repeatDay != null && date.getDayOfWeek().getValue() == repeatDay;
            case MONTHLY -> repeatDay != null
                    && date.getDayOfMonth() == Math.min(repeatDay, date.lengthOfMonth());
        };
    }
}
