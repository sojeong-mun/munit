import { useEffect, useId, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { cx } from './cx';
import type { Labelled } from './types';
import styles from './Tabs.module.css';

export interface TabItem<T extends string> {
  value: T;
  label: string;
}

export type TabsProps<T extends string> = Labelled & {
  items: readonly TabItem<T>[];
  value: NoInfer<T>;
  onValueChange: (value: NoInfer<T>) => void;
  /** 현재 선택된 탭의 패널 내용. 선택되지 않은 패널은 렌더하지 않는다 */
  children: ReactNode;
  className?: string;
};

/**
 * WAI-ARIA 탭 패턴. Tab 키로는 선택 탭 하나만 들어오고 탭 사이는 방향키로 옮긴다.
 *
 * <p>같은 자리의 패널을 바꾸는 용도다. 화면을 재조회하는 필터는 SegmentedControl 이다.
 */
export function Tabs<T extends string>({
  label,
  'aria-label': ariaLabel,
  items,
  value,
  onValueChange,
  children,
  className,
}: TabsProps<T>) {
  const baseId = useId();
  const tabId = (v: string) => `${baseId}-tab-${v}`;
  const panelId = `${baseId}-panel-${value}`;

  const listRef = useRef<HTMLDivElement>(null);
  // 방향키로 옮긴 직후에만 포커스를 새 탭으로 따라가게 한다. 클릭으로 바뀐 경우까지
  // 포커스를 옮기면 마우스 사용자에게 포커스 링이 튄다
  const movedByKey = useRef(false);
  const index = items.findIndex((item) => item.value === value);

  useEffect(() => {
    if (!movedByKey.current) {
      return;
    }
    movedByKey.current = false;
    // useId 가 만드는 id 에는 콜론이 들어가 querySelector 로 찾기 어렵다. 순서로 집는다
    listRef.current?.querySelectorAll<HTMLElement>('[role="tab"]')[index]?.focus();
  }, [index]);

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (index < 0) {
      return;
    }
    const next = {
      ArrowRight: (index + 1) % items.length,
      ArrowLeft: (index - 1 + items.length) % items.length,
      Home: 0,
      End: items.length - 1,
    }[event.key];

    if (next === undefined) {
      return;
    }
    event.preventDefault();
    movedByKey.current = true;
    onValueChange(items[next].value);
  }

  return (
    <div className={cx(styles.tabs, className)}>
      <div
        ref={listRef}
        role="tablist"
        aria-label={label ?? ariaLabel}
        className={styles.list}
        onKeyDown={handleKeyDown}
      >
        {items.map((item) => {
          const selected = item.value === value;
          return (
            <button
              key={item.value}
              id={tabId(item.value)}
              type="button"
              role="tab"
              className={styles.tab}
              aria-selected={selected}
              aria-controls={selected ? panelId : undefined}
              tabIndex={selected ? 0 : -1}
              onClick={() => onValueChange(item.value)}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      <div
        id={panelId}
        role="tabpanel"
        aria-labelledby={tabId(value)}
        tabIndex={0}
        className={styles.panel}
      >
        {children}
      </div>
    </div>
  );
}
