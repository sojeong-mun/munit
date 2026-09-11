-- ddl-auto: validate 대응. Hibernate는 String을 varchar로 기대하므로 bpchar(CHAR)·inet 컬럼에서 검증이 실패한다.
-- 세 컬럼 모두 CHAR의 blank padding·inet의 연산 기능이 필요 없어 varchar로 정렬한다. CHECK 제약은 그대로 유지.

ALTER TABLE categories     ALTER COLUMN color      TYPE VARCHAR(7);
ALTER TABLE refresh_tokens ALTER COLUMN token_hash TYPE VARCHAR(64);
ALTER TABLE refresh_tokens ALTER COLUMN client_ip  TYPE VARCHAR(45);

ALTER TABLE category_templates ALTER COLUMN color TYPE VARCHAR(7);
