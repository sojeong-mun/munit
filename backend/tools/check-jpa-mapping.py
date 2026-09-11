import re, os, subprocess, json

SRC = "/home/claude/munit/src/main/java/dev/munit"
BASE_COLS = {"created_at", "updated_at", "deleted_at"}

def camel_to_snake(s):
    return re.sub(r'(?<!^)(?=[A-Z])', '_', s).lower()

entities = {}
for root, _, files in os.walk(SRC):
    for f in files:
        if not f.endswith(".java"):
            continue
        path = os.path.join(root, f)
        text = open(path, encoding="utf-8").read()
        m = re.search(r'@Table\(name\s*=\s*"([^"]+)"\)', text)
        if not m:
            continue
        table = m.group(1)
        extends_base = "extends BaseEntity" in text
        cols = set(BASE_COLS) if extends_base else set()
        lines = text.split("\n")
        pending = []
        for line in lines:
            st = line.strip()
            if st.startswith("@"):
                pending.append(st)
                continue
            fm = re.match(r'private\s+(?:final\s+)?[\w<>,.\[\]]+\s+(\w+)\s*;', st)
            if fm:
                ann = " ".join(pending)
                if "@Transient" in ann:
                    pending = []
                    continue
                nm = re.search(r'@Column\([^)]*name\s*=\s*"([^"]+)"', ann)
                cols.add(nm.group(1) if nm else camel_to_snake(fm.group(1)))
            if st and not st.startswith("@"):
                pending = []
        entities[table] = sorted(cols)

sql = "SELECT table_name, column_name FROM information_schema.columns WHERE table_schema='public' ORDER BY 1,2;"
out = subprocess.run(
    ["su", "postgres", "-c",
     f"/usr/lib/postgresql/16/bin/psql -h /tmp/pgrun -p 5433 -d munit -tAF'|' -c \"{sql}\""],
    capture_output=True, text=True).stdout

db = {}
for line in out.strip().split("\n"):
    if "|" not in line:
        continue
    t, c = line.split("|")
    db.setdefault(t, set()).add(c)

ok = True
for table in sorted(entities):
    ent = set(entities[table])
    dbc = db.get(table)
    if dbc is None:
        print(f"[MISSING TABLE] {table}")
        ok = False
        continue
    missing = ent - dbc
    extra = dbc - ent
    if missing:
        print(f"[엔티티에만 존재 → 검증 실패] {table}: {sorted(missing)}")
        ok = False
    if extra:
        print(f"[DB에만 존재 → 매핑 누락] {table}: {sorted(extra)}")
        ok = False
    if not missing and not extra:
        print(f"OK {table} ({len(ent)} cols)")

unmapped = set(db) - set(entities)
if unmapped:
    print(f"[엔티티 없는 테이블] {sorted(unmapped)}")
print("\n결과:", "전체 일치" if ok else "불일치 있음")
