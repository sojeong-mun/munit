import { useId } from 'react';
import { Plus, X } from 'lucide-react';
import type { Attachment } from '@/features/attachment/api';
import { IconButton } from '@/components/ui';
import styles from './PhotoAttach.module.css';

export const MAX_PHOTOS = 3;

export interface StagedPhoto {
  localId: string;
  file: File;
  previewUrl: string;
}

export interface PhotoAttachProps {
  /** 이미 서버에 올라간 사진(수정 모드). 지우면 바로 DELETE 가 나간다 */
  existing: Attachment[];
  onRemoveExisting: (id: number) => void;
  /** 지우는 중인 항목의 id — 그 타일만 로딩 표시 */
  removingId?: number | null;
  /** 이번 세션에서 고른, 아직 올리지 않은 사진. 저장할 때 함께 올라간다 */
  staged: StagedPhoto[];
  onAddFiles: (files: File[]) => void;
  onRemoveStaged: (localId: string) => void;
  disabled?: boolean;
  error?: string;
}

/**
 * 사진 첨부 (F1 설계서 §4-1). 가로로 최대 3장, 각 썸네일에 개별 삭제.
 * 기존 사진(existing)은 누르면 바로 지워지고, 새로 고른 사진(staged)은 저장을 눌러야 서버에 올라간다
 * — 새 기록은 거래 id 가 저장 전에는 없어 그 전에는 올릴 수 없다(RecordSheet 참고).
 */
export function PhotoAttach({
  existing,
  onRemoveExisting,
  removingId,
  staged,
  onAddFiles,
  onRemoveStaged,
  disabled,
  error,
}: PhotoAttachProps) {
  const count = existing.length + staged.length;
  const labelId = useId();

  function handlePick(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = ''; // 같은 파일을 연달아 고를 수 있게 비운다
    if (files.length > 0) {
      onAddFiles(files);
    }
  }

  return (
    <div className={styles.section}>
      <span id={labelId} className={styles.label}>
        사진 첨부 ({count}/{MAX_PHOTOS})
      </span>

      <div className={styles.row} role="group" aria-labelledby={labelId}>
        {existing.map((attachment, index) => (
          <span key={attachment.id} className={styles.thumb}>
            <img src={attachment.viewUrl} alt="" className={styles.image} />
            <IconButton
              className={styles.remove}
              label={`${index + 1}번째 사진 삭제`}
              size="sm"
              disabled={disabled || removingId === attachment.id}
              aria-busy={removingId === attachment.id || undefined}
              onClick={() => onRemoveExisting(attachment.id)}
            >
              <X size={14} aria-hidden />
            </IconButton>
          </span>
        ))}

        {staged.map((photo, index) => (
          <span key={photo.localId} className={styles.thumb}>
            <img src={photo.previewUrl} alt="" className={styles.image} />
            <IconButton
              className={styles.remove}
              label={`${existing.length + index + 1}번째 사진 삭제`}
              size="sm"
              disabled={disabled}
              onClick={() => onRemoveStaged(photo.localId)}
            >
              <X size={14} aria-hidden />
            </IconButton>
          </span>
        ))}

        {count < MAX_PHOTOS && (
          <label className={styles.addTile} data-disabled={disabled || undefined}>
            <input
              type="file"
              accept="image/*"
              multiple
              disabled={disabled}
              onChange={handlePick}
              className="visually-hidden"
              aria-label="사진 첨부하기"
            />
            <Plus size={20} aria-hidden />
            <span>추가</span>
          </label>
        )}
      </div>

      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
    </div>
  );
}
