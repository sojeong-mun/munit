import { useEffect } from 'react';
import { X } from 'lucide-react';
import { useToastStore } from '@/stores/toastStore';
import styles from './Toaster.module.css';

const VISIBLE_MS = 5000;

/**
 * 앱에 하나만 둔다(AppLayout). status 영역은 항상 DOM 에 남겨 둬야 낭독기가 새 문구를 읽는다 —
 * 메시지가 생길 때 영역을 새로 만들면 첫 알림을 놓친다.
 */
export function Toaster() {
  const { message, key, dismiss } = useToastStore();

  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(dismiss, VISIBLE_MS);
    return () => window.clearTimeout(timer);
  }, [message, key, dismiss]);

  return (
    <div className={styles.region}>
      <div role="status" aria-live="polite" className={message ? styles.toast : undefined}>
        {message && (
          <>
            <span className={styles.text}>{message}</span>
            <button type="button" className={styles.close} onClick={dismiss} aria-label="알림 닫기">
              <X size={16} aria-hidden />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
