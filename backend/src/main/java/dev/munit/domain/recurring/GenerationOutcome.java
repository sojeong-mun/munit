package dev.munit.domain.recurring;

/** 규칙 한 건의 처리 결과. 배치 로그와 테스트가 같은 어휘를 쓰게 한다. */
public enum GenerationOutcome {

    /** 거래를 만들었다. */
    CREATED,

    /** 그날은 이 규칙의 회차가 아니다. */
    NOT_DUE,

    /** 같은 회차가 이미 있다. 재실행·다중 인스턴스에서 정상 경로다. */
    ALREADY_EXISTS,

    /** 분류가 삭제된 규칙이다(#3). 만들지 않고 건너뛴다. */
    CATEGORY_DELETED,

    /** 처리 도중 규칙이 사라졌거나 조건이 바뀌었다. */
    SKIPPED
}
