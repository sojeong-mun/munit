import { afterEach, describe, expect, it, vi } from 'vitest';
import { resizeImage } from './resizeImage';

/** jsdom 은 이미지 디코드·canvas 를 못 한다. 크기 계산·JPEG 고정만 스텁으로 확인한다 */
function stub(width: number, height: number) {
  const close = vi.fn();
  vi.stubGlobal(
    'createImageBitmap',
    vi.fn(async () => ({ width, height, close })),
  );

  const drawImage = vi.fn();
  const toBlob = vi.fn((cb: BlobCallback, type?: string) => cb(new Blob(['x'], { type })));
  const original = document.createElement.bind(document);
  vi.spyOn(document, 'createElement').mockImplementation(((tag: string) => {
    if (tag !== 'canvas') return original(tag);
    return {
      width: 0,
      height: 0,
      getContext: () => ({ drawImage }),
      toBlob,
    } as unknown as HTMLCanvasElement;
  }) as typeof document.createElement);

  return { close, drawImage, toBlob };
}

describe('resizeImage', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('긴 변이 1600px 을 넘으면 비율을 지켜 줄인다', async () => {
    const { drawImage } = stub(3200, 1600);

    await resizeImage(new File([], 'a.jpg', { type: 'image/jpeg' }));

    expect(drawImage.mock.calls[0].slice(1)).toEqual([0, 0, 1600, 800]);
  });

  it('이미 1600px 이하면 그대로 둔다(확대하지 않는다)', async () => {
    const { drawImage } = stub(800, 600);

    await resizeImage(new File([], 'a.jpg', { type: 'image/jpeg' }));

    expect(drawImage.mock.calls[0].slice(1)).toEqual([0, 0, 800, 600]);
  });

  it('출력은 항상 image/jpeg 다', async () => {
    const { toBlob } = stub(100, 100);

    const blob = await resizeImage(new File([], 'a.png', { type: 'image/png' }));

    expect(toBlob.mock.calls[0][1]).toBe('image/jpeg');
    expect(blob.type).toBe('image/jpeg');
  });

  it('비트맵을 다 쓰면 닫는다(메모리 누수 방지)', async () => {
    const { close } = stub(100, 100);

    await resizeImage(new File([], 'a.jpg', { type: 'image/jpeg' }));

    expect(close).toHaveBeenCalledTimes(1);
  });
});
