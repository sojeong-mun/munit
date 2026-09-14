package dev.munit.domain.transaction;

import java.util.List;

public interface TransactionRepositoryCustom {

    /**
     * occurred_at DESC, id DESC 로 정렬해 조건에 맞는 거래를 가져온다.
     * 다음 장 존재 여부를 호출부가 판단할 수 있도록 size + 1 건까지 조회한다.
     */
    List<Transaction> search(Long userId, TransactionSearchCondition condition);
}
