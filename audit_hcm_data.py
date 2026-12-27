"""Check source references, coverage and superficial answer cues for the HCM bank."""
import json
from collections import Counter
from pathlib import Path
from audit_questions import metrics

ROOT = Path(__file__).parent


def audit_original(data):
    source = json.loads((ROOT / 'content/hcm/content.json').read_text(encoding='utf-8'))
    sections = {section['id']: section for section in source['sections']}
    assert len(sections) == 254 and data['studySections'] == source['sections']
    assert Counter(section['chapter'] for section in sections.values()) == {1: 8, 2: 54, 3: 69, 4: 44, 5: 30, 6: 49}
    questions = data['questions']
    assert len(questions) == len({q['id'] for q in questions}) == 480
    assert len({q['question'] for q in questions}) == 480
    assert Counter(q['chapter'] for q in questions) == {1: 30, 2: 90, 3: 120, 4: 90, 5: 60, 6: 90}
    assert Counter(q['answer'] for q in questions) == {0: 120, 1: 120, 2: 120, 3: 120}
    for question in questions:
        section = sections[question['source']['sectionId']]
        assert question['chapter'] == section['chapter']
        assert question['source']['kind'] == 'text'
        assert question['source']['evidence'] == section['text']
        assert question['explanation'].strip()
        if question['chapter'] <= 3:
            assert not any(term in question['explanation'].lower() for term in
                           ('phương án cuối','phương án giữa','phương án sau','phương án thứ','lần lượt'))
            refs = question['source']['slides']
            assert len(refs) == len({(r['chapter'],r['page']) for r in refs})
        assert len(question['choices']) == len(set(question['choices'])) == 4
        assert question['difficulty'] in {'cơ bản', 'phân biệt', 'vận dụng'}
    used = []
    by_id = {question['id']: question for question in questions}
    assert len(data['examForms']) == 16
    for form in data['examForms']:
        ids = form['questionIds']
        assert len(ids) == len(set(ids)) == 30 and form['durationSeconds'] == 900
        assert set(ids) <= set(by_id)
        counts = Counter(by_id[qid]['chapter'] for qid in ids)
        if form['id'].startswith('hcm-chapter3-'):
            assert counts == {3: 30}
            pages = [int(by_id[qid]['source']['sectionId'].split('-p')[1]) for qid in ids]
            assert min(pages) <= 8 and max(pages) >= 64
        elif form['id'].startswith('hcm-chapter6-'):
            assert counts == {6: 30}
            assert sorted(Counter(by_id[i]['answer'] for i in ids).values()) == [7,7,8,8]
            pages = {by_id[i]['source']['slides'][0]['page'] for i in ids}
            assert all(pages.intersection(range(a,b)) for a,b in [(2,9),(10,30),(30,43),(43,50)])
        elif form['id'].startswith('hcm-chapter5-'):
            assert counts == {5: 30}
            assert sorted(Counter(by_id[i]['answer'] for i in ids).values())==[7,7,8,8]
            assert sum(by_id[i]['source']['slides'][0]['page']<=16 for i in ids)==15
        elif form['id'].startswith('hcm-chapter4-'):
            assert counts == {4: 30}
            assert sorted(Counter(by_id[i]['answer'] for i in ids).values())==[7,7,8,8]
        else:
            assert counts[1] in (7, 8) and counts[2] in (22, 23)
        used.extend(ids)
    assert len(used) == len(set(used)) == len(questions)
    result = metrics(questions)
    for chapter in (1,2):
        stats = metrics([q for q in questions if q['chapter']==chapter])
        for cue in ('pick_longest_accuracy_percent','pick_shortest_accuracy_percent'):
            assert 20 <= stats[cue] <= 30
        result[f'chapter{chapter}'] = stats
    sixth = [q for q in questions if q['chapter']==6]
    assert {q['source']['slides'][0]['page'] for q in sixth} == set(range(2,50))-{9}
    result['chapter6'] = metrics(sixth)
    chapter4=[q for q in questions if q['chapter']==4]
    assert {r['page'] for q in chapter4 for r in q['source']['slides']}==set(range(2,45))-{10}
    result['chapter4']=metrics(chapter4)
    fifth=[q for q in questions if q['chapter']==5]
    assert {q['source']['slides'][0]['page'] for q in fifth}==set(range(2,31))
    result['chapter5']=metrics(fifth)
    for cue in ('pick_longest_accuracy_percent','pick_shortest_accuracy_percent'):
        assert 20<=result['chapter5'][cue]<=30
        assert 20<=result['chapter6'][cue]<=30
    assert not result['length_review_ids'] and not result['distractor_cue_ids'], result
    assert 20 <= result['pick_longest_accuracy_percent'] <= 30
    assert 20 <= result['pick_shortest_accuracy_percent'] <= 30
    chapter3 = [q for q in questions if q['chapter'] == 3]
    chapter3_metrics = metrics(chapter3)
    assert 20 <= chapter3_metrics['pick_longest_accuracy_percent'] <= 30
    assert 20 <= chapter3_metrics['pick_shortest_accuracy_percent'] <= 30
    assert len({q['source']['sectionId'] for q in chapter3}) == 53
    result['chapter3'] = chapter3_metrics
    result['source_pages_in_reader'] = len(sections)
    result['source_pages_used_in_questions'] = len({q['source']['sectionId'] for q in questions})
    result['chapters'] = dict(Counter(q['chapter'] for q in questions))
    result['difficulty'] = dict(Counter(q['difficulty'] for q in questions))
    result['types'] = dict(Counter(q['type'] for q in questions))
    result['exam_forms'] = len(data['examForms'])
    return result


