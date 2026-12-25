"""Check source references, coverage and superficial answer cues for the HCM bank."""
import json
from collections import Counter
from pathlib import Path
from audit_questions import metrics

ROOT = Path(__file__).parent


def audit():
    data = json.loads((ROOT / 'dist/hcm-data.json').read_text(encoding='utf-8'))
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


if __name__ == '__main__':
    print(json.dumps(audit(), ensure_ascii=True, indent=2))
