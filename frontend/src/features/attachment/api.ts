import { apiFetch } from '@/lib/apiClient';

export interface Attachment {
  id: number;
  /** 응답마다 새로 서명된다 — 저장해 두고 재사용하지 않는다 */
  viewUrl: string;
  mime: string;
  width: number | null;
  height: number | null;
  sortOrder: number;
}

interface PresignResponse {
  storageKey: string;
  uploadUrl: string;
  expiresAt: string;
}

export const attachmentApi = {
  presign: (transactionId: number, mime: string) =>
    apiFetch<PresignResponse>('/api/attachments/presign', {
      method: 'POST',
      body: JSON.stringify({ transactionId, mime }),
    }),

  /**
   * uploadUrl 은 백엔드가 준 상대 경로다. apiFetch 를 그대로 써서 BASE_URL 적용을 그 경로에도
   * 물려받는다 — presign 이 로컬 저장소인지 S3인지는 여기서 갈리지 않는다.
   */
  upload: (uploadUrl: string, mime: string, blob: Blob) =>
    apiFetch<void>(uploadUrl, { method: 'PUT', body: blob, headers: { 'Content-Type': mime } }),

  confirm: (transactionId: number, storageKey: string, mime: string) =>
    apiFetch<Attachment>('/api/attachments/confirm', {
      method: 'POST',
      body: JSON.stringify({ transactionId, storageKey, mime }),
    }),

  remove: (id: number) => apiFetch<void>(`/api/attachments/${id}`, { method: 'DELETE' }),
};

/** presign → 업로드 → confirm 을 한 번에 끝낸다. 리사이즈는 호출부 책임이다 */
export async function uploadAttachment(transactionId: number, blob: Blob, mime: string): Promise<Attachment> {
  const presigned = await attachmentApi.presign(transactionId, mime);
  await attachmentApi.upload(presigned.uploadUrl, mime, blob);
  return attachmentApi.confirm(transactionId, presigned.storageKey, mime);
}
