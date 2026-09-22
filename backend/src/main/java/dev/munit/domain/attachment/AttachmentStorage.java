package dev.munit.domain.attachment;

import java.io.InputStream;
import java.time.Instant;

/**
 * 첨부 파일의 실제 저장소. Phase 1 기본 구현은 {@link LocalFileAttachmentStorage} — S3 는
 * 배포 환경에서 붙일 별도 구현이 필요하다(같은 인터페이스라 서비스·컨트롤러는 바뀌지 않는다).
 *
 * <p>진짜 S3라면 presign 이후 업로드 바이트가 우리 서버를 거치지 않는다. 그래서 {@link #exists}·
 * {@link #sizeOf} 로 "실제로 올라왔는지, 얼마나 큰지"를 저장소에게 다시 물어 확인한다 —
 * 클라이언트가 보낸 크기를 그대로 믿지 않는다.
 */
public interface AttachmentStorage {

    record PresignedUpload(String url, Instant expiresAt) {}

    /** 업로드용 URL. 클라이언트가 여기에 파일 바이트를 그대로 PUT 한다 */
    PresignedUpload presignUpload(String storageKey, String mime);

    /** 조회용 URL. 만료 시간이 짧으므로 응답할 때마다 새로 만든다 */
    String presignView(String storageKey);

    boolean exists(String storageKey);

    /** 실제로 저장된 바이트 수. 존재하지 않으면 예외 */
    long sizeOf(String storageKey);

    InputStream open(String storageKey);

    void delete(String storageKey);
}