def audit():
    from hcm_theory import retained_pages, apply_theory
    from build_hcm_data import build

    data = json.loads((ROOT / 'dist/hcm-data.json').read_text(encoding='utf-8'))
    original = build(original=True)
    audit_original(original)
    old = {q['id']: q for q in original['questions']}
    keep = retained_pages()
    qs = data['questions']
    by_id = {q['id']: q for q in qs}
    assert len(by_id) == len(qs) == len({q['question'].strip().casefold() for q in qs}) == 360
    assert set(old) & set(by_id) == set(keep)
    assert Counter(q['chapter'] for q in qs) == {1:18, 2:90, 3:72, 4:78, 5:54, 6:48}
    assert Counter(q['answer'] for q in qs) == {i:90 for i in range(4)}
    assert {q['source']['theoryPage'] for q in qs} == set(range(1, 38)) - {30}
    assert data['studySections'] == original['studySections']
    ranges = [(1,3), (4,10), (11,17), (18,23), (24,29), (31,35)]
    for q in qs:
        qid, source = q['id'], q['source']
        start, end = ranges[q['chapter'] - 1]
        page = source['theoryPage']
        assert start <= page <= end or page in {36,37}, qid
        assert data['theoryNotes'][str(page)].strip() and q['explanation'].strip(), qid
        assert len(q['choices']) == len({s.strip().casefold() for s in q['choices'] if s.strip()}) == 4, qid
        assert 0 <= q['answer'] < 4 and source['kind'] == 'text', qid
        assert all(r['chapter'] != 6 or r['page'] > 9 for r in source['slides']), qid
        if qid in keep:
            assert all(q[k] == old[qid][k] for k in ('choices','answer','question','chapter')), qid
        else:
            assert '-n' in qid and source['slideMatch']['status'] in ('context','none')
    forms = data['examForms']
    assert len(forms) == len({f['id'] for f in forms}) == 12
    assert {f['id'] for f in forms}.isdisjoint(f['id'] for f in original['examForms'])
    assert Counter(i for f in forms for i in f['questionIds']) == Counter(by_id.keys())
    for n, form in enumerate(forms):
        ids = form['questionIds']
        assert len(ids) == 30 and form['durationSeconds'] == 900
        assert sorted(Counter(by_id[i]['answer'] for i in ids).values()) == [7,7,8,8], form['id']
        assert len({by_id[i]['chapter'] for i in ids}) == (2 if n < 3 else 1 if n < 9 else 6)
    result = metrics(qs)
    assert not result['length_review_ids'] and not result['distractor_cue_ids'], result
    for chapter in range(1, 7):
        stats = metrics([q for q in qs if q['chapter'] == chapter])
        for cue in ('pick_longest_accuracy_percent','pick_shortest_accuracy_percent'):
            assert 20 <= stats[cue] <= 30, (chapter, stats)
        result[f'chapter{chapter}'] = stats
    apply_theory(original)
    assert original == data, 'Rebuild dist/hcm-data.json'
    return result


if __name__ == '__main__':
    print(json.dumps(audit(), ensure_ascii=True, indent=2))
