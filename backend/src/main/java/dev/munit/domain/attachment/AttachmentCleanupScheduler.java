package dev.munit.domain.attachment;

import dev.munit.config.MunitProperties;
import java.time.Instant;
import java.util.List;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * presign 만 받고 confirm 이 오지 않은 업로드는 attachments 테이블에 행이 없어 정상 삭제 경로를
 * 타지 않는다 — 디스크에 그대로 남는다(코드 리뷰 Warning #3, 2026-09-22).
 * presign 유효기간이 지나고도 한참 지난 파일만 지운다 — 업로드 도중인 파일을 건드리지 않기 위해서다.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class AttachmentCleanupScheduler {

    private final LocalFileAttachmentStorage localStorage;
    private final AttachmentRepository attachmentRepository;
    private final MunitProperties properties;

    @Scheduled(cron = "0 0 3 * * *", zone = "${munit.timezone}")
    public void cleanupOrphanUploads() {
        Instant cutoff = Instant.now().minus(properties.storage().presignTtl().multipliedBy(24));
        List<String> candidates = localStorage.listStorageKeysOlderThan(cutoff);
        int deleted = 0;
        for (String storageKey : candidates) {
            if (!attachmentRepository.existsByStorageKey(storageKey)) {
                localStorage.delete(storageKey);
                deleted++;
            }
        }
        if (deleted > 0) {
            log.info("첨부 고아 업로드 정리: {}건 삭제", deleted);
        }
    }
}
