\set ON_ERROR_STOP off
\echo === 1. 가입 시 기본값 복제 ===
INSERT INTO users (email, password_hash) VALUES ('a@munit.dev', 'x') RETURNING id;
INSERT INTO users (email, password_hash) VALUES ('b@munit.dev', 'x') RETURNING id;

INSERT INTO categories (user_id, type, name, icon, color, sort_order, is_default)
SELECT u.id, t.type, t.name, t.icon, t.color, t.sort_order, TRUE
  FROM users u CROSS JOIN category_templates t;
INSERT INTO payment_methods (user_id, name, type, sort_order, is_default)
SELECT u.id, t.name, t.type, t.sort_order, TRUE
  FROM users u CROSS JOIN payment_method_templates t;
SELECT user_id, count(*) FROM categories GROUP BY 1 ORDER BY 1;

\echo === 2. 이메일 대소문자 중복 차단(실패 기대) ===
INSERT INTO users (email, password_hash) VALUES ('A@MUNIT.DEV', 'x');

\echo === 3. 같은 유형 내 카테고리 이름 중복 차단(실패 기대) ===
INSERT INTO categories (user_id, type, name) VALUES (1, 'EXPENSE', '식비');

\echo === 4. soft delete 후 같은 이름 재사용 허용(성공 기대) ===
UPDATE categories SET deleted_at = now() WHERE user_id = 1 AND type = 'EXPENSE' AND name = '교육';
INSERT INTO categories (user_id, type, name) VALUES (1, 'EXPENSE', '교육');

\echo === 5. 타 사용자 카테고리 참조 차단(실패 기대) ===
INSERT INTO transactions (user_id, type, amount, category_id, occurred_at)
SELECT 2, 'EXPENSE', 1000, c.id, now() FROM categories c WHERE c.user_id = 1 LIMIT 1;

\echo === 6. 0원/음수 차단(실패 기대) ===
INSERT INTO transactions (user_id, type, amount, category_id, occurred_at)
SELECT 1, 'EXPENSE', 0, c.id, now() FROM categories c WHERE c.user_id = 1 LIMIT 1;

\echo === 7. 정상 거래 저장 + is_recurring 생성 컬럼 ===
INSERT INTO transactions (user_id, type, amount, category_id, payment_method_id, occurred_at, memo)
SELECT 1, 'EXPENSE', 12500, c.id, p.id, '2026-09-10 12:30+09', '점심'
  FROM categories c, payment_methods p
 WHERE c.user_id = 1 AND c.type = 'EXPENSE' AND c.name = '식비' AND p.user_id = 1 AND p.type = 'CARD';
SELECT id, amount, is_recurring FROM transactions ORDER BY id;

\echo === 8. 고정 규칙 + 스케줄러 멱등성(2회차 삽입 무시 기대) ===
INSERT INTO recurring_rules (user_id, type, category_id, amount, frequency, repeat_day, start_date)
SELECT 1, 'EXPENSE', c.id, 55000, 'MONTHLY', 31, '2026-01-01'
  FROM categories c WHERE c.user_id = 1 AND c.type = 'EXPENSE' AND c.name = '주거·통신';

INSERT INTO transactions (user_id, type, amount, category_id, occurred_at, recurring_rule_id, recurring_occurrence_date)
SELECT r.user_id, r.type, r.amount, r.category_id, '2026-02-28 00:00+09', r.id, DATE '2026-02-28'
  FROM recurring_rules r WHERE r.id = 1
ON CONFLICT DO NOTHING;
INSERT INTO transactions (user_id, type, amount, category_id, occurred_at, recurring_rule_id, recurring_occurrence_date)
SELECT r.user_id, r.type, r.amount, r.category_id, '2026-02-28 00:00+09', r.id, DATE '2026-02-28'
  FROM recurring_rules r WHERE r.id = 1
ON CONFLICT DO NOTHING;
SELECT count(*) AS recurring_tx FROM transactions WHERE recurring_rule_id = 1;
SELECT id, is_recurring FROM transactions WHERE recurring_rule_id = 1;

