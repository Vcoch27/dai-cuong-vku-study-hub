"""Screen a Vietnamese MCQ bank for accidental clues. Flags need human review."""
import json
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

CUES = re.compile(r'\b(?:chỉ(?! (?:đạo|tiêu|ra|huy))|tuyệt đối|duy nhất|hoàn toàn|mọi|luôn luôn)\b')
NEG = re.compile(r'\b(?:không|chưa|tách rời|thu hẹp|giảm|bỏ qua|loại bỏ|xóa bỏ|ngăn cản|hạn chế|thay thế)\b')
STOP = set('và là với cho được của trong về có một các những theo để thì như khi từ đến nào gì'.split())


def words(text):
    return set(re.findall(r'\w+', text.casefold())) - STOP


def inspect(q):
    choices = [' '.join(s.casefold().split()) for s in q['choices']]
    k = q['answer']
    if len(choices) < 2 or len(set(choices)) != len(choices) or not all(choices):
        raise ValueError(f"Phương án trống hoặc lặp ở {q['id']}")
    if type(k) is not int or not 0 <= k < len(choices):
        raise ValueError(f"Khóa ngoài phạm vi ở {q['id']}")
    flags = []
    lengths = list(map(len, choices))
    if max(lengths) > 1.8 * min(lengths):
        flags.append('chênh độ dài')
    if any(CUES.search(s) for i,s in enumerate(choices) if i != k):
        flags.append('từ tuyệt đối')
    negative = [bool(NEG.search(s)) for s in choices]
    if all(v != negative[k] for i,v in enumerate(negative) if i != k):
        flags.append('khác dấu hiệu phủ định')
    tokens = [words(s) for s in choices]
    frequency = Counter(w for group in tokens for w in group)
    unique = {w for w in words(q['question']) if frequency[w] == 1}
    overlaps = [len(group & unique) for group in tokens]
    if overlaps[k] >= 2 + max(v for i,v in enumerate(overlaps) if i != k):
        flags.append('lặp từ câu dẫn')
    return flags, [int(lengths[k] == f(lengths))/lengths.count(f(lengths)) for f in (max,min)]


def audit(items):
    groups = defaultdict(list)
    seen = set()
    for q in items:
        if q.get('kind','mcq') != 'mcq':
            continue
        if q['id'] in seen:
            raise ValueError(q['id'])
        seen.add(q['id'])
        flags, rates = inspect(q)
        if flags:
            print(q['id'], ', '.join(flags))
        groups[q.get('chapter','chung')].append(rates)
    if not seen:
        raise ValueError('Không có câu trắc nghiệm')
    for chapter, sample in groups.items():
        a,b = [100*sum(col)/len(sample) for col in zip(*sample)]
        print(f'Chương {chapter} · {len(sample)} câu · chọn dài nhất {a:.2f}% · ngắn nhất {b:.2f}%')


if __name__ == '__main__':
    data = json.loads(Path(sys.argv[1]).read_text(encoding='utf-8-sig'))
    audit(data['questions'] if isinstance(data,dict) else data)
