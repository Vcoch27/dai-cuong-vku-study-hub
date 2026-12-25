"""Compile the reviewed final exam. Position, unlike printed number, is unique."""
from pathlib import Path

SET = 'final-exam'
TITLE = 'Trắc nghiệm cuối kỳ'
SOURCE = Path(__file__).parent / 'content/hcm-bank/final-exam.txt'


def extend(data):
    rows = SOURCE.read_text(encoding='utf-8').splitlines()
    assert len(rows) == 193
    by_id = {q['id']: q for q in data['questions']}
    for pos, line in enumerate(rows, 1):
        page, number, key, duplicate, pages, stem, *options, reason = line.split('|')
        uid = f'bank-final-{pos:03}'
        parent = f'bank-final-{int(duplicate):03}' if duplicate.isdigit() else 'bank-' + duplicate
        canonical = uid if duplicate == '-' else parent
        status = 'none' if pages == '-' else 'context' if pages.startswith('~') else 'direct'
        refs = [] if pages == '-' else [tuple(map(int, ref.split('.'))) for ref in pages.lstrip('~').split(',')]
        answer = None if key == '?' else 'ABCDE'.index(key)
        assert 3 <= len(options) <= 5 and (answer is None or answer < len(options))
        record = dict(id=uid, setId=SET, setTitle=TITLE, subgroup='pdf', number=int(number),
                      page=int(page), question=stem, choices=options, notes=[])
        data['sourceMap'][uid] = canonical
        data['sourceOrder'][uid] = len(data['sourceOrder'])
        if canonical != uid:
            original = by_id[canonical]
            assert not original.get('duplicateOf') and original['kind'] == 'mcq' and answer is not None
            original['occurrences'].append(record)
            if SET not in original['setIds']:
                original['setIds'].append(SET)
                original['groupIds'].append(SET+'-pdf')
        source = dict(kind='bank', label=f'{TITLE} · Câu {number} · Trang {page}',
                      evidence='\n'.join([stem]+options), references=[])
        item = dict(id=uid, finalExam=True, originalNumber=int(number), chapter=0,
                    duplicateOf=canonical if uid != canonical else None,
                    question=stem, choices=options, answer=answer, explanation=reason,
                    kind='pending' if answer is None else 'mcq', keyOrigin='reviewed',
                    generatedDistractors=False, setIds=[SET], groupIds=[SET+'-pdf'],
                    occurrences=[record], source=source,
                    editorialNote='Câu này cần đối chiếu thêm, không tính điểm.' if answer is None else '',
                    _slideReview=dict(status=status, refs=refs, reason=reason))
        data['questions'].append(item)
        by_id[uid] = item
    data['sets'].append(dict(id=SET, title=TITLE, description='Theo thứ tự PDF · Chương 1–6',
                             rawCount=len(rows), uniqueCount=len(rows), preservePositions=True, groups=[]))
    unique = [q for q in data['questions'] if not q.get('duplicateOf')]
    count = len(data['sourceMap'])
    data['statistics'].update(sourceOccurrences=count, uniqueItems=len(unique),
                              displayItems=len(data['questions']), duplicateOccurrencesRemoved=count-len(unique),
                              gradable=sum(q['kind']=='mcq' for q in unique),
                              pending=sum(q['kind']=='pending' for q in unique))
