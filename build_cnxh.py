"""Build the current CNXH course independently of the archived midterm."""
import json
import re
import argparse
from PIL import Image
from pathlib import Path
import pymupdf

SOURCE = Path("content/cnxh")
OUT = Path("dist")
parser = argparse.ArgumentParser()
parser.add_argument('folder', nargs='?', type=Path, default=Path.home()/'Downloads')
parser.add_argument('--refresh', action='store_true', help='Render all images again')
args = parser.parse_args()
DOWNLOADS = args.folder
SLIDES = "SLIDE - CNXHKH - FULL.pdf"
STARTS = [1,26,71,108,167,201,257]
IMAGES = OUT/"cnxh"
IMAGES.mkdir(exist_ok=True)

def read(name):
    return json.loads((SOURCE/name).read_text("utf8"))

def preview(page, rect, scale, name):
    path = IMAGES/name
    if not path.exists() or args.refresh:
        pix = page.get_pixmap(matrix=pymupdf.Matrix(scale,scale),clip=rect)
        pix.pil_save(str(path), quality=86,method=4)
    with Image.open(path) as image:
        w,h=image.size
    return dict(image='/cnxh/'+name,imageWidth=w,imageHeight=h)

slides=[]
with pymupdf.open(DOWNLOADS/SLIDES) as pdf:
    for i in range(269):
        page=pdf[i//4]
        x,y=36+243*(i%2),140+313*(i%4//2)
        rect=pymupdf.Rect(x,y,x+225,y+127)
        text=page.get_text(clip=rect,sort=True)
        text='\n'.join(line.strip() for line in text.splitlines() if line.strip() and line.strip()!=str(i+1) and 'GV:' not in line)
        slides.append(dict(file=SLIDES,slide=i+1,chapter=sum(i>=s-1 for s in STARTS),text=text,
                           **preview(page,rect,6,f'slide-{i+1}.webp')))

notes=[]
chapter=0
for line in (SOURCE/'doc.jsonl').read_text('utf8').splitlines():
    text=json.loads(line)
    if re.search(r'Chương [1-7]:',text):
        chapter+=1
    if chapter:
        notes.append(dict(chapter=chapter,text=text))
assert chapter==7

questions=[]
for n in range(8):
    data=read(f'CNXHKH_Chuong_{n}.json' if n else 'ggdocx.json')
    keys={a['id']:a for a in data['answer_key']}
    assert len(keys)==len(data['questions'])==data['total']
    for q in data['questions']:
        a=keys[q['id']]
        s=a['source']
        options=q['options']
        assert options[a['correct_answer']]==a['answer_text']
        if n:
            page=s['slide']
            assert slides[page-1]['chapter']==n and (page-1)//4+1==s['pdf_page']
            source=dict(kind='slide',file=SLIDES,page=page,pdf=s['pdf_page'],
                        label=f"Slide {page} · {s['section']}",evidence=slides[page-1]['text'],
                        related=[r['slide'] for r in s['related_slides']])
        else:
            source=dict(kind='doc',url=s['url'],label=s['section'],
                        evidence='\n\n'.join(p['quote'] for p in s['paragraphs']))
        questions.append(dict(id=f"cn-{n}-{q['id']}",chapter=q['chapter'],question=q['question'],
                              choices=list(options.values()),answer=list(options).index(a['correct_answer']),
                              explanation=a['explanation'],source=source))

bank=read('tong-hop.json')
with pymupdf.open(next(DOWNLOADS.glob('*CNXH*Studocu.pdf'))) as pdf:
    for i,page in enumerate(pdf):
        if i==17: continue
        slides.append(dict(file='Tổng hợp',slide=i+1,text='',**preview(page,(65,45,515,660),3,f'page-{i+1}.webp')))
questions.extend(bank)

# Edited transcriptions keep original page/number pairs, including repeated copies.
de=read('de.json')
with pymupdf.open(DOWNLOADS/'de.pdf') as pdf:
    assert len(pdf)==230
    for n in range(2,231):
        page=pdf[n-1]
        # Skip cover and the downloader attribution outside the question area.
        assert all(r.y0>818 for r in page.search_for('Downloaded')+page.search_for('@'))
        slides.append(dict(file='de.pdf',slide=n,text='',
                           **preview(page,(40,32,555,818),2,f'de-{n}.webp')))
for q in de.pop('quiz'):
    refs=q.pop('refs')
    first=refs[0]
    nums=list(dict.fromkeys(n for r in refs for n in range(r['page'],r['end']+1)))
    key=q.pop('keyPage',None)
    if key and key not in nums:
        nums.append(key)
    label=f"Đề TDMU · Câu {first['number']} · Trang {first['page']}"
    q['source']=dict(kind='de',file='de.pdf',label=label,page=nums[0],related=nums[1:],refs=refs,evidence=label)
    q['explanation']='Đáp án tham khảo theo bản tổng hợp của sinh viên. Chưa có khóa chấm chính thức.'
    questions.append(q)

video=read('video50.json')
video_file='Bo_50_Cau_Hoi_CNXHKH.pdf'
with pymupdf.open(DOWNLOADS/video_file) as pdf:
    for n,page in enumerate(pdf,1):
        slides.append(dict(file=video_file,slide=n,text='',
                           **preview(page,page.rect,2,f'video-{n}.webp')))
# The first stem and part of option A were cut off in the original video.
for n,q in enumerate(video[1:],2):
    assert q['id']==f'video-{n}' and len(q['choices'])==4 and q['answer'] in range(4)
    label=f'Đề 50 · Câu gốc {n}'
    q['source']=dict(kind='video',file=video_file,label=label,page=q.pop('page'),related=[],evidence=label)
    questions.append(q)

assert len(set(q['id'] for q in questions))==len(questions)
print(len(questions),len(slides))
(OUT/'cnxh-data.json').write_text(json.dumps(dict(questionRevision='full-v1',questions=questions,
    notes=notes,slidePages=slides,de=de),ensure_ascii=False),encoding='utf8')
