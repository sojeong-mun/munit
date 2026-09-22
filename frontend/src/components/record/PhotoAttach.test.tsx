import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Attachment } from '@/features/attachment/api';
import { PhotoAttach, type StagedPhoto } from './PhotoAttach';

function attachment(id: number): Attachment {
  return { id, viewUrl: `/view/${id}`, mime: 'image/jpeg', width: 100, height: 100, sortOrder: 0 };
}

function staged(localId: string): StagedPhoto {
  return { localId, file: new File(['x'], `${localId}.jpg`, { type: 'image/jpeg' }), previewUrl: `blob:${localId}` };
}

function renderPhotoAttach(props: Partial<Parameters<typeof PhotoAttach>[0]> = {}) {
  const onAddFiles = vi.fn();
  const onRemoveExisting = vi.fn();
  const onRemoveStaged = vi.fn();
  render(
    <PhotoAttach
      existing={[]}
      staged={[]}
      onAddFiles={onAddFiles}
      onRemoveExisting={onRemoveExisting}
      onRemoveStaged={onRemoveStaged}
      {...props}
    />,
  );
  return { onAddFiles, onRemoveExisting, onRemoveStaged };
}

describe('PhotoAttach', () => {
  it('0/3 일 때 카운트와 추가 타일을 보인다', () => {
    renderPhotoAttach();

    expect(screen.getByText('사진 첨부 (0/3)')).toBeInTheDocument();
    expect(screen.getByLabelText('사진 첨부하기')).toBeInTheDocument();
  });

  it('고르면 onAddFiles 에 파일 목록을 넘긴다', async () => {
    const user = userEvent.setup();
    const { onAddFiles } = renderPhotoAttach();
    const file = new File(['x'], 'a.jpg', { type: 'image/jpeg' });

    await user.upload(screen.getByLabelText('사진 첨부하기'), file);

    expect(onAddFiles).toHaveBeenCalledWith([file]);
  });

  it('기존·새 사진을 합쳐 개수를 세고, 각 삭제 버튼은 순번 라벨을 갖는다', () => {
    renderPhotoAttach({ existing: [attachment(1)], staged: [staged('a')] });

    expect(screen.getByText('사진 첨부 (2/3)')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '1번째 사진 삭제' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '2번째 사진 삭제' })).toBeInTheDocument();
  });

  it('3장이면 추가 타일이 사라진다', () => {
    renderPhotoAttach({ existing: [attachment(1), attachment(2), attachment(3)] });

    expect(screen.queryByLabelText('사진 첨부하기')).not.toBeInTheDocument();
  });

  it('기존 사진 삭제 버튼을 누르면 onRemoveExisting 이 그 id 로 불린다', async () => {
    const user = userEvent.setup();
    const { onRemoveExisting } = renderPhotoAttach({ existing: [attachment(7)] });

    await user.click(screen.getByRole('button', { name: '1번째 사진 삭제' }));

    expect(onRemoveExisting).toHaveBeenCalledWith(7);
  });

  it('지우는 중인 항목은 aria-busy 를 켠다', () => {
    renderPhotoAttach({ existing: [attachment(7)], removingId: 7 });

    expect(screen.getByRole('button', { name: '1번째 사진 삭제' })).toHaveAttribute('aria-busy', 'true');
  });

  it('새로 고른 사진 삭제는 onRemoveStaged 를 localId 로 부른다', async () => {
    const user = userEvent.setup();
    const { onRemoveStaged } = renderPhotoAttach({ staged: [staged('local-1')] });

    await user.click(screen.getByRole('button', { name: '1번째 사진 삭제' }));

    expect(onRemoveStaged).toHaveBeenCalledWith('local-1');
  });

  it('오류 문구를 role=alert 로 알린다', () => {
    renderPhotoAttach({ error: '사진은 최대 3장까지 첨부할 수 있어요' });

    expect(screen.getByRole('alert')).toHaveTextContent('3장까지');
  });

  it('disabled 면 추가 타일의 입력도 비활성화된다', () => {
    renderPhotoAttach({ disabled: true });

    expect(screen.getByLabelText('사진 첨부하기')).toBeDisabled();
  });
});
