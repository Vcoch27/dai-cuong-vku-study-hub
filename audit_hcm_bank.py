"""Audit explicit deduplication, source coverage, added choices and grading boundaries."""
import json
from collections import Counter
from pathlib import Path
from audit_questions import metrics

ROOT = Path(__file__).parent


def audit():
    data = json.loads((ROOT/'dist/hcm-bank-data.json').read_text(encoding='utf-8'))
    source = json.loads((ROOT/'content/hcm-bank/imported.json').read_text(encoding='utf-8'))
    questions = data['questions']
    assert len(questions) == len({q['id'] for q in questions}) == 603
    canonical = [q for q in questions if not q.get('duplicateOf')]
    final = [q for q in questions if q.get('finalExam') and not q.get('mockExam') and not q.get('wordExam')]
    assert len(final) == 193
    mock = [q for q in questions if q.get('mockExam')]
    assert [q['originalNumber'] for q in mock] == list(range(1,51))
    assert all(q['kind']=='mcq' and len(q['choices'])==4 for q in mock)
    assert all(q['source']['slides'] or q['source']['references'] for q in mock)
    assert all(q['occurrences'][0]['setId']=='mock-final-1' for q in mock)
    assert [q['answer'] for q in mock if q['originalNumber'] in (14,42)] == [2,2]
    assert Counter(q['kind'] for q in final) == {'mcq':193}
    assert Counter(len(q['choices']) for q in final) == {3:2,4:189,5:2}
    assert Counter(q['source']['slideMatch']['status'] for q in final) == {'direct':75,'context':102,'none':16}
    assert {r['chapter'] for q in final for r in q['source']['slides']} == set(range(1,7))
    assert {q['occurrences'][0]['page'] for q in final} == set(range(2,22))
    assert [n for n,count in Counter(q['originalNumber'] for q in final).items() if count>1] == [237,238]
    assert all(q.get('duplicateOf') in {c['id'] for c in canonical} for q in final if q.get('duplicateOf'))
    past = [q for q in questions if q.get('pastExam')]
    assert len(canonical)==348 and len(past)==30
    assert [q['originalNumber'] for q in past]==list(range(1,31))
    original = {r['id']:r for r in source['records']}
    occurrences = [r for q in canonical for r in q['occurrences']]
    assert len(occurrences) == len({r['id'] for r in occurrences}) == 725
    assert {r['id']:r for r in occurrences if not r.get('setTitle')} == original
    assert len(data['sets']) == 10
    assert len(data['sourceMap']) == 725
    for q in questions:
        assert q['setIds'] == list(dict.fromkeys(r['setId'] for r in q['occurrences']))
        assert set(q['groupIds']) == {f"{r['setId']}-{r['subgroup']}" for r in q['occurrences']}
        assert all(data['sourceMap'][r['id']] == (q.get('duplicateOf') or q['id']) for r in q['occurrences'])
        assert q['explanation'].strip() and q['source']['evidence'].strip()
        if q['kind']=='mcq':
            assert type(q['answer']) is int and 0<=q['answer']<len(q['choices'])
            assert len(q['choices']) == len(set(q['choices'])) and (3<=len(q['choices'])<=5 if q.get('finalExam') else len(q['choices'])==4)
        else:
            assert q['answer'] is None and q['kind'] in ('pending','essay')
        if q['generatedDistractors']:
            assert q['keyOrigin']=='provided'
            assert q['choices'][q['answer']] == q['occurrences'][0]['providedAnswer'].rstrip('.')
        for ref in q['source']['references']:
            assert ref.get('url','https://local').startswith('https://')
    assert Counter(q['kind'] for q in canonical) == {'mcq':346,'essay':2}
    assert Counter(q['kind'] for q in past) == {'mcq':30}
    added = [q for q in questions if q['generatedDistractors']]
    assert len(added) == 23
    result = metrics(added)
    # Country names naturally vary in character count; no padding to game the check.
    assert set(result['length_review_ids']) <= {'bank-youth-league-place','bank-lenin-reading-country'}
    assert not result['distractor_cue_ids']
    assert 20<=result['pick_longest_accuracy_percent']<=35
    assert 20<=result['pick_shortest_accuracy_percent']<=35
    for item in data['sets']:
        assert item['rawCount']==sum(r['setId']==item['id'] for r in occurrences)
        expected = item['rawCount'] if item.get('preservePositions') else sum(item['id'] in q['setIds'] for q in canonical)
        assert item['uniqueCount']==expected
    return {'bank':data['statistics'],'added_distractor_checks':result,
            'sets':{s['id']:{'original':s['rawCount'],'unique':s['uniqueCount']} for s in data['sets']}}


if __name__=='__main__':
    print(json.dumps(audit(),ensure_ascii=True,indent=2))
