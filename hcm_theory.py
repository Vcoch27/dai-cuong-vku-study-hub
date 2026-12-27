"""Publish the annotated revision without renumbering the original slide questions."""
import json
import random
import re
from collections import defaultdict
from pathlib import Path

from hcm_slide_sources import attach

INPUT = Path(__file__).parent / 'content' / 'hcm'

# Fixed by new question number. Editing a stem must never move its saved key.
KEYS = {
    1: 'DBBA',
    2: 'AAAABDBBCBCBCADDDCCACBCCDABBBCBCCDABABAABDACBBCBC',
    3: 'ADDCCBDABBDCCDDBDD',
    4: 'ADDCBBBBABCDCCADCBBADAAADCAA',
    5: 'CBDDDDDACADCACDDAB',
    6: 'BBCCCCACCAACBBC',
}
PARTY = {'title': 'Tư liệu Văn kiện Đảng', 'url': 'https://tulieuvankien.dangcongsan.vn/upload/3000006/20251024/8e010f707c7466651dd9f6e01f36e88fTai_lieu_nghien_cuu_phuc_vu_trien_khai_CT05_khoa_XII.pdf#page=6'}
MUSEUM = {'title': 'Bảo tàng Hồ Chí Minh', 'url': 'https://baotanghochiminh.vn/khong-the-phu-nhan-gia-tri-suc-song-tu-tuong-ho-chi-minh.htm'}
FRONT = {'title': 'Ủy ban Trung ương MTTQ Việt Nam', 'url': 'https://mattran.org.vn/gioi-thieu-tong-quan/lich-su-mat-tran-dan-toc-thong-nhat-27231.html'}
REFERENCES = {
    'hcm-c1-n001': PARTY, 'hcm-c1-n002': PARTY,
    'hcm-c2-n038': MUSEUM, 'hcm-c2-n039': MUSEUM,
    'hcm-c5-n011': FRONT, 'hcm-c5-n014': FRONT,
}
# Each digit is a quota for A, B, C or D within a chapter, in that order.
# First nine tests cover a chapter or chapter pair. The last three mix all six.
BLUEPRINTS = [
    {1: '1111', 2: '7766'}, {1: '1111', 2: '6776'}, {1: '1111', 2: '6677'},
    {3: '7788'}, {3: '8877'}, {4: '7788'}, {4: '8877'},
    {5: '7788'}, {6: '8778'},
    {1: '1100', 2: '1111', 3: '1111', 4: '2211', 5: '2222', 6: '1122'},
    {1: '1001', 2: '1111', 3: '1111', 4: '2121', 5: '2222', 6: '1221'},
    {1: '0110', 2: '1111', 3: '1111', 4: '1212', 5: '2222', 6: '2112'},
]


def exam_forms(questions, chapters):
    groups = defaultdict(list)
    for q in questions:
        groups[q['chapter'], q['answer']].append(q['id'])
    rng = random.Random('hcm-theory-1')
    for group in groups.values():
        rng.shuffle(group)
    titles = {c['id']: c['title'] for c in chapters}
    for number, plan in enumerate(BLUEPRINTS, 1):
        ids = [groups[c, answer].pop() for c, quotas in plan.items()
               for answer, count in enumerate(quotas) for _ in range(int(count))]
        rng.shuffle(ids)
        if len(plan) == 6:
            title, focus = 'Tổng hợp 6 chương', 'Từ khái niệm, quá trình hình thành đến đạo đức và xây dựng con người'
        elif len(plan) == 2:
            title, focus = 'Chương 1–2', 'Khái niệm, cơ sở và các giai đoạn hình thành, phát triển tư tưởng'
        else:
            chapter = next(iter(plan))
            title, focus = f'Chương {chapter}', titles[chapter]
        yield {'id': f'hcm-theory-1-{number:02}', 'title': f'Đề {number:02} · {title}',
               'focus': focus, 'durationSeconds': 900, 'questionIds': ids}
    assert not any(groups.values())


def retained_pages():
    keep = json.loads((INPUT / 'theory-keep.json').read_text(encoding='utf-8'))
    selected = {}
    for chapter, pages in keep.items():
        for page, spans in pages.items():
            for span in spans.split():
                ends = list(map(int, span.split('-')))
                for number in range(ends[0], ends[-1] + 1):
                    qid = f'hcm-c{chapter}-q{number:03}'
                    assert qid not in selected, qid
                    selected[qid] = int(page)
    return selected


def additions(data):
    sections = {s['id']: s for s in data['studySections']}
    for row in (INPUT / 'theory-questions.txt').read_text(encoding='utf-8').splitlines():
        if not row or row.startswith('#'):
            continue
        qid, page, slide, stem, key, *choices, explanation = row.split('|')
        chapter, number = map(int, re.fullmatch(r'hcm-c([1-6])-n(\d{3})', qid).groups())
        answer = 'ABCD'.index(KEYS[chapter][number - 1])
        random.Random(qid).shuffle(choices)
        choices.insert(answer, key)
        source = {'kind': 'text', 'theoryPage': int(page), 'label': f'Lý thuyết · trang {page}'}
        if qid in REFERENCES:
            source['reference'] = REFERENCES[qid]
        q = {'id': qid, 'chapter': chapter, 'question': stem, 'answer': answer, 'choices': choices,
             'explanation': explanation, 'source': source, 'type': 'ôn trọng tâm', 'difficulty': 'phân biệt'}
        if int(slide):
            section = sections[f'hcm-c{chapter}-p{int(slide):02}']
            source.update(sectionId=section['id'], evidence=section['text'])
            review = {'status': 'context', 'refs': [(chapter, int(slide))],
                      'reason': 'Dùng slide để xem bối cảnh của ý trong bản lý thuyết.'}
        else:
            source.update(sectionId=f'theory-{page}', evidence=data['theoryNotes'][page])
            review = {'status': 'none', 'refs': [], 'reason': 'Câu hỏi bổ sung từ bản lý thuyết.'}
        attach(q, review, data['slidePages'])
        yield q


def apply_theory(data):
    data['theoryNotes'] = json.loads((INPUT / 'theory-notes.json').read_text(encoding='utf-8'))
    pages = retained_pages()
    kept = [q for q in data['questions'] if q['id'] in pages]
    assert len(kept) == len(pages) == 228
    for q in kept:
        q['source']['theoryPage'] = pages[q['id']]
    questions = kept + list(additions(data))
    questions.sort(key=lambda q: (q['chapter'], q['source']['theoryPage']))
    data.update(practiceEdition='theory-1', questions=questions,
                examForms=list(exam_forms(questions, data['chapters'])))
