import { forwardRef, type LiHTMLAttributes, type ReactNode } from 'react';
import { cx } from './cx';
import styles from './ListItem.module.css';

export interface ListItemProps extends Omit<LiHTMLAttributes<HTMLLIElement>, 'title' | 'onClick'> {
  title: ReactNode;
  description?: ReactNode;
  /** 본문 버튼 안에 들어간다. 장식 아이콘의 aria-hidden 은 호출부가 붙인다 */
  leading?: ReactNode;
  /** 본문 버튼 밖에 놓는다. 여기에 버튼을 넣어도 중첩되지 않는다 */
  trailing?: ReactNode;
  onClick?: () => void;
}

/**
 * 목록 한 줄. 줄 전체를 버튼으로 감싸면 후행 액션(수정·삭제)이 버튼 안의 버튼이 된다.
 * 누를 수 있는 것은 본문뿐이고 trailing 은 그 밖에 둔다.
 */
export const ListItem = forwardRef<HTMLLIElement, ListItemProps>(function ListItem(
  { title, description, leading, trailing, onClick, className, ...rest },
  ref,
) {
  const body = (
    <>
      {leading && <span className={styles.leading}>{leading}</span>}
      <span className={styles.text}>
        <span className={styles.title}>{title}</span>
        {description && <span className={styles.description}>{description}</span>}
      </span>
    </>
  );

  return (
    <li {...rest} ref={ref} className={cx(styles.item, className)}>
      {onClick ? (
        <button type="button" className={styles.main} onClick={onClick}>
          {body}
        </button>
      ) : (
        <span className={styles.main}>{body}</span>
      )}
      {trailing && <span className={styles.trailing}>{trailing}</span>}
    </li>
  );
});
