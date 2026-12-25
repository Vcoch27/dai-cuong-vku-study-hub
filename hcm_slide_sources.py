"""Explicit, reviewed slide links shared by both HCM study tracks."""
import json
from pathlib import Path

ROOT=Path(__file__).parent


def manifest():
    pages=json.loads((ROOT/'content/hcm/slide-manifest.json').read_text(encoding='utf-8'))
    assert len(pages)==254
    return pages


def reviews():
    result={}
    for line in (ROOT/'content/hcm-bank/slide-review.txt').read_text(encoding='utf-8').splitlines():
        if not line.strip() or line.startswith('#'): continue
        slug,status,refs,reason=line.split('|')
        assert status in ('direct','context','none') and slug not in result
        result['bank-'+slug]={'status':status,'refs':[] if refs=='-' else [tuple(map(int,r.split(':'))) for r in refs.split()], 'reason':reason}
    assert len(result)==139
    return result


def attach(question, review, pages):
    index={(p['chapter'],p['slide']):p for p in pages}
    refs=[]
    for key in review['refs']:
        page=index[tuple(key)]
        assert (ROOT/'dist'/page['image'].lstrip('/')).is_file()
        refs.append({'chapter':page['chapter'],'page':page['slide'],'file':page['file']})
    assert bool(refs)==(review['status']!='none')
    question['source']['slides']=refs
    question['source']['slideMatch']={key:review[key] for key in ('status','reason')}


SUPPORTING_PAGES = {
    # Additional evidence in the same chapter. Keep the primary page first.
    1: {15:[5], 19:[5], 22:[7,8], 29:[4,5,6]},
    2: {15:[13], 41:[27], 48:[31,33], 51:[35], 56:[31], 60:[30], 68:[4]},
    3: {1:[3], 10:[35], 15:[9], 33:[27], 37:[29], 52:[37,36],
        63:[47,48], 80:[67], 81:[9], 84:[27], 85:[27], 87:[28], 90:[35],
        91:[36], 95:[56], 98:[67], 100:[62], 101:[22], 104:[59], 109:[62], 118:[59]},
}

CORRECTED_THIRD = {18,19,24,25}


def attach_course(data):
    pages=manifest()
    for page,section in zip(pages,data['studySections'],strict=True):
        assert (page['chapter'],page['slide'])==(section['chapter'],section['page'])
        if page['chapter'] in (5,6) or (page['chapter']==3 and page['slide'] in CORRECTED_THIRD):
            page['text']=section['text']
            page['corrected']=True
        elif page['chapter']==4:
            page['text']=section['text']
            page['corrected']=page['slide'] in (2,4,5,6,7,9,11,12,27,28,29,31,33)
    data['slidePages']=pages
    for q in data['questions']:
        section_id=q['source']['sectionId']
        page=int(section_id.split('-p')[1])
        chapter=q['chapter']
        extra=SUPPORTING_PAGES.get(chapter,{}).get(int(q['id'].split('-q')[-1]),[])
        refs=[(chapter,n) for n in [page,*extra]]
        refs.extend({'hcm-c2-q080':[(3,24)], 'hcm-c3-q024':[(2,31)]}.get(q['id'],[]))
        reason = ('Đối chiếu các trang dưới đây để kiểm tra từng ý trong lời giải.' if len(refs)>1 else
                  'Trang PDF gốc tương ứng chính xác với đoạn văn bản đã dùng biên soạn câu hỏi.')
        attach(q,{'status':'direct','refs':refs,'reason':reason},pages)


def attach_bank(data):
    pages=manifest()
    sections=json.loads((ROOT/'content/hcm/content.json').read_text(encoding='utf-8'))['sections']
    for page,section in zip(pages,sections,strict=True):
        assert (page['chapter'],page['slide'])==(section['chapter'],section['page'])
        if page['chapter']>=4 or (page['chapter']==3 and page['slide'] in CORRECTED_THIRD):
            page.update(text=section['text'],corrected=True)
    review=reviews()
    original=[q for q in data['questions'] if '_slideReview' not in q]
    assert {q['id'] for q in original}==set(review)
    for q in data['questions']:
        attach(q, q.pop('_slideReview') if '_slideReview' in q else review[q['id']], pages)
    data['slidePages']=pages
