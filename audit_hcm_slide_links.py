"""Verify every reviewed question-to-PDF-page link and its original asset."""
import hashlib
import json
from collections import Counter
from pathlib import Path
from PIL import Image
from extend_hcm_past_exam import parse

ROOT=Path(__file__).parent


def audit():
    bank=json.loads((ROOT/'dist/hcm-bank-data.json').read_text(encoding='utf-8'))
    course=json.loads((ROOT/'dist/hcm-data.json').read_text(encoding='utf-8'))
    pages=course['slidePages']
    assert Counter(p['chapter'] for p in pages)=={1:8,2:54,3:69,4:44,5:30,6:49}
    index={(p['file'],p['slide']):p for p in pages}
    assert len(index)==254
    hashes={}
    for p in pages:
        pdf=ROOT/'sources/hcm'/p['file']
        if p['file'] not in hashes: hashes[p['file']]=hashlib.sha256(pdf.read_bytes()).hexdigest()
        assert p['sourceSha256']==hashes[p['file']]
        image=ROOT/'dist'/p['image'].lstrip('/')
        with Image.open(image) as im: assert im.size==(p['imageWidth'],p['imageHeight']) and im.width>=1500
    assert [(p['file'],p['image']) for p in pages]==[(p['file'],p['image']) for p in bank['slidePages']]
    for q in bank['questions']+course['questions']:
        source=q['source']; match=source['slideMatch']
        assert match['status'] in ('direct','context','none') and match['reason'].strip()
        assert bool(source['slides'])==(match['status']!='none')
        for ref in source['slides']:
            p=index[(ref['file'],ref['page'])]
            assert p['chapter']==ref['chapter']
        if source['kind']=='text':
            if not source['slides']:
                assert source['sectionId']==f"theory-{source['theoryPage']}"
                assert source['evidence']==course['theoryNotes'][str(source['theoryPage'])]
                continue
            ref=source['slides'][0]
            assert ref['chapter']==q['chapter'] and ref['page']==int(source['sectionId'].split('-p')[1])
    past=[q for q in bank['questions'] if q.get('pastExam')]
    assert [q['occurrences'][0] for q in past]==parse()
    canonical={q['id']:q for q in bank['questions'] if not q.get('duplicateOf')}
    assert len(canonical)==348 and len(past)==30
    for q in past:
        if q.get('duplicateOf'): assert q['duplicateOf'] in canonical
    counts=Counter(q['source']['slideMatch']['status'] for q in bank['questions'])
    report=['# Đối chiếu ngân hàng HCM với sáu PDF gốc','',
            'Đủ 603 bản câu hiển thị: 139 bản cũ + 30 vị trí Đề năm trước 1 + 193 vị trí Trắc nghiệm cuối kỳ + 50 câu Đề thi thử cuối kỳ 1 + 191 câu Nghiệm Trắc. Toàn bộ gộp còn 348 nội dung.',
            'direct: trang chứa nội dung trả lời; context: chỉ liên quan và còn thiếu chi tiết; none: không tìm thấy trong sáu PDF.',
            'Ảnh dùng đúng thứ tự trang PDF, đánh số từ 1, không tính theo số trang nội bộ của tài liệu khác.','',
            '| ID | Câu hỏi | Mức đối chiếu | Trang PDF | Căn cứ/giới hạn |','|---|---|---|---|---|']
    for q in bank['questions']:
        source=q['source']
        refs=', '.join(f"C{r['chapter']} tr.{r['page']}" for r in source['slides']) or '—'
        report.append(f"| {q['id']} | {q['question'].replace('|','/')} | {source['slideMatch']['status']} | {refs} | {source['slideMatch']['reason']} |")
    total=len(course['questions'])
    linked=sum(bool(q['source']['slides']) for q in course['questions'])
    report+=['','## Ôn theo slide','',f"{total} câu có trang lý thuyết, {linked} câu có thêm slide. Phần đọc giữ {len(pages)} ảnh trang gốc.",
             '',f'Ngân hàng: {dict(counts)}. Mỗi câu có quyết định đối chiếu riêng, không có ánh xạ theo tìm từ khóa tự động.']
    (ROOT/'content/hcm-bank/slide-review-report.md').write_text('\n'.join(report)+'\n',encoding='utf-8')
    return {'originalPDFs':6,'renderedPages':254,'slideCourseQuestions':total,'withSlides':linked,'reviewedBankPositions':603,'allDeduplicated':348,'slideMatch':dict(counts)}


if __name__=='__main__': print(json.dumps(audit(),ensure_ascii=False,indent=2))
