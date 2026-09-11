package dev.munit.domain.category;

import dev.munit.common.BaseEntity;
import dev.munit.common.TransactionType;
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
@Table(name = "categories")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Category extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private TransactionType type;

    @Column(nullable = false, length = 30)
    private String name;

    @Column(length = 50)
    private String icon;

    @Column(length = 7)
    private String color;

    @Column(name = "sort_order", nullable = false)
    private int sortOrder;

    @Column(name = "is_default", nullable = false)
    private boolean defaultCategory;

    private Category(Long userId, TransactionType type, String name, String icon, String color,
                     int sortOrder, boolean defaultCategory) {
        this.userId = userId;
        this.type = type;
        this.name = name;
        this.icon = icon;
        this.color = color;
        this.sortOrder = sortOrder;
        this.defaultCategory = defaultCategory;
    }

    public static Category create(Long userId, TransactionType type, String name, String icon,
                                  String color, int sortOrder) {
        return new Category(userId, type, name, icon, color, sortOrder, false);
    }

    public static Category fromTemplate(Long userId, TransactionType type, String name, String icon,
                                        String color, int sortOrder) {
        return new Category(userId, type, name, icon, color, sortOrder, true);
    }

    public void update(String name, String icon, String color) {
        this.name = name;
        this.icon = icon;
        this.color = color;
    }

    public void changeSortOrder(int sortOrder) {
        this.sortOrder = sortOrder;
    }
}
