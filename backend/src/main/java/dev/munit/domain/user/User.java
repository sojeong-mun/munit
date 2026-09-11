package dev.munit.domain.user;

import dev.munit.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@Entity
@Table(name = "users")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class User extends BaseEntity {

    public static final String DEFAULT_MASCOT_NAME = "코이니";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 255)
    private String email;

    @Column(name = "password_hash", nullable = false, length = 255)
    private String passwordHash;

    @Column(name = "mascot_name", nullable = false, length = 20)
    private String mascotName;

    private User(String email, String passwordHash, String mascotName) {
        this.email = email;
        this.passwordHash = passwordHash;
        this.mascotName = mascotName;
    }

    // 이메일 유니크 인덱스가 lower(email) 기준이므로 저장 시점에 소문자로 정규화한다
    public static User create(String email, String passwordHash) {
        return new User(email.trim().toLowerCase(), passwordHash, DEFAULT_MASCOT_NAME);
    }

    public void changeMascotName(String mascotName) {
        this.mascotName = mascotName;
    }

    public void changePasswordHash(String passwordHash) {
        this.passwordHash = passwordHash;
    }
}
