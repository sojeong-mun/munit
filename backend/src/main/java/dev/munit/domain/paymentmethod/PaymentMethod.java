package dev.munit.domain.paymentmethod;

import dev.munit.common.BaseEntity;
import dev.munit.common.PaymentMethodType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@Entity
@Table(name = "payment_methods")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class PaymentMethod extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(nullable = false, length = 30)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private PaymentMethodType type;

    @Column(name = "sort_order", nullable = false)
    private int sortOrder;

    @Column(name = "is_default", nullable = false)
    private boolean defaultMethod;

    private PaymentMethod(Long userId, String name, PaymentMethodType type, int sortOrder,
                          boolean defaultMethod) {
        this.userId = userId;
        this.name = name;
        this.type = type;
        this.sortOrder = sortOrder;
        this.defaultMethod = defaultMethod;
    }

    public static PaymentMethod create(Long userId, String name, PaymentMethodType type, int sortOrder) {
        return new PaymentMethod(userId, name, type, sortOrder, false);
    }

    public static PaymentMethod fromTemplate(Long userId, String name, PaymentMethodType type, int sortOrder) {
        return new PaymentMethod(userId, name, type, sortOrder, true);
    }

    public void update(String name, PaymentMethodType type) {
        this.name = name;
        this.type = type;
    }

    public void changeSortOrder(int sortOrder) {
        this.sortOrder = sortOrder;
    }
}
