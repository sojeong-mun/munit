import { ChevronDown, ChevronUp } from 'lucide-react';
import { Amount } from '@/components/ui';
import { CategoryIcon } from '@/features/category/CategoryIcon';
import type { Transaction } from '@/features/transaction/api';
import { dateTimeLabel } from './dateUtils';
import styles from './Receipt.module.css';

export interface ReceiptProps {
  transaction: Transaction;
  expanded: boolean;
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
  deleting?: boolean;
  /** 같은 거래가 여러 보기에 동시에 그려질 수 있어 패널 id 에 보기 구분을 붙인다 (§7) */
  scope?: string;
}

/**
 * 거래 카드 — 영수증 (기록 설계서 §7). 위는 직선, 아래는 톱니 40개·깊이 4px·기울어진
 * 뜯긴 결이다. `clip-path` 는 `filter` 보다 뒤에 적용되어 함께 걸면 윤곽선이 잘려 사라지므로,
 * 종이(`.paper`)가 잘리고 바깥 껍데기(`.tx`)가 4방향 `drop-shadow` 로 윤곽선을 그린다.
 *
 * 사진 첨부 API 가 아직 없어(F1 RecordSheet 참고) 사진 자리는 렌더하지 않는다 — "사진이
 * 없으면 자리도 만들지 않는다"(§7)는 규칙과도 맞는다.
 */
export function Receipt({
  transaction,
  expanded,
  onToggle,
  onEdit,
  onDelete,
  deleting,
  scope = 'day',
}: ReceiptProps) {
  const panelId = `tx-${scope}-${transaction.id}`;
  const type = transaction.type === 'EXPENSE' ? 'expense' : 'income';

  return (
    <article className={styles.tx}>
      <span className={styles.paper}>
        <button
          type="button"
          className={styles.summary}
          aria-expanded={expanded}
          aria-controls={panelId}
          onClick={onToggle}
        >
          <span className={styles.icon}>
            <CategoryIcon icon={transaction.category?.icon} type={transaction.category?.type ?? transaction.type} />
          </span>
          <b className={styles.title}>{transaction.category?.name ?? '카테고리 없음'}</b>
          <span className={styles.amount}>
            <Amount value={transaction.amount} type={type} size="md" />
          </span>
          <span className={styles.caret} aria-hidden="true">
            {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </span>
        </button>

        <div id={panelId} className={styles.detail} hidden={!expanded}>
          <dl className={styles.fields}>
            <dt>거래 날짜</dt>
            <dd>{dateTimeLabel(transaction.occurredAt)}</dd>
            <dt>결제수단</dt>
            <dd>{transaction.paymentMethod?.name ?? '결제수단 없음'}</dd>
            {transaction.memo && (
              <>
                <dt>메모</dt>
                <dd>{transaction.memo}</dd>
              </>
            )}
          </dl>

          <div className={styles.actions}>
            <span className={styles.id}>DATA_{String(transaction.id).padStart(3, '0')}</span>
            <span className={styles.act}>
              <button type="button" className={styles.textBtn} onClick={onEdit}>
                수정
              </button>
              <button
                type="button"
                className={styles.danger}
                disabled={deleting}
                aria-busy={deleting || undefined}
                onClick={onDelete}
              >
                삭제
              </button>
            </span>
          </div>
        </div>
      </span>
    </article>
  );
}
