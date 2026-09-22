/**
 * 업로드 전 클라이언트 리사이즈·압축(F1 설계서 §4-1). 원본이 10MB 를 넘나드는 휴대폰 사진도
 * 짧은 변 기준이 아니라 **긴 변을 1600px 로 눌러** 대부분 수백 KB 대로 줄인다.
 * 출력은 항상 JPEG 로 통일한다 — PNG 는 무손실이라 사진에는 과한 용량을 쓴다.
 */
const MAX_DIMENSION = 1600;
const JPEG_QUALITY = 0.82;
export const RESIZED_MIME = 'image/jpeg';

export async function resizeImage(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, MAX_DIMENSION / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('이미지를 처리할 수 없어요');
    }
    ctx.drawImage(bitmap, 0, 0, width, height);

    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error('사진을 압축하지 못했어요'))),
        RESIZED_MIME,
        JPEG_QUALITY,
      );
    });
  } finally {
    bitmap.close();
  }
}
