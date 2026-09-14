package dev.munit.domain.transaction;

import com.querydsl.core.BooleanBuilder;
import com.querydsl.core.types.dsl.BooleanExpression;
import com.querydsl.jpa.impl.JPAQueryFactory;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import lombok.RequiredArgsConstructor;

/**
 * 내역 목록은 필터 조합이 열려 있어 QueryDSL 로 조립한다(#7).
 * 통계 집계는 네이티브 쿼리가 맡으므로 여기에 넣지 않는다.
 */
@RequiredArgsConstructor
public class TransactionRepositoryImpl implements TransactionRepositoryCustom {

    private final JPAQueryFactory queryFactory;

    @Override
    public List<Transaction> search(Long userId, TransactionSearchCondition condition) {
        QTransaction t = QTransaction.transaction;

        BooleanBuilder where = new BooleanBuilder()
                .and(t.userId.eq(userId))
                .and(t.deletedAt.isNull());

        applyRange(where, t, condition.from(), condition.to());
        if (condition.type() != null) {
            where.and(t.type.eq(condition.type()));
        }
        if (isNotEmpty(condition.categoryIds())) {
            where.and(t.categoryId.in(condition.categoryIds()));
        }
        if (isNotEmpty(condition.paymentMethodIds())) {
            where.and(t.paymentMethodId.in(condition.paymentMethodIds()));
        }
        where.and(afterCursor(t, condition.cursor()));

        return queryFactory
                .selectFrom(t)
                .where(where)
                .orderBy(t.occurredAt.desc(), t.id.desc())
                .limit(condition.size() + 1L)
                .fetch();
    }

    /** 반개구간 [from, to). 월 경계를 다음 달 1일 0시로 넘겨도 말일이 빠지지 않는다 */
    private void applyRange(BooleanBuilder where, QTransaction t, Instant from, Instant to) {
        if (from != null) {
            where.and(t.occurredAt.goe(from));
        }
        if (to != null) {
            where.and(t.occurredAt.lt(to));
        }
    }

    /**
     * DESC 정렬의 다음 장 조건. occurred_at 이 같은 거래가 여럿이라
     * id 까지 비교해야 경계에서 항목이 빠지거나 중복되지 않는다.
     */
    private BooleanExpression afterCursor(QTransaction t, TransactionCursor cursor) {
        if (cursor == null) {
            return null;
        }
        return t.occurredAt.lt(cursor.occurredAt())
                .or(t.occurredAt.eq(cursor.occurredAt()).and(t.id.lt(cursor.id())));
    }

    private boolean isNotEmpty(Collection<?> values) {
        return values != null && !values.isEmpty();
    }
}
