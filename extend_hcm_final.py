"""Compile the reviewed final exam. Position, unlike printed number, is unique."""
import json
from pathlib import Path
from urllib.parse import urlparse

SET = 'final-exam'
TITLE = 'Trắc nghiệm cuối kỳ'
SOURCE = Path(__file__).parent / 'content/hcm-bank/final-exam.txt'


def extend(data):
    rows = SOURCE.read_text(encoding='utf-8').splitlines()
    assert len(rows) == 193
    _append(data, SET, TITLE, rows)
    mock = json.loads(SOURCE.with_name('mock-final-1.json').read_text(encoding='utf-8'))
    assert [q['number'] for q in mock] == list(range(1, 51))
    _append(data, 'mock-final-1', 'Đề thi thử cuối kỳ 1', mock, mock_exam=True)


def _append(data, set_id, title, rows, mock_exam=False):
    by_id = {q['id']: q for q in data['questions']}
    for pos, line in enumerate(rows, 1):
        if mock_exam:
            page, number, key, duplicate, pages, stem, options, reason = (
                line[k] for k in ('page','number','key','duplicate','pages','stem','choices','reason'))
            uid = f'bank-mock1-{pos:03}'
        else:
            page, number, key, duplicate, pages, stem, *options, reason = line.split('|')
            uid = f'bank-final-{pos:03}'
        parent = f'bank-final-{int(duplicate):03}' if duplicate.isdigit() else 'bank-' + duplicate
        canonical = uid if duplicate == '-' else parent
        status = 'none' if pages == '-' else 'context' if pages.startswith('~') else 'direct'
        refs = [] if pages == '-' else [tuple(map(int, ref.split('.'))) for ref in pages.lstrip('~').split(',')]
        answer = None if key == '?' else 'ABCDE'.index(key)
        assert 3 <= len(options) <= 5 and (answer is None or answer < len(options))
        record = dict(id=uid, setId=set_id, setTitle=title, subgroup='pdf', number=int(number),
                      page=int(page), question=stem, choices=options, notes=[])
        if mock_exam:
            record.update(question=line.get('originalStem', stem), choices=line.get('originalChoices', options))
            if pos <= 26:
                record['notes'].append('Ký hiệu trong PDF: ' + chr(64+pos))
        data['sourceMap'][uid] = canonical
        data['sourceOrder'][uid] = len(data['sourceOrder'])
        if canonical != uid:
            original = by_id[canonical]
            assert not original.get('duplicateOf') and original['kind'] == 'mcq' and answer is not None
            original['occurrences'].append(record)
            if set_id not in original['setIds']:
                original['setIds'].append(set_id)
                original['groupIds'].append(set_id+'-pdf')
        source = dict(kind='bank', label=f'{title} · Câu {number} · Trang {page}',
                      evidence='\n'.join([stem]+options), references=[])
        if mock_exam and (url := line.get('url')):
            source['references'].append(dict(title='Tham khảo · '+urlparse(url).hostname, url=url))
        item = dict(id=uid, finalExam=True, originalNumber=int(number), chapter=0,
                    duplicateOf=canonical if uid != canonical else None,
                    question=stem, choices=options, answer=answer, explanation=reason,
                    kind='pending' if answer is None else 'mcq', keyOrigin='reviewed',
                    generatedDistractors=False, setIds=[set_id], groupIds=[set_id+'-pdf'],
                    occurrences=[record], source=source,
                    editorialNote='Câu này cần đối chiếu thêm, không tính điểm.' if answer is None else '',
                    _slideReview=dict(status=status, refs=refs, reason=reason))
        if mock_exam:
            item.update(mockExam=True, editorialNote='Đề Studocu AI đã được sửa lỗi chữ và hiệu đính. Đáp án luyện tập do biên tập chọn.')
        data['questions'].append(item)
        by_id[uid] = item
    data['sets'].append(dict(id=set_id, title=title, period='final',
                             description='Studocu · 50 câu theo thứ tự PDF' if mock_exam else 'Theo thứ tự PDF · Chương 1–6',
                             rawCount=len(rows), uniqueCount=len(rows), preservePositions=True, groups=[]))
    unique = [q for q in data['questions'] if not q.get('duplicateOf')]
    count = len(data['sourceMap'])
    data['statistics'].update(sourceOccurrences=count, uniqueItems=len(unique),
                              displayItems=len(data['questions']), duplicateOccurrencesRemoved=count-len(unique),
                              gradable=sum(q['kind']=='mcq' for q in unique),
                              pending=sum(q['kind']=='pending' for q in unique))
