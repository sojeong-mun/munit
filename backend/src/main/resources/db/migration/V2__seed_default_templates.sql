-- 아이콘명은 lucide-react 기준

INSERT INTO category_templates (type, name, icon, color, sort_order) VALUES
    ('EXPENSE', '식비',        'utensils',        '#F97316',  1),
    ('EXPENSE', '카페·간식',   'coffee',          '#A16207',  2),
    ('EXPENSE', '교통',        'bus',             '#0EA5E9',  3),
    ('EXPENSE', '주거·통신',   'house',           '#6366F1',  4),
    ('EXPENSE', '생활용품',    'package',         '#14B8A6',  5),
    ('EXPENSE', '의료·건강',   'heart-pulse',     '#EF4444',  6),
    ('EXPENSE', '문화·여가',   'film',            '#8B5CF6',  7),
    ('EXPENSE', '쇼핑·의류',   'shirt',           '#EC4899',  8),
    ('EXPENSE', '교육',        'book-open',       '#22C55E',  9),
    ('EXPENSE', '경조사·선물', 'gift',            '#F59E0B', 10),
    ('EXPENSE', '기타',        'ellipsis',        '#64748B', 11);

INSERT INTO category_templates (type, name, icon, color, sort_order) VALUES
    ('INCOME',  '급여',        'wallet',          '#22C55E',  1),
    ('INCOME',  '용돈',        'hand-coins',      '#84CC16',  2),
    ('INCOME',  '부수입',      'briefcase',       '#0EA5E9',  3),
    ('INCOME',  '이자·배당',   'trending-up',     '#6366F1',  4),
    ('INCOME',  '기타',        'ellipsis',        '#64748B',  5);

INSERT INTO payment_method_templates (name, type, sort_order) VALUES
    ('현금',   'CASH',    1),
    ('카드',   'CARD',    2),
    ('계좌',   'ACCOUNT', 3);
