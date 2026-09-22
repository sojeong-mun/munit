# 코드 리뷰 결과

**대상**: 2026-09-22 main에 머지된 전체 작업 (PR #22~#31, 커밋 범위 `a9be7e0..main`, 98개 파일)
**포함 기능**: R1 주간 보기 · A1→R1 조건 전달 · 주 일요일 시작 통일 · 좁은 화면 필터 접기 · 카테고리 순서 변경 · 카테고리 아이콘 편집 · 사진 첨부(백엔드+프론트) · 카테고리 동시성 수정 · 라우트 lazy 분리 · 마스코트 비속어 필터 · ListItem 좁은 화면 버그 수정
**요약**: 기능 단위가 크고 다양했지만 회귀를 일으키는 치명적 결함은 없었다. 가장 무거운 신규 기능인 사진 첨부(로컬 파일시스템 기반)에서 동시성·예외 처리·자원 정리 쪽에 Warning급 이슈가 몰려 있었고, 전부 이번 브랜치(`fix/code-review-warnings`)에서 수정·검증했다.

---

### 🔴 Critical
없음.

### 🟡 Warning — 6건 전부 수정 완료 (`fix/code-review-warnings`)

#### 1. 첨부 3장 제한이 카운트만으로 검사돼 동시 업로드 시 경쟁 상태
- 위치: [AttachmentService.java:150](../../backend/src/main/java/dev/munit/domain/attachment/AttachmentService.java#L150) (`requireUnderLimit`)
- 문제: `presign`·`confirm` 모두 `countByTransactionIdAndDeletedAtIsNull`로만 3장 제한을 확인했다. 같은 거래에 두 장을 거의 동시에 올리면 둘 다 "2장 있음"을 보고 통과해 4장이 될 수 있다 — 이미 고친 카테고리 유형별 최소 1개 검증([CategoryRepository.lockActiveByUserIdAndType](../../backend/src/main/java/dev/munit/domain/category/CategoryRepository.java))과 같은 종류의 check-then-insert 경쟁 상태.
- ✅ **수정**: [AttachmentRepository.java:26](../../backend/src/main/java/dev/munit/domain/attachment/AttachmentRepository.java#L26)에 `@Lock(PESSIMISTIC_WRITE)` 조회(`lockActiveByTransactionId`) 추가, `requireUnderLimit`과 `confirm`의 `sortOrder` 계산이 이 잠금을 쓰도록 교체. `presign()`이 `readOnly` 트랜잭션이면 PostgreSQL이 `SELECT FOR UPDATE`를 거부해 `@Transactional`로 함께 변경했다([AttachmentService.java:44](../../backend/src/main/java/dev/munit/domain/attachment/AttachmentService.java#L44)).

#### 2. `ImageDimensionReader`가 손상된 이미지에서 예외를 그대로 던짐
- 위치: [ImageDimensionReader.java:35](../../backend/src/main/java/dev/munit/domain/attachment/ImageDimensionReader.java#L35)
- 문제: 클래스 주석은 "못 읽으면 빈 값"이라 적어 놓고, 실제로는 `IOException`을 `UncheckedIOException`으로 감싸 던져 mime은 맞지만 헤더가 손상된 파일이 오면 `confirm` 전체가 500으로 죽었다. width·height는 nullable이라 원래 의도대로면 저장을 막을 이유가 없었다.
- ✅ **수정**: `reader.setInput`/`getWidth` 주변에서 `IOException`을 잡아 `Optional.empty()`로 폴백하도록 변경, 바깥 catch도 동일하게 정리.

#### 3. `local-upload`에 디스크 쓰기 전 크기 상한이 없고, 버려진 업로드가 정리되지 않음
- 위치: [LocalFileAttachmentStorage.java:96](../../backend/src/main/java/dev/munit/domain/attachment/LocalFileAttachmentStorage.java#L96) (`write`), [AttachmentController.java:75](../../backend/src/main/java/dev/munit/domain/attachment/AttachmentController.java#L75) (`uploadLocal`)
- 문제: `confirm()`의 사후 크기 검증은 이미 파일을 전부 디스크에 쓴 뒤라 늦다. 컨트롤러가 `@RequestBody byte[] body`로 받아 스프링이 요청 본문 전체를 먼저 메모리에 올린 뒤 그대로 `Files.copy`로 썼다 — 크기 제한이 어느 layer에도 없었다. 또한 presign만 받고 confirm이 안 온 업로드는 attachments 테이블에 행이 없어 정상 삭제 경로(`AttachmentService.delete`)를 타지 않고 디스크에 영구히 남는다.
- ✅ **수정**:
  - 컨트롤러가 `HttpServletRequest.getInputStream()`을 그대로 넘기고, `write()`가 스트리밍하며 `attachmentMaxBytes`를 넘는 순간 중단·삭제하도록 변경(핸들을 닫은 뒤 지워 윈도우 파일 잠금 문제를 피함).
  - `AttachmentRepository.existsByStorageKey` + `LocalFileAttachmentStorage.listStorageKeysOlderThan` + 신규 `AttachmentCleanupScheduler`(매일 03:00, presign 유효기간의 24배보다 오래됐고 DB에 행이 없는 파일만 삭제)를 추가해 고아 업로드를 자동 정리.
  - 회귀: `AttachmentApiTest.rejectsOversizedUpload`가 "confirm이 거절"을 기대하던 걸 "업로드 자체가 거절"로 갱신, `LocalFileAttachmentStorageTest`의 `MunitProperties` 픽스처에 `limits`가 `null`이라 `write()`가 NPE 나던 것도 함께 고쳤다(수정 전 실행에서 실제로 재현·확인함).

#### 4. `RecordSheet.addPhotoFiles`가 mime 거절과 개수 초과가 동시에 나면 개수 초과 메시지를 숨김
- 위치: [RecordSheet.tsx:269](../../frontend/src/components/record/RecordSheet.tsx#L269)
- 문제: `if (rejectedMime > 0) {...} else if (overLimit) {...}` 구조라 mime이 안 맞는 파일과 초과분 파일이 같은 선택에 섞이면 "장수 초과" 메시지는 절대 뜨지 않았다.
- ✅ **수정**: 두 조건을 `else if`가 아니라 독립적으로 검사해 해당하는 메시지를 모두 모아 `' · '`로 이어 보여주도록 변경.

#### 5. 가계부 저장은 성공했는데 사진 업로드만 실패해도 일반 실패 메시지만 노출
- 위치: [RecordSheet.tsx:259](../../frontend/src/components/record/RecordSheet.tsx#L259) (`save.onError`)
- 문제: `mutationFn`은 가계부 저장 → 사진 업로드 순서로 실행되는데, 사진 업로드 단계에서 실패해도 `onError`는 항상 "저장하지 못했어요"류 메시지만 보여줘 사용자가 이미 저장된 가계부를 다시 만들려고 시도할 위험이 있었다.
- ✅ **수정**: `ledgerSavedIdRef`(useRef — `onError` 클로저가 오래된 렌더를 참조할 수 있어 state 대신 ref로 즉시 읽음)에 가계부 저장 직후 id를 기록, `onError`에서 이 값이 있으면 "가계부는 저장됐지만 사진 업로드에 실패했어요. 다시 저장해서 이어서 올려주세요"로 분기.

#### 6. `PhotoAttach`의 `labelId`가 하드코딩돼 여러 인스턴스가 뜨면 접근성 속성이 충돌
- 위치: [PhotoAttach.tsx:45](../../frontend/src/components/record/PhotoAttach.tsx#L45)
- 문제: `const labelId = 'photo-attach-label'` 고정값이라 같은 컴포넌트가 두 번 이상 마운트되면 `aria-labelledby`가 중복 id를 가리키게 된다.
- ✅ **수정**: `useId()`로 교체(같은 파일 안 `ConditionBar` 등 기존 컴포넌트가 이미 쓰던 패턴과 통일).

### 🟢 Suggestion — 3건 확인, 미수정(요청 범위 아님)

> 원본 리뷰에는 Suggestion이 4건으로 집계돼 있었으나, 이 문서를 작성하는 시점에 세션 압축(컨텍스트 요약)으로 4번째 항목의 구체 내용이 유실됐다. 아래 3건만 내용을 확인할 수 있어 그대로 옮긴다 — **불확실한 부분을 추측으로 채우지 않는다.** 4번째 항목이 필요하면 `git diff a9be7e0..main`을 대상으로 재리뷰를 요청할 것.

#### 1. `categoryIconMaps.ts`의 `icon in table`이 `Object.prototype` 상속 속성과 매칭될 수 있음
- 위치: `frontend/src/features/category/categoryIconMaps.ts`
- 문제: `in` 연산자는 프로토타입 체인도 본다. 실제로는 "기타" 폴백으로 떨어져 해가 없지만, 의도를 명확히 하려면 `Object.hasOwn()`이 낫다.
- 수정 방향: `icon in table` → `Object.hasOwn(table, icon)`.

#### 2. `TransactionService.java`의 import 순서 회귀
- 위치: `backend/src/main/java/dev/munit/domain/transaction/TransactionService.java`
- 문제: 사진 첨부 연동을 더하며 `ErrorCode` import가 새 `attachment` import 뒤로 밀려 기존 알파벳 순서 컨벤션이 깨졌다.
- 수정 방향: import 정렬(IDE 자동 정렬 또는 checkstyle 임포트 규칙 적용).

#### 3. `features/attachment/api.ts`의 `upload()`가 사전 서명 URL에도 `Authorization` 헤더를 실어 보냄
- 위치: `frontend/src/features/attachment/api.ts`
- 문제: 로컬 저장소 구현에서는 무해하지만(우리 서버 자신이 받으므로), 나중에 S3로 옮기면 버킷 프리사인드 URL에 우리 서비스의 JWT를 실어 보내는 셈이 된다.
- 수정 방향: S3 전환 시점에 `presignUpload` 응답에 따라 헤더를 붙일지 분기하거나, 아예 `apiFetch`를 거치지 않고 순수 `fetch`로 업로드하도록 분리. **확인 필요** — S3 마이그레이션이 실제 일정에 잡히면 그때 함께 처리.

---

### 요약 테이블
| 심각도 | 개수 | 주요 이슈 |
|---|---|---|
| 🔴 Critical | 0 | — |
| 🟡 Warning | 6 (전부 수정) | 첨부 3장 제한 경쟁 상태, 이미지 헤더 파싱 예외 전파, 업로드 크기 무제한·고아 파일, 프론트 에러 메시지 두 건, `labelId` 미고유화 |
| 🟢 Suggestion | 3 확인 (미수정, 4번째 유실) | `in` 연산자, import 순서, 프리사인드 URL 헤더 |

### 회귀 확인 포인트
- 사진 첨부 전체 흐름(presign → PUT 업로드 → confirm → 조회 → 삭제)을 `AttachmentApiTest`로 재확인 — Warning #1·#3 수정으로 `presign()`의 트랜잭션 속성과 `local-upload`의 요청 처리 방식이 바뀌었다.
- `RecordSheet`에서 사진 mime 오류 + 3장 초과를 동시에 유발해 두 메시지가 함께 뜨는지 수동 확인(자동 테스트 없음).
- 가계부 저장 후 사진 업로드만 의도적으로 실패시켜(예: 네트워크 차단) 부분 실패 메시지가 뜨는지는 자동화하지 않음 — 수동 확인 필요.
- `AttachmentCleanupScheduler`는 매일 03:00에 실행되는 신규 스케줄러 — 운영 배포 전 `munit.timezone` 설정과 실제 크론 동작을 한 번은 로그로 확인할 것.

### 검증
- `cd backend && ./gradlew compileJava compileTestJava` — 통과
- `cd backend && ./gradlew test` — 전체 통과 (최초 실행에서 `AttachmentApiTest.rejectsOversizedUpload`·`LocalFileAttachmentStorageTest` 2건 실패를 실제로 재현한 뒤 테스트·픽스처를 수정해 재통과 확인)
- `cd frontend && npx tsc --noEmit` — 통과
- `cd frontend && npx vite build` — 통과 (기존부터 있던 500KB 청크 경고는 이번 변경과 무관)
- 브라우저: `PhotoAttach`가 `useId()` 적용 후 정상 렌더, 콘솔 에러 없음(기존에 있던 만료 토큰 401은 이번 변경과 무관)