\echo === 9. 삭제한 회차는 재생성되지 않음(0건 삽입 기대) ===
UPDATE transactions SET deleted_at = now() WHERE recurring_rule_id = 1;
INSERT INTO transactions (user_id, type, amount, category_id, occurred_at, recurring_rule_id, recurring_occurrence_date)
SELECT r.user_id, r.type, r.amount, r.category_id, '2026-02-28 00:00+09', r.id, DATE '2026-02-28'
  FROM recurring_rules r WHERE r.id = 1
ON CONFLICT DO NOTHING;

\echo === 10. 반복 규칙 repeat_day 정합성(실패 기대: WEEKLY에 31) ===
INSERT INTO recurring_rules (user_id, type, category_id, amount, frequency, repeat_day, start_date)
SELECT 1, 'EXPENSE', c.id, 1000, 'WEEKLY', 31, '2026-01-01'
  FROM categories c WHERE c.user_id = 1 LIMIT 1;

\echo === 11. 첨부 용량 상한(실패 기대: 11MB) ===
INSERT INTO attachments (user_id, transaction_id, storage_key, mime, size_bytes)
SELECT 1, id, 'u/1/tx/' || id || '/big.jpg', 'image/jpeg', 11534336
  FROM transactions WHERE memo = '점심';

\echo === 12. 첨부 정상 + 거래 hard delete 시 CASCADE ===
-- 앞선 실패 INSERT가 시퀀스를 소비하므로 id를 하드코딩하지 않고 조회해서 사용
CREATE TEMP TABLE _tx AS SELECT id FROM transactions WHERE memo = '점심';
INSERT INTO attachments (user_id, transaction_id, storage_key, mime, size_bytes)
SELECT 1, id, 'u/1/tx/' || id || '/a.jpg', 'image/jpeg', 524288 FROM _tx;
SELECT count(*) AS before_delete FROM attachments;
DELETE FROM transactions WHERE id IN (SELECT id FROM _tx);
SELECT count(*) AS after_hard_delete FROM attachments;

\echo === 13. updated_at 자동 갱신 ===
SELECT (updated_at > created_at) AS touched FROM categories WHERE user_id = 1 AND name = '교육' AND deleted_at IS NOT NULL;

\echo === 14. KST 일자 집계 ===
INSERT INTO transactions (user_id, type, amount, category_id, occurred_at)
SELECT 1, 'EXPENSE', 3000, c.id, '2026-09-10 23:30+09' FROM categories c
 WHERE c.user_id = 1 AND c.type = 'EXPENSE' AND c.name = '카페·간식';
SELECT (occurred_at AT TIME ZONE 'Asia/Seoul')::date AS day, sum(amount)
  FROM transactions WHERE user_id = 1 AND deleted_at IS NULL GROUP BY 1 ORDER BY 1;

\echo === 15~17. 리프레시 토큰 ===
INSERT INTO refresh_tokens (user_id, token_hash, family_id, expires_at)
VALUES (1, repeat('a',64), gen_random_uuid(), now() + interval '14 days');
\echo -- 해시 형식 위반(실패 기대)
INSERT INTO refresh_tokens (user_id, token_hash, family_id, expires_at)
VALUES (1, repeat('Z',64), gen_random_uuid(), now() + interval '14 days');
\echo -- 동일 해시 중복(실패 기대)
INSERT INTO refresh_tokens (user_id, token_hash, family_id, expires_at)
VALUES (1, repeat('a',64), gen_random_uuid(), now() + interval '14 days');
\echo -- 회전 + 재사용 탐지 시 family 일괄 폐기
UPDATE refresh_tokens SET used_at = now() WHERE token_hash = repeat('a',64);
INSERT INTO refresh_tokens (user_id, token_hash, family_id, parent_id, expires_at)
SELECT user_id, repeat('b',64), family_id, id, now() + interval '14 days'
  FROM refresh_tokens WHERE token_hash = repeat('a',64);
UPDATE refresh_tokens SET revoked_at = now()
 WHERE family_id = (SELECT family_id FROM refresh_tokens WHERE token_hash = repeat('a',64));
SELECT id, parent_id, used_at IS NOT NULL AS used, revoked_at IS NOT NULL AS revoked
  FROM refresh_tokens ORDER BY id;
