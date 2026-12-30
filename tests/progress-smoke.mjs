// Exercise the real application module with a small DOM adapter. No user storage
// or running browser is touched; only fixture progress is supplied.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';

const raw=JSON.parse(await fs.readFile(new URL('../dist/data.json',import.meta.url),'utf8'));
const app=await fs.readFile(new URL('../dist/app.js',import.meta.url),'utf8');
const oldKey='dai-cuong-cnxh-v1';
const byId=Object.fromEntries(raw.questions.map(q=>[q.id,q]));

async function boot(initial={}, {mobile=false,course='archive',data=raw,query='',shuffleOptions=false,speech=null}={}){
 const memory=new Map(Object.entries(initial));
 let html='',buttons=[],panels={};
 const events={};
 const window={location:{search:course==='bank'?'?course=hcm&track=bank':course==='hcm'?'?course=hcm':course==='archive'?'?track=archive':''},scrollX:0,scrollY:0,scrollTo({left=0,top=0}){this.scrollX=left;this.scrollY=Math.max(0,top);}};
 window.location.search+=query;
 if(speech)Object.assign(window,{speechSynthesis:speech,SpeechSynthesisUtterance:class{constructor(text){this.text=text;}}});
 const inert={scrollIntoView(){},focus(){},showModal(){}};
 const voiceFields={'[data-speech-rate]':{value:'1'},'[data-speech-options]':{checked:false}};
 const root={get innerHTML(){return html;},set innerHTML(value){
  html=value;buttons=[];
  panels=Object.fromEntries(['.main','.sidebar','.evidence','.number-grid'].map(selector=>[selector,{scrollTop:0,scrollLeft:0,scrollHeight:2000,clientHeight:mobile?2000:700,
   getBoundingClientRect(){return {top:mobile?200-window.scrollY:64};}}]));
  for(const match of html.matchAll(/<button\b([^>]*)>/g)){
   const dataset={};
   for(const attr of match[1].matchAll(/\bdata-([a-z-]+)(?:="([^"]*)")?/g)){
    dataset[attr[1].replace(/-([a-z])/g,(_,letter)=>letter.toUpperCase())]=attr[2]??'';
   }
   buttons.push({dataset,disabled:/\bdisabled\b/.test(match[1]),...(dataset.speak?{setAttribute(){}}:{})});
  }
 }};
 const document={activeElement:null,addEventListener(name,handler){events[name]=handler;},
  querySelector(selector){
   if(selector==='#app')return root;
   if(selector==='[data-speak]')return buttons.find(b=>b.dataset.speak);
   if(voiceFields[selector])return voiceFields[selector];
   if(selector==='.search')return null;
   if(selector==='.study-dialog')return {...inert,querySelector(name){return name==='[name=options]'?{checked:shuffleOptions}:null;}};
   if(panels[selector])return panels[selector];
   if(selector==='.question-card')return html.includes('class="question-card')?{...inert,getBoundingClientRect(){return {top:mobile?1064-window.scrollY:364-panels['.main'].scrollTop};}}:null;
   if(selector==='.exam-top')return html.includes('class="exam-top"')?{offsetHeight:58,getBoundingClientRect(){return {top:92,bottom:150};}}:null;
   return inert;
  },
  querySelectorAll(selector){
   const name=selector.match(/^\[data-([a-z-]+)\]$/)?.[1];
   if(!name)return [];
   const key=name.replace(/-([a-z])/g,(_,letter)=>letter.toUpperCase());
   return buttons.filter(button=>Object.hasOwn(button.dataset,key));
  }
 };
 const context=vm.createContext({document,window,
  localStorage:{getItem:key=>memory.get(key)??null,setItem:(key,value)=>memory.set(key,value)},
  fetch:async url=>{assert.equal(url,course==='bank'?'/hcm-bank-data.json':course==='hcm'?'/hcm-data.json':course==='archive'?'/data.json':'/cnxh-data.json');return {ok:true,json:async()=>structuredClone(data)};},setInterval(){},
 });
 const module=new vm.SourceTextModule(app+'\nexport {state,render,current,visibleQuestions,storageKey,previousExamScores,latestAnswer,overall};',{context});
 await module.link(async name=>{
  assert.equal(name,'./ink.js');
  return new vm.SourceTextModule(await fs.readFile(new URL('../dist/ink.js',import.meta.url),'utf8'),{context});
 });await module.evaluate();
 return {api:module.namespace,memory,document,window,get html(){return html;},
  key(key){let prevented=false;events.keydown({key,preventDefault(){prevented=true;}});return prevented;},
  click(selector,value){
   const found=document.querySelectorAll(selector).find(button=>value===undefined||Object.values(button.dataset).includes(value));
   assert(found&&!found.disabled,`Enabled button ${selector} ${value??''}`);found.onclick();
  }};
}

const first=raw.examForms[0];
const quiet=await boot();
quiet.click('[data-position-toggle]');
assert(quiet.html.includes('Hiện số câu'));
assert(quiet.html.includes('Luyện tập · 123 câu'));
assert(quiet.html.includes('class="round-track"'));
assert(quiet.html.includes('0/249 đã làm'));
quiet.key('d');
const quietReload=await boot(Object.fromEntries(quiet.memory));
assert(quietReload.html.includes('mode-quiz hide-position'));
quietReload.click('[data-position-toggle]');
assert(!quietReload.html.includes('mode-quiz hide-position'));
assert.equal(quietReload.api.current().id,quiet.api.current().id);
const spoken=[];
let stops=0;
const speech={getVoices:()=>[{lang:'en-US'},{lang:'vi-VN'}],speak:u=>spoken.push(u),cancel:()=>stops++};
const audioPage=await boot({},{speech});
const rate=audioPage.document.querySelector('[data-speech-rate]');
const options=audioPage.document.querySelector('[data-speech-options]');
options.checked=true;
options.onchange();
audioPage.click('[data-speak]');
assert.equal(spoken[0].voice.lang,'vi-VN');
assert.equal(spoken[0].text,audioPage.api.current().question);
rate.value='1.5';
rate.onchange();
assert.equal(spoken[1].rate,1.5);
spoken[0].onend();
assert.equal(spoken.length,2);
spoken[1].onend();
assert.equal(spoken[2].text,'A. '+audioPage.api.current().choices[0]);
audioPage.click('[data-nav]','1');
spoken[2].onend();
assert.equal(stops,2);
assert.equal(spoken.length,3);
const audioReload=await boot(Object.fromEntries(audioPage.memory),{speech});
audioReload.click('[data-speak]');
assert.equal(spoken.at(-1).rate,1.5);
console.log('PASS: Vietnamese speech, rate, choices, cancellation and persisted preferences');
const noVietnamese=await boot({},{speech:{...speech,getVoices:()=>[{lang:'en-US'}]}});
let player;
noVietnamese.window.Audio=class{
 constructor(){player=this;}
 play(){return Promise.resolve();}
 pause(){this.paused=true;}
 removeAttribute(){}
 load(){}
};
const beforeSpeech=spoken.length;
assert(noVietnamese.key('r'));
assert.equal(spoken.length,beforeSpeech);
assert(player.src.includes('tl=vi&'));
assert(noVietnamese.key('R'));
assert(player.paused);
console.log('PASS: R starts and stops Vietnamese audio without selecting an English voice');
const legacy={source:'doc',chapter:3,answers:{'doc-031':byId['doc-031'].answer},
 bookmarks:['doc-031','unknown-id'],mode:'exam',examId:'midterm-4',
 examAttempts:{[first.id]:{answers:Object.fromEntries(first.questionIds.map(id=>[id,byId[id].answer])),submittedAt:123},
 'midterm-4':{startedAt:Date.now(),answers:{},current:0,submittedAt:null}},
 examHistory:{[first.id]:[{score:20,submittedAt:100}]}};
const legacyJSON=JSON.stringify(legacy);
const page=await boot({[oldKey]:legacyJSON});
assert.equal(page.memory.get(oldKey),legacyJSON,'Original progress remains untouched');
assert.equal(Object.keys(page.api.state.answers).length,0,'Revised items start unanswered');
assert.equal(Object.keys(page.api.state.examAttempts).length,0,'Old attempts cannot continue with changed choices');
assert.deepEqual([...page.api.state.bookmarks],['doc-031']);
assert.equal(page.api.previousExamScores[first.id],30);
assert(page.html.includes('Bộ câu hỏi đã được biên tập lại'));
page.click('[data-review-notice-close]');
page.api.state.index=page.api.visibleQuestions().findIndex(q=>q.id==='doc-031');page.api.render();
assert(page.html.includes('Cải cách nghị trường'));
assert(!page.html.includes('answer-box'));
const wrong=String((byId['doc-031'].answer+1)%4);
page.document.querySelector('.main').scrollTop=210;
page.document.querySelector('.sidebar').scrollTop=130;
page.document.querySelector('.number-grid').scrollTop=95;
page.click('[data-answer]',wrong);
assert.equal(page.document.querySelector('.main').scrollTop,210,'Answer preserves main scroll after DOM replacement');
assert.equal(page.document.querySelector('.sidebar').scrollTop,130,'Answer preserves sidebar scroll');
assert.equal(page.document.querySelector('.number-grid').scrollTop,95,'Answer preserves number grid scroll');
assert(page.html.includes('answer-box error'));
assert(page.html.includes(byId['doc-031'].explanation));
assert(page.html.includes('evidence-card focused'));
page.click('[data-nav]','1');
assert.equal(page.document.querySelector('.question-card').getBoundingClientRect().top,76,'Next question aligns inside main panel');
assert.equal(page.document.querySelector('.sidebar').scrollTop,130);
page.document.querySelector('.main').scrollTop=240;
assert(page.key('1'));
assert.equal(page.document.querySelector('.main').scrollTop,240,'Keyboard answer preserves scroll');
assert(page.key('ArrowRight'));
const navIndex=page.api.state.index;
assert(page.key('a'));
assert.equal(page.api.state.index,navIndex-1);
assert(page.key('D'));
assert.equal(page.api.state.index,navIndex);
page.document.activeElement={tagName:'INPUT'};
assert(!page.key('a')&&!page.key('d'));
page.document.activeElement=null;
assert.equal(page.document.querySelector('.question-card').getBoundingClientRect().top,76,'Keyboard navigation matches buttons');
page.click('[data-mode]','exam');
assert(page.html.includes('Trước biên tập · Cao nhất: 30/30'));
assert.equal(page.document.querySelectorAll('[data-exam-start]').length,8);
page.click('[data-exam-start]','midterm-8');
assert(!page.key('a'));
assert(page.key('d'));
assert.equal(page.api.state.examAttempts['midterm-8'].current,1);
assert(page.key('A'));
assert.equal(page.api.state.examAttempts['midterm-8'].current,0);
assert(page.html.includes('15:00'));
assert.equal(page.document.querySelector('.question-card').getBoundingClientRect().top,162,'Exam anchor leaves room for sticky timer and panel padding');
const form=raw.examForms[7],qid=form.questionIds[0];
page.document.querySelector('.main').scrollTop=260;
page.click('[data-exam-choice]',String(byId[qid].answer));
assert.equal(page.document.querySelector('.main').scrollTop,260,'Exam selection preserves scroll');
assert(!page.html.includes('answer-box'));
const reloaded=await boot(Object.fromEntries(page.memory));
assert.equal(reloaded.api.state.examAttempts[form.id].answers[qid],byId[qid].answer);
assert(!reloaded.html.includes('Bộ câu hỏi đã được biên tập lại'));
reloaded.click('[data-exam-submit]');reloaded.click('[data-exam-confirm]');
assert(reloaded.html.includes('1/30 câu đúng'));
assert(reloaded.html.includes(byId[qid].explanation));
assert(reloaded.html.includes(byId[qid].source.kind==='slide'?'data-slide-open':'evidence-card focused'));
assert.equal(reloaded.memory.get(oldKey),legacyJSON);
const fresh=await boot();
assert.equal(fresh.api.state.reviewNotice,false);
assert.equal(Object.keys(fresh.api.state.answers).length,0);
await boot({[oldKey]:'invalid json'});
const mobilePage=await boot({}, {mobile:true});
mobilePage.window.scrollY=720;
mobilePage.click('[data-answer]','0');
assert.equal(mobilePage.window.scrollY,720,'Mobile selection preserves page scroll');
mobilePage.click('[data-nav]','1');
assert.equal(mobilePage.document.querySelector('.question-card').getBoundingClientRect().top,12,'Mobile navigation aligns the question in the viewport');
const revisionKey=`dai-cuong-cnxh-${raw.questionRevision}`;
const retryFixture={source:'doc',chapter:0,index:0,mode:'quiz',reviewNoticeDismissed:true,
 answers:{'doc-001':(byId['doc-001'].answer+1)%4,'doc-002':(byId['doc-002'].answer+1)%4,'doc-003':byId['doc-003'].answer,'slide-001':byId['slide-001'].answer},
 bookmarks:['doc-001'],examHistory:{'midterm-1':[{score:23,submittedAt:5}]}};
const retryPage=await boot({[revisionKey]:JSON.stringify(retryFixture)});
assert.equal(retryPage.api.current().id,'doc-001');
assert(retryPage.html.includes('answer-box error'),'Old-schema completed items remain reviewable');
retryPage.click('[data-practice-retry]','question');
assert.equal(Object.keys(retryPage.api.state.answers).length,4,'Retry never clears completion');
assert.equal(retryPage.api.state.practiceAnswers['doc-001'],undefined);
assert(!retryPage.html.includes('answer-box'));
assert(!retryPage.html.includes('evidence-card focused'),'Retry hides source as well as answer');
const retryReload=await boot(Object.fromEntries(retryPage.memory));
assert.equal(retryReload.api.state.practiceAnswers['doc-001'],undefined,'Reload does not restore feedback during retry');
retryReload.click('[data-answer]',String(byId['doc-001'].answer));
assert.equal(retryReload.api.state.answers['doc-001'],byId['doc-001'].answer,'Latest result updates on retry');
assert.equal(Object.keys(retryReload.api.state.answers).length,4);
retryReload.click('[data-review]','wrong');
assert.deepEqual(retryReload.api.visibleQuestions().map(q=>q.id),['doc-002']);
retryReload.click('[data-practice-retry]','wrong');
assert.equal(retryReload.api.state.practiceAnswers['doc-002'],undefined);
assert.equal(Object.keys(retryReload.api.state.answers).length,4);
retryReload.click('[data-answer]',String(byId['doc-002'].answer));
assert.equal(retryReload.api.current().id,'doc-002','Corrected question stays visible for feedback');
assert(retryReload.html.includes(byId['doc-002'].explanation));
assert(retryReload.html.includes('1/1 đã sửa đúng'));
retryReload.click('[data-review]','wrong');
assert.equal(retryReload.api.visibleQuestions().length,0,'Refreshing wrong filter excludes corrected items');
retryReload.click('[data-review]','all');
retryReload.click('[data-practice-retry]','visible');
assert.equal(Object.keys(retryReload.api.state.answers).length,4,'Whole-group retry keeps lifetime completion');
assert.equal(retryReload.api.state.practiceAnswers['doc-003'],undefined,'Correct questions can also be retried');
assert.equal(retryReload.api.state.practiceAnswers['slide-001'],byId['slide-001'].answer,'Other source is unaffected');
assert.deepEqual([...retryReload.api.state.bookmarks],['doc-001']);
assert.equal(retryReload.api.state.examHistory['midterm-1'][0].score,23);
const slidePractice=await boot();
slidePractice.click('[data-source]','slide');
const slideQuestion=slidePractice.api.current(),pageKey=`${slideQuestion.source.file}::${slideQuestion.source.page}`;
assert(!slidePractice.html.includes('data-slide-open'),'Unanswered question does not expose slide image');
slidePractice.click('[data-answer]',String(slideQuestion.answer));
assert(slidePractice.html.includes(`src="${slideQuestion.source.image}"`),'Evidence image matches the referenced page');
assert(slidePractice.html.includes('Xem văn bản trích xuất'));
slidePractice.click('[data-slide-open]',pageKey);
assert(slidePractice.html.includes('id="slide-viewer"'));
assert(slidePractice.html.includes(`Trang ${slideQuestion.source.page}/`));
assert(slidePractice.key('ArrowRight'));
assert.equal(slidePractice.api.current().id,slideQuestion.id,'Viewer arrows change slides, not quiz questions');
assert(slidePractice.html.includes(`Trang ${slideQuestion.source.page+1}/`));
slidePractice.click('[data-slide-zoom]');
assert(slidePractice.html.includes('width:160%'));
slidePractice.click('[data-slide-close]');
assert(!slidePractice.html.includes('id="slide-viewer"'));
slidePractice.click('[data-practice-retry]','question');
assert(!slidePractice.html.includes('data-slide-open'),'Retry hides source images again');
slidePractice.click('[data-mode]','reader');
assert.equal(slidePractice.document.querySelectorAll('[data-slide-open]').length,125,'Reader includes every original slide');
console.log('PASS: progress, exams, scrolling, retries, image visibility, source mapping, viewer navigation/zoom and all 125 reader slides');

const hcm=JSON.parse(await fs.readFile(new URL('../dist/hcm-data.json',import.meta.url),'utf8'));
const emptyHcm={...hcm,questions:[],examForms:[],studySections:[]};
const existingKey=`dai-cuong-cnxh-${raw.questionRevision}`;
const existingWork=JSON.stringify({answers:{'doc-001':0},bookmarks:['doc-001']});
const hcmPage=await boot({[oldKey]:legacyJSON,[existingKey]:existingWork},{course:'hcm',data:emptyHcm});
assert.equal(hcmPage.api.storageKey,'dai-cuong-hcm-v1');
assert.equal(hcmPage.memory.get(existingKey),existingWork,'Opening HCM preserves current CNXH progress');
assert.equal(hcmPage.memory.get(oldKey),legacyJSON,'HCM cannot migrate legacy CNXH state');
assert.equal(Object.keys(hcmPage.api.state.answers).length,0);
assert(!hcmPage.html.includes('NaN')&&!hcmPage.html.includes('0/0'));
assert(hcmPage.html.includes('Khung ôn tập đã sẵn sàng'));
assert(hcmPage.html.includes('href="/"')&&hcmPage.html.includes('href="/?course=hcm" aria-current="page"'));
hcmPage.click('[data-chapter]','2');
assert(hcmPage.html.includes('Phạm vi chương 2'));
hcmPage.click('[data-mode]','reader');
assert(hcmPage.html.includes('Học liệu sẽ được bổ sung theo từng chương'));
hcmPage.click('[data-mode]','exam');
assert(hcmPage.html.includes('Đề luyện tập sẽ được mở sau khi có câu hỏi'));
assert(!hcmPage.html.includes('data-exam-start'));

// Synthetic fixture, never published: the same interface must accept text-only
// questions and source sections when the user supplies the actual material.
const future=structuredClone(emptyHcm);
future.studySections=[{id:'fixture-section',chapter:1,title:'Mục kiểm thử',text:'Nội dung gốc <fixture> & đối chiếu.'}];
future.questions=[{id:'hcm-fixture',chapter:1,question:'Câu hỏi kiểm thử?',choices:['A','B','C','D'],answer:2,explanation:'Giải thích kiểm thử.',source:{kind:'text',sectionId:'fixture-section',label:'Chương 1 · Mục kiểm thử',evidence:future.studySections[0].text}}];
const futurePage=await boot({[existingKey]:existingWork},{course:'hcm',data:future});
assert(!futurePage.html.includes('Nội dung gốc &lt;fixture&gt;'));
futurePage.click('[data-answer]','2');
assert(futurePage.html.includes('Nội dung gốc &lt;fixture&gt; &amp; đối chiếu.'));
assert(!futurePage.html.includes('undefined'));
futurePage.click('[data-practice-retry]','question');
assert.equal(futurePage.api.state.answers['hcm-fixture'],2);
assert(!futurePage.html.includes('Nội dung gốc &lt;fixture&gt;'));
futurePage.click('[data-mode]','reader');
assert(futurePage.html.includes('Nội dung gốc &lt;fixture&gt; &amp; đối chiếu.'));
assert.equal(futurePage.memory.get(existingKey),existingWork);
console.log('PASS: HCM empty states, chapters, course routes, isolated progress and future text-only questions/reader/retries');

const reviewed=await boot({}, {course:'hcm',data:hcm});
for(const chapter of [1,2,3]){
 reviewed.click('[data-chapter]',String(chapter));
 const items=reviewed.api.visibleQuestions();
 assert.equal(items.length,[0,18,90,72][chapter]);
 for(const [i,q] of items.entries()){
  reviewed.click('[data-index]',String(i));
  assert(!reviewed.html.includes('data-slide-image'));
  assert(!reviewed.html.includes('Lý thuyết · trang '),q.id);
  reviewed.click('[data-answer]',String(q.answer));
  assert(reviewed.html.includes('Chính xác · Đáp án'),q.id);
  assert(reviewed.html.includes('Lý thuyết · trang '+q.source.theoryPage),q.id);
  if(q.source.reference)assert(reviewed.html.includes(q.source.reference.url));
  for(const ref of q.source.slides){
   assert(reviewed.html.includes('Chương '+ref.chapter+' · Trang '+ref.page+' ↗'),q.id);
   assert(reviewed.html.includes('/hcm-slides/chapter-'+ref.chapter+'/page-'+String(ref.page).padStart(3,'0')+'.webp'),q.id);
  }
 }
}
console.log('PASS: 180 questions in chapters 1–3, including secondary slide references');
const liveHcm=await boot({[existingKey]:existingWork},{course:'hcm',data:hcm});
assert.equal(liveHcm.api.visibleQuestions().length,360);
assert.equal(liveHcm.api.current().chapter,1);
assert(!liveHcm.html.includes('Chờ nội dung'));
liveHcm.click('[data-chapter]','2');
assert.equal(liveHcm.api.visibleQuestions().length,90);
const target=liveHcm.api.current();
assert(!liveHcm.html.includes('evidence-card focused'));
liveHcm.click('[data-answer]',String((target.answer+1)%4));
assert(liveHcm.html.includes(target.explanation.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')));
liveHcm.click('[data-review]','wrong');
liveHcm.click('[data-practice-retry]','wrong');
assert.equal(liveHcm.api.current().id,target.id);
assert(!liveHcm.html.includes('evidence-card focused'));
liveHcm.click('[data-answer]',String(target.answer));
assert.equal(liveHcm.api.state.answers[target.id],target.answer);
liveHcm.click('[data-mode]','reader');
assert.equal([...liveHcm.html.matchAll(/class="reader-item"/g)].length,54,'Chapter 2 reader includes all supplied pages');
assert.equal([...liveHcm.html.matchAll(/class="theory-outline"/g)].length,1);
assert(liveHcm.html.includes('Trọng tâm chương 2')&&liveHcm.html.includes('Trang 36</strong>'));
liveHcm.click('[data-chapter]','0');
liveHcm.click('[data-mode]','reader');
assert.equal([...liveHcm.html.matchAll(/class="reader-item"/g)].length,254,'Reader preserves all supplied text pages through chapter 6');
assert.equal([...liveHcm.html.matchAll(/class="theory-outline"/g)].length,6);
liveHcm.click('[data-mode]','exam');
assert.equal(liveHcm.document.querySelectorAll('[data-exam-start]').length,12);
const hcmForm=hcm.examForms[0];
liveHcm.click('[data-exam-start]',hcmForm.id);
assert(!liveHcm.html.includes('evidence-card focused'),'Unsubmitted HCM exam keeps source hidden');
const hcmById=Object.fromEntries(hcm.questions.map(q=>[q.id,q]));
for(let index=0;index<30;index++){
 liveHcm.click('[data-exam-index]',String(index));
 liveHcm.click('[data-exam-choice]',String(hcmById[hcmForm.questionIds[index]].answer));
}
liveHcm.click('[data-exam-submit]');liveHcm.click('[data-exam-confirm]');
assert(liveHcm.html.includes('30/30 câu đúng'));
assert(liveHcm.html.includes('evidence-card focused'),'Submitted HCM exam reveals its text source');
assert.equal(liveHcm.memory.get(existingKey),existingWork,'Practice and exams do not alter CNXH progress');
console.log('PASS: actual HCM bank, chapter filtering, source reveal, wrong-answer retry, all 254 source pages and 30-question grading');

const hcmStorageKey='dai-cuong-hcm-v1';
const beforeChapter3=JSON.parse(liveHcm.memory.get(hcmStorageKey));
liveHcm.click('[data-mode]','quiz');
liveHcm.click('[data-review]','all');
liveHcm.click('[data-chapter]','3');
assert.equal(liveHcm.api.visibleQuestions().length,72);
assert(liveHcm.api.visibleQuestions().every(q=>q.chapter===3));
assert(liveHcm.html.includes('Chương 3'));
const chapter3Question=liveHcm.api.current();
liveHcm.click('[data-answer]',String((chapter3Question.answer+1)%4));
assert(liveHcm.html.includes('evidence-card focused'));
liveHcm.click('[data-practice-retry]','question');
assert(!liveHcm.html.includes('evidence-card focused'));
liveHcm.click('[data-answer]',String(chapter3Question.answer));
assert.equal(liveHcm.api.state.answers[chapter3Question.id],chapter3Question.answer);
liveHcm.click('[data-mode]','reader');
assert.equal([...liveHcm.html.matchAll(/class="reader-item"/g)].length,69);
assert(!liveHcm.html.includes('Chương 4 · Trang 1'));
for(const [id,value] of Object.entries(beforeChapter3.answers))assert.equal(liveHcm.api.state.answers[id],value);
assert.equal(JSON.stringify(liveHcm.api.state.examHistory),JSON.stringify(beforeChapter3.examHistory));
assert.equal(JSON.stringify(liveHcm.api.state.examAttempts[hcmForm.id]),JSON.stringify(beforeChapter3.examAttempts[hcmForm.id]));
liveHcm.click('[data-mode]','exam');
const chapter3Form=hcm.examForms.find(form=>form.questionIds.every(id=>hcmById[id].chapter===3));
assert(chapter3Form.questionIds.every(id=>hcmById[id].chapter===3));
liveHcm.click('[data-exam-back]');
liveHcm.click('[data-exam-start]',chapter3Form.id);
for(let index=0;index<30;index++){
 liveHcm.click('[data-exam-index]',String(index));
 liveHcm.click('[data-exam-choice]',String(hcmById[chapter3Form.questionIds[index]].answer));
}
liveHcm.click('[data-exam-submit]');liveHcm.click('[data-exam-confirm]');
assert(liveHcm.html.includes('30/30 câu đúng'));
assert(liveHcm.html.includes('evidence-card focused'));
assert.equal(JSON.stringify(liveHcm.api.state.examHistory[hcmForm.id]),JSON.stringify(beforeChapter3.examHistory[hcmForm.id]));
assert.equal(JSON.stringify(liveHcm.api.state.examAttempts[hcmForm.id]),JSON.stringify(beforeChapter3.examAttempts[hcmForm.id]));
console.log('PASS: chapter 3 filter, retries, all 69 pages, 30-question grading, chapter filter isolated and prior progress/exam history preserved');

const bank=JSON.parse(await fs.readFile(new URL('../dist/hcm-bank-data.json',import.meta.url),'utf8'));
const slideProgress=JSON.stringify({answers:{[hcm.questions[0].id]:hcm.questions[0].answer},bookmarks:[hcm.questions[0].id]});
const bankPage=await boot({[existingKey]:existingWork,'dai-cuong-hcm-v1':slideProgress},{course:'bank',data:bank});
assert.equal(bankPage.api.storageKey,'dai-cuong-hcm-bank-v1');
assert.equal(bankPage.api.visibleQuestions().length,348);
assert(!bankPage.html.includes('Chương 0'));
assert(bankPage.html.includes('348 mục không lặp'));
assert(!bankPage.html.includes('data-mode="exam"'));
const firstBank=bankPage.api.current();
assert(!bankPage.html.includes('bank-source-occurrence'));
bankPage.click('[data-answer]',String(firstBank.answer));
assert(bankPage.html.includes('bank-source-occurrence'));
assert(bankPage.html.includes('Đáp án đúng có trong nguồn'));
bankPage.click('[data-bank-set]','tap-3');
assert.equal(bankPage.api.current().id,firstBank.id);
assert(bankPage.html.includes('answer-box'),'Shared question progress is visible in another set');
bankPage.click('[data-practice-retry]','question');
assert(!bankPage.html.includes('bank-source-occurrence'));
assert.equal(bankPage.api.state.answers[firstBank.id],firstBank.answer);
bankPage.click('[data-answer]',String((firstBank.answer+1)%4));
bankPage.click('[data-review]','wrong');
bankPage.click('[data-practice-retry]','wrong');
bankPage.click('[data-answer]',String(firstBank.answer));
assert.equal(bankPage.api.current().id,firstBank.id);
bankPage.click('[data-bank-set]','tap-2-g2');
assert(bankPage.api.visibleQuestions().every(q=>q.groupIds.includes('tap-2-g2')));
assert.equal(bankPage.api.current().id,'bank-departure-year','Each group follows original source numbering, including question 00');
bankPage.click('[data-bank-set]','all');
bankPage.click('[data-bank-kind]','checked');
assert.equal(bankPage.api.visibleQuestions().length,25);
assert(bankPage.api.visibleQuestions().every(q=>q.rechecked && q.kind==='mcq'));
bankPage.click('[data-answer]',String(bankPage.api.current().answer));
assert(bankPage.html.includes(bankPage.api.current().explanation));
const countBefore=Object.keys(bankPage.api.state.answers).length;
bankPage.click('[data-bank-kind]','essay');
assert.equal(bankPage.api.visibleQuestions().length,2);
bankPage.click('[data-bank-reveal]');
assert(bankPage.html.includes('Gợi ý:'));
assert.equal(Object.keys(bankPage.api.state.answers).length,countBefore,'Essay reveal is not a correct quiz answer');
bankPage.click('[data-bank-kind]','all');
bankPage.click('[data-mode]','reader');
assert.equal([...bankPage.html.matchAll(/class="reader-item"/g)].length,348);
assert.equal([...bankPage.html.matchAll(/class="bank-source-title"/g)].length,725,'Every original source occurrence is readable after deduplication');
assert.equal(bankPage.memory.get('dai-cuong-hcm-v1'),slideProgress);
assert.equal(bankPage.memory.get(existingKey),existingWork);
const reloadedBank=await boot(Object.fromEntries(bankPage.memory),{course:'bank',data:bank});
assert.equal(reloadedBank.api.state.answers[firstBank.id],firstBank.answer);
console.log('PASS: bank deduplication, ten sets/subgroups, shared retries, reviewed questions and read-only essays, 725 source occurrences and three isolated progress stores');

bankPage.click('[data-bank-set]','past-exam-1');
bankPage.click('[data-mode]','quiz');
const pastQuestions=bankPage.api.visibleQuestions();
assert.equal(pastQuestions.length,30);
assert.deepEqual(Array.from(pastQuestions,q=>q.originalNumber),Array.from({length:30},(_,i)=>i+1));
assert(bankPage.html.includes('Đề năm trước 1'));
assert.equal(pastQuestions[0].answer,1);
bankPage.click('[data-answer]','1');
assert(bankPage.html.includes('/hcm-slides/chapter-3/page-008.webp'));
bankPage.click('[data-index]','3');
const past4=bankPage.api.current();
assert(!bankPage.html.includes('data-slide-image'));
bankPage.click('[data-answer]',String(past4.answer));
assert(bankPage.html.includes('/hcm-slides/chapter-2/page-031.webp'));
const past4Ref=past4.source.slides[0],past4Key=`${past4Ref.file}::${past4Ref.page}`;
bankPage.click('[data-slide-open]',past4Key);
assert(bankPage.html.includes('id="slide-viewer"'));
bankPage.click('[data-slide-step]','1');
assert(bankPage.html.includes('Trang 32/54'));
bankPage.click('[data-slide-close]');
bankPage.click('[data-practice-retry]','question');
assert(!bankPage.html.includes('data-slide-image'),'Retry hides bank images and explanation links');
bankPage.click('[data-index]','16');
const past17=bankPage.api.current();
const totalBeforeDuplicate=bankPage.api.overall();
bankPage.click('[data-answer]',String(past17.answer));
assert.equal(bankPage.api.overall(),totalBeforeDuplicate+1);
bankPage.click('[data-index]','19');
const past20=bankPage.api.current();
assert.equal(past17.duplicateOf,past20.duplicateOf);
assert.equal(bankPage.api.latestAnswer(past20),past20.answer,'Shared result uses each variant’s own answer slot');
bankPage.click('[data-answer]',String(past20.answer));
assert.equal(bankPage.api.overall(),totalBeforeDuplicate+1,'Same content never inflates unique progress');
bankPage.click('[data-bookmark]');
bankPage.click('[data-bank-set]','all');
assert.equal(bankPage.api.visibleQuestions().length,348);
assert(!bankPage.api.visibleQuestions().some(q=>q.duplicateOf));
bankPage.click('[data-review]','saved');
assert(bankPage.api.visibleQuestions().some(q=>q.id===past17.duplicateOf),'Bookmark in past exam appears on canonical item in All');
bankPage.click('[data-bank-set]','past-exam-1');
bankPage.click('[data-index]','20');
bankPage.click('[data-answer]',String(bankPage.api.current().answer));
assert(bankPage.html.includes('Không có căn cứ trực tiếp trong sáu PDF'));
assert(!bankPage.html.includes('data-slide-image'),'No fabricated slide when the fact is absent');
bankPage.click('[data-index]','6');
bankPage.click('[data-answer]',String(bankPage.api.current().answer));
assert(bankPage.html.includes('Slide liên quan · Không đủ chi tiết để chấm'));
bankPage.click('[data-mode]','reader');
assert.equal([...bankPage.html.matchAll(/class="reader-item"/g)].length,30,'Past exam reader preserves all 30 source positions');

const hcmImages=await boot({}, {course:'hcm',data:hcm});
const finals=await boot({}, {course:'bank',data:bank,query:'&set=final-exam'});
const finalItems=finals.api.visibleQuestions();
assert.equal(finalItems.length,193);
for(const [i,q] of finalItems.entries()){
 finals.click('[data-index]',String(i));
 assert.equal(finals.api.current().id,q.id);
 assert(finals.html.includes(q.source.label));
 assert(!finals.html.includes('data-slide-image'));
 if(q.kind==='pending'){
  assert(!finals.html.includes('data-answer'));
  finals.click('[data-bank-reveal]');
 }else{
  assert.equal(finals.document.querySelectorAll('[data-answer]').length,q.choices.length);
  finals.key(String(q.answer+1));
  assert(finals.html.includes('Chính xác · Đáp án'));
 }
 assert(finals.html.includes(q.explanation),q.id);
 assert.equal(finals.html.includes('data-slide-image'),q.source.slides.length>0);
 for(const r of q.source.slides){
  assert(finals.html.includes('Chương '+r.chapter+' · Trang '+r.page+' ↗'));
  assert(finals.html.includes('/hcm-slides/chapter-'+r.chapter+'/page-'+String(r.page).padStart(3,'0')+'.webp'));
 }
 if(q.originalNumber===244){
  finals.click('[data-practice-retry]','question');
  const order=finals.api.state.practiceOrders[q.id]??[0,1,2,3,4];
  assert(finals.html.includes('Các phương án '+order.flatMap((v,j)=>v===4?[]:['ABCDE'[j]]).join(', ')));
  finals.key(String(order.indexOf(4)+1));
  assert(finals.html.includes('Chính xác · Đáp án'));
 }
}
finals.click('[data-mode]','reader');
assert.equal([...finals.html.matchAll(/class="reader-item"/g)].length,193);
console.log('PASS: all 193 final positions, source visibility, grading, shuffle and direct URL');
const mock=await boot({}, {course:'bank',data:bank,query:'&set=mock-final-1'});
const trial=mock.api.visibleQuestions();
assert.equal(trial.length,50);
assert.equal(trial.filter(q=>q.duplicateOf).length,20);
for(const [i,q] of trial.entries()){
 mock.click('[data-index]',String(i));
 assert.equal(q.originalNumber,i+1);
 assert.equal(mock.api.current().id,q.id);
 assert(mock.html.includes(q.source.label));
 assert(!mock.html.includes('data-slide-image'));
 assert.equal(mock.document.querySelectorAll('[data-answer]').length,4);
 mock.key(String(q.answer+1));
 assert(mock.html.includes('Chính xác · Đáp án'),q.id);
 assert(mock.html.includes(q.explanation),q.id);
 assert.equal(mock.html.includes('data-slide-image'),q.source.slides.length>0);
 for(const ref of q.source.references)assert(mock.html.includes(ref.url));
}
mock.click('[data-bank-set]','final-exam');
assert.equal(mock.api.visibleQuestions().length,193);
console.log('PASS: mock final 1, 50 questions, explanations, evidence and scope switch');
const word=await boot({}, {course:'bank',data:bank,query:'&set=nghiem-trac'});
const wordItems=word.api.visibleQuestions();
assert.equal(wordItems.length,191);
for(const [i,q] of wordItems.entries()){
 const number=i+1;
 const pos=number<=92?number:number===93?96:number<=96?number-1:number+2;
 const base=finalItems[pos-1];
 assert.equal(q.originalNumber,number);
 assert.equal(q.duplicateOf,base.duplicateOf||base.id);
 assert.equal(q.answer,base.answer);
 assert.deepEqual(q.choices,base.choices);
 assert.deepEqual(q.source.slides,base.source.slides);
 word.click('[data-index]',String(i));
 assert(word.html.includes(q.source.label));
 assert(!word.html.includes('data-slide-image'));
 word.key(String(q.answer+1));
 assert(word.html.includes('Chính xác · Đáp án'),q.id);
 assert(word.html.includes(q.explanation),q.id);
 assert.equal(word.html.includes('data-slide-image'),q.source.slides.length>0);
}
word.click('[data-mode]','reader');
assert.equal([...word.html.matchAll(/class="reader-item"/g)].length,191);
console.log('PASS: 191 Word positions, reviewed answers, source ordering and slide reveal');
const c6=await boot({}, {course:'hcm',data:hcm});
c6.click('[data-chapter]','6');
assert.equal(c6.api.visibleQuestions().length,48);
for(const [i,q] of c6.api.visibleQuestions().entries()){
 c6.click('[data-index]',String(i));
 assert(!c6.html.includes('data-slide-image'));
 c6.key(String(q.answer+1));
 const page=Number(q.source.sectionId.split('-p')[1]);
 assert(c6.html.includes('Chính xác · Đáp án'));
 assert(c6.html.includes(q.explanation),q.id);
 assert(c6.html.includes('Lý thuyết · trang '+q.source.theoryPage),q.id);
 if(!q.source.slides.length){assert(!c6.html.includes('data-slide-image'));continue;}
 assert(c6.html.includes('Chương 6 · Trang '+page+' ↗'));
 assert(c6.html.includes('/hcm-slides/chapter-6/page-'+String(page).padStart(3,'0')+'.webp'));
 assert(c6.html.includes('Bản chữ đã hiệu đính'));
 if(page===15){
  c6.click('[data-slide-open]');
  assert(c6.html.includes('Slide chương 6 · Trang 15/49'));
  assert(c6.html.includes('Liêm là trong sạch'));
  c6.click('[data-slide-close]');
 }
}
c6.click('[data-mode]','reader');
assert.equal(c6.document.querySelectorAll('[data-slide-open]').length,49);
console.log('PASS: chapter 6 explanations, slide links, reader and corrected text');
const c5=await boot({}, {course:'hcm',data:hcm});
c5.click('[data-chapter]','5');
assert.equal(c5.api.visibleQuestions().length,54);
for(const [i,q] of c5.api.visibleQuestions().entries()){
 c5.click('[data-index]',String(i));
 assert(!c5.html.includes('data-slide-image'));
 c5.key(String(q.answer+1));
 const page=Number(q.source.sectionId.split('-p')[1]);
 assert(c5.html.includes('Chính xác · Đáp án'));
 assert(c5.html.includes(q.explanation));
 assert(c5.html.includes('Lý thuyết · trang '+q.source.theoryPage),q.id);
 if(!q.source.slides.length){assert(!c5.html.includes('data-slide-image'));continue;}
 assert(c5.html.includes('Chương 5 · Trang '+page+' ↗'));
 assert(c5.html.includes('/hcm-slides/chapter-5/page-'+String(page).padStart(3,'0')+'.webp'));
 assert(c5.html.includes('Bản chữ đã hiệu đính'));
 if(page===24){
  c5.click('[data-slide-open]');
  assert(c5.html.includes('Slide chương 5 · Trang 24/30'));
  assert(c5.html.includes('Mặt trận nhân dân Á – Phi'));
  c5.click('[data-slide-close]');
 }
}
c5.click('[data-mode]','reader');
assert.equal(c5.document.querySelectorAll('[data-slide-open]').length,30);
console.log('PASS: all chapter 5 explanations, slide links, reader and diagram viewer');
const c4=await boot({}, {course:'hcm',data:hcm});
c4.click('[data-chapter]','4');
assert.equal(c4.api.visibleQuestions().length,78);
for(const [i,q] of c4.api.visibleQuestions().entries()){
 c4.click('[data-index]',String(i));
 assert(!c4.html.includes('data-slide-image'));
 c4.click('[data-answer]',String(q.answer));
 const page=Number(q.source.sectionId.split('-p')[1]);
 assert(c4.html.includes('Chính xác · Đáp án'));
 assert(c4.html.includes('Lý thuyết · trang '+q.source.theoryPage),q.id);
 if(!q.source.slides.length){assert(!c4.html.includes('data-slide-image'));continue;}
 assert(c4.html.includes('Chương 4 · Trang '+page+' ↗'));
 assert(c4.html.includes('/hcm-slides/chapter-4/page-'+String(page).padStart(3,'0')+'.webp'));
 assert(c4.html.includes('Bản chữ đã hiệu đính'));
 if(page===33)assert(c4.html.includes('333 đại biểu'));
}
c4.click('[data-mode]','reader');
assert.equal(c4.document.querySelectorAll('[data-slide-open]').length,44);
console.log('PASS: chapter 4 answers, source links, image paths, corrected transcripts and reader');
assert(!hcmImages.html.includes('data-slide-image'));
hcmImages.click('[data-answer]',String(hcmImages.api.current().answer));
assert(hcmImages.html.includes('/hcm-slides/chapter-1/page-002.webp'));
assert(hcmImages.html.includes('Chương 1 · Trang 2 ↗'));
assert(hcmImages.html.includes('class="practice-explanation"'));
assert(!hcmImages.html.includes('data-study="evidence"'),'No separate click to reveal the explanation');
hcmImages.click('[data-practice-retry]','question');
assert(!hcmImages.html.includes('data-slide-image'));
hcmImages.click('[data-mode]','reader');
assert.equal(hcmImages.document.querySelectorAll('[data-slide-open]').length,254,'HCM reader shows all original chapter 1–6 images');
console.log('PASS: 30 preserved exam positions, 348 deduplicated items, variant-aware progress/bookmarks, direct/context/absent evidence, image privacy, modal navigation and original PDF reader');

for(const [course,data] of [['cnxh',raw],['hcm',hcm],['bank',bank]]){
 const retry=await boot({}, {course,data,shuffleOptions:true});
 const q=retry.api.current(),key=retry.api.storageKey;
 retry.click('[data-answer]',String((q.answer+1)%4));
 let oldPosition=q.answer;
 for(let round=0;round<2;round++){
  retry.click('[data-practice-retry]',round===0?'wrong':round===1?'visible':'question');
  const order=[...retry.api.state.practiceOrders[q.id]],position=order.indexOf(q.answer);
  assert.deepEqual(order.slice().sort(),[0,1,2,3]);
  assert.notEqual(position,oldPosition,'Correct answer must move on every retry');
  assert(!retry.html.includes('answer-box error'));
  assert.equal(retry.api.overall(),1,'Retry preserves completion');
  const restored=await boot({[key]:retry.memory.get(key)},{course,data});
  assert.deepEqual([...restored.api.state.practiceOrders[q.id]],order,'Reload preserves displayed option order');
  retry.key(String(position+1));
  assert.equal(retry.api.state.answers[q.id],q.answer,'Keyboard maps visible letter to original answer');
  assert(retry.html.includes(`Chính xác · Đáp án ${'ABCD'[position]}`));
  oldPosition=position;
 }
 const order=Array.from(retry.api.state.practiceOrders[q.id]);
 retry.click('[data-practice-retry]','question');
 assert.deepEqual(Array.from(retry.api.state.practiceOrders[q.id]),order,'Single retry keeps the current ordering');
}
console.log('PASS: opt-in answer shuffle across all tracks, saved ordering, and keyboard grading');

// A full pass, repeated repairs, and another independent pass.
const studyBoot=memory=>boot(memory,{course:'hcm',data:hcm});
let session=await studyBoot({});
session.click('[data-chapter]','1');
session.click('[data-bookmark]');
const originalIds=Array.from(session.api.visibleQuestions(),q=>q.id);
const answerCurrent=(ui,wrong=false)=>{
 const q=ui.api.current();
 ui.click('[data-answer]',String(wrong?(q.answer+1)%q.choices.length:q.answer));
};
const reloadSession=async ui=>studyBoot(Object.fromEntries(ui.memory));
for(const [size,misses] of [[18,8],[8,3],[3,1],[1,0]]){
 const ids=Array.from(session.api.visibleQuestions(),q=>q.id);
 assert.equal(ids.length,size);
 for(let i=0;i<size;i++){
  assert.equal(session.api.current().id,ids[i]);
  answerCurrent(session,i<misses);
  if(i+1<size)session.click('[data-nav]','1');
 }
 assert(session.html.includes('class="round-result"'));
 assert.equal(session.api.state.study.history[0].correct,size-misses);
 if(!misses)break;
 session.click('[data-study]','repair');
 const next=Array.from(session.api.visibleQuestions(),q=>q.id);
 assert.deepEqual(next.slice().sort(),ids.slice(0,misses).sort());
 assert(!session.html.includes('answer-box error'));
 session=await reloadSession(session);
 assert.deepEqual(Array.from(session.api.visibleQuestions(),q=>q.id),next);
 assert.equal(session.api.state.practiceAnswers[next[0]],undefined);
}
assert(session.html.includes('Đã sửa hết câu sai'));
assert.deepEqual(Array.from(session.api.state.study.history,h=>h.correct),[1,2,5,10]);
session.click('[data-study]','mixed');
const mixedIds=Array.from(session.api.visibleQuestions(),q=>q.id);
assert.notDeepEqual(mixedIds,originalIds);
assert.deepEqual(mixedIds.slice().sort(),originalIds.slice().sort());
assert.equal(session.api.overall(),18);
assert.equal(session.api.state.bookmarks[0],originalIds[0]);
assert(mixedIds.every(id=>session.api.state.practiceAnswers[id]===undefined));
session.click('[data-index]','17');
answerCurrent(session);
session.click('[data-study]','missing');
assert.equal(session.api.current().id,mixedIds[0]);
session.click('[data-index]','11');
session.click('[data-review]','saved');
session.click('[data-review]','all');
assert.equal(session.api.current().id,mixedIds[11]);
session.click('[data-study]','quick');
assert.equal(session.api.visibleQuestions().length,10);
session=await reloadSession(session);
session.click('[data-study]','resume');
assert.equal(session.api.current().id,mixedIds[11]);
assert.equal(session.api.state.practiceAnswers[mixedIds[17]],hcmById[mixedIds[17]].answer);
assert.equal(session.api.state.study.history.at(-1).correct,10);
console.log('PASS: 18 → 8 → 3 → 1 → 0, immutable first score, shuffled restart, skipped questions, saved filter and resumed quick practice');

const legacyIds=originalIds.slice(0,8);
const legacyAnswers=Object.fromEntries(originalIds.map(id=>[id,hcmById[id].answer]));
for(const id of legacyIds)legacyAnswers[id]=(legacyAnswers[id]+1)%4;
let migrated=await studyBoot({[session.api.storageKey]:JSON.stringify({chapter:1,answers:legacyAnswers,
 practiceAnswers:Object.fromEntries(originalIds.slice(8).map(id=>[id,legacyAnswers[id]])),
 review:'wrong',reviewIds:legacyIds,bookmarks:[originalIds[9]]})});
assert.equal(migrated.api.visibleQuestions().length,8);
assert.equal(migrated.api.overall(),18);
assert(migrated.html.includes('Sửa sai · Vòng 1 · 0/8'));
migrated.click('[data-practice-retry]','visible');
assert.equal(migrated.api.visibleQuestions().length,18);
assert.equal(migrated.api.state.study.history.length,0);
assert.equal(migrated.api.state.bookmarks[0],originalIds[9]);
assert.deepEqual({...migrated.api.state.study.legacy},legacyAnswers);
console.log('PASS: legacy partial repair migration preserves prior answers, completion and bookmarks');

const repeated=await studyBoot({});
repeated.click('[data-chapter]','1');
repeated.click('[data-study]','quick');
for(let i=0;i<10;i++){
 answerCurrent(repeated,i===0);
 if(i<9)repeated.click('[data-nav]','1');
}
repeated.click('[data-study]','repair');
const repeatedId=repeated.api.current().id;
answerCurrent(repeated,true);
repeated.click('[data-study]','repair');
assert.equal(repeated.api.current().id,repeatedId);
assert.equal(repeated.api.state.practiceAnswers[repeatedId],undefined);
answerCurrent(repeated);
assert(repeated.html.includes('Đã sửa hết câu sai'));
assert.equal(repeated.api.state.study.cards[repeatedId].misses,2);
repeated.api.state.study.cards[repeatedId].due=Date.now()-1;
repeated.click('[data-study]','resume');
repeated.click('[data-study]','due');
assert.equal(repeated.api.current().id,repeatedId);
answerCurrent(repeated);
assert.equal(repeated.api.state.study.cards[repeatedId].step,1);
repeated.click('[data-mode]','reader');
repeated.click('[data-chapter]','3');
assert.equal(repeated.api.state.mode,'reader');
assert.equal((await reloadSession(repeated)).api.state.mode,'reader');
console.log('PASS: one persistent mistake, due review, spaced interval and reader mode across chapters');

for(const [course,data] of [['cnxh',raw],['hcm',hcm],['bank',bank]]){
 const recap=await boot({},{course,data});
 const q=recap.api.current();
 recap.click('[data-answer]',String((q.answer+1)%q.choices.length));
 recap.key('d');
 const start=recap.api.current(),s=recap.api.state;
 const scores=state=>JSON.stringify([state.study,state.answers,state.practiceAnswers,state.bankResults,state.practiceOrders]);
 const previousScores=scores(s);
 recap.click('[data-mode]','recap');
 assert.equal(recap.api.current().id,start.id);
 assert(recap.html.includes('class="recap-answer"'));
 assert(recap.html.includes('class="answer-box recap-explanation"'));
 assert(!recap.html.includes('data-answer='));
 assert(!recap.html.includes('class="evidence-placeholder"'));
 assert(!recap.key('1'));
 assert(recap.key('d'));
 assert(recap.key('ArrowLeft'));
 recap.click('[data-review]','wrong');
 assert.equal(recap.api.current().id,q.id);
 assert.equal(recap.api.visibleQuestions().length,1);
 if(course==='bank'){
  recap.click('[data-review]','all');
  const idx=recap.api.visibleQuestions().findIndex(item=>item.choices[item.answer]==='Cả ba nội dung còn lại');
  recap.click('[data-index]',String(idx));
  assert.equal((recap.html.match(/data-recap-choice=/g)||[]).length,3);
  recap.click('[data-bank-kind]','essay');
  assert(recap.html.includes('Gợi ý trả lời'));
  assert(!recap.html.includes('class="recap-answer"'));
 }else recap.click('[data-chapter]','3');
 const again=await boot(Object.fromEntries(recap.memory),{course,data});
 assert.equal(again.api.state.mode,'recap');
 assert.equal(again.api.current().id,recap.api.current().id);
 again.click('[data-mode]','quiz');
 assert.equal(again.api.current().id,start.id);
 assert.equal(scores(again.api.state),previousScores);
}
console.log('PASS: read-only recap across both courses and bank, filters, combined answers, essays and practice restoration');

const keptId='hcm-c1-q001',retiredId='hcm-c1-q002';
const oldSession={
 chapter:1,index:29,answers:{[keptId]:2,[retiredId]:1},bookmarks:[keptId,retiredId],
 examId:'hcm-chapter3-1',examHistory:{'hcm-chapter3-1':[{score:24}]},
 study:{slots:{'text/1':{ids:[retiredId,keptId]}},cards:{[keptId]:{misses:2}},history:[],serial:1,readers:{}}
};
const revised=await studyBoot({[hcmStorageKey]:JSON.stringify(oldSession)});
assert.equal(revised.api.visibleQuestions().length,18);
assert.equal(revised.api.overall(),1);
assert.equal(revised.api.current().id,keptId);
assert.deepEqual([...revised.api.state.bookmarks],[keptId]);
assert.equal(revised.api.state.study.cards[keptId].misses,2);
assert.equal(revised.api.state.examId,null);
assert.equal(revised.api.state.examHistory['hcm-chapter3-1'][0].score,24);
revised.click('[data-mode]','recap');
const noteIndex=revised.api.visibleQuestions().findIndex(q=>q.id==='hcm-c1-n001');
revised.click('[data-index]',String(noteIndex));
assert(revised.html.includes('Lý thuyết · trang 3'));
assert(!revised.html.includes('data-slide-image'));
assert.equal(revised.api.overall(),1);
console.log('PASS: revised syllabus preserves retained progress, isolates old tests and reveals note-only evidence in recap');
// The current CNXH course and the archived midterm must never share answers.
{
 const data=JSON.parse(await fs.readFile(new URL('../dist/cnxh-data.json',import.meta.url),'utf8'));
 const full=await boot({[oldKey]:{chapter:4,source:'slide'}},{course:'full',data});
 assert.equal(full.api.state.source,'doc');
 assert.equal(full.api.visibleQuestions().length,115);
 assert(!full.html.includes('data-mode="exam"'));
 assert.notEqual(full.api.storageKey,quiet.api.storageKey);
 full.click('[data-answer]',String(full.api.current().answer));
 assert(full.html.includes('Mở Google Docs'));
 const images=new Map(data.slidePages.map(p=>[p.file+'::'+p.slide,p.image]));
 assert.equal(images.size,539);
 for(const q of data.questions){
  assert(q.choices[q.answer]);
  if(q.source.kind==='doc')continue;
  for(const n of [q.source.page,...q.source.related]){
   const img=images.get(q.source.file+'::'+n);
   assert(img,q.id);
   await fs.access(new URL('../dist'+img,import.meta.url));
  }
 }
 for(const [kind,total,chapter,count] of [['slide',374,7,37],['pdf',157,4,37]]){
  full.click('[data-source]',kind);
  assert.equal(full.api.visibleQuestions().length,total);
  full.click('[data-chapter]',String(chapter));
  assert.equal(full.api.visibleQuestions().length,count);
  const q=full.api.current();
  assert(!full.html.includes('data-slide-open'));
  full.click('[data-answer]',String(q.answer));
  assert(full.html.includes(images.get(q.source.file+'::'+q.source.page)));
 }
 assert.equal(full.api.overall(),3);
 console.log('PASS: CNXH course, archive isolation, source and chapter filters, all evidence images');
}

{
 const data=JSON.parse(await fs.readFile(new URL('../dist/cnxh-data.json',import.meta.url),'utf8'));
 const opts={course:'full',data};
 let page=await boot({},opts);
 page.click('[data-chapter]','1');
 const firstId=page.api.current().id;
 page.click('[data-nav]','1');
 for(let i=0;i<5;i++){
  page.click('[data-answer]','0');
  if(!i){
   page.click('[data-practice-retry]','question');
   page.click('[data-answer]','1');
   assert(page.html.includes('Hôm nay · 1 câu'));
  }
  if(i<4)page.click('[data-nav]','1');
 }
 assert(page.html.includes('Nghỉ 1 phút'));
 assert.equal(page.api.state.study.history.length,0);
 page=await boot(Object.fromEntries(page.memory),opts);
 assert(page.html.includes('Chặng tiếp theo có 2 câu'));
 page.click('[data-nav]','1');
 assert(page.html.includes('0/2'));
 page.click('[data-answer]','0');
 page.key('ArrowRight');
 assert.equal(page.api.current().id,firstId);
 page.click('[data-answer]','0');
 assert.equal(page.api.state.study.history.length,1);
 assert.equal(page.api.state.study.history[0].total,7);
 assert(page.html.includes('Hôm nay · 7 câu'));
 console.log('PASS: focus stages, retries, daily count, resume, skipped questions and full-round scoring');
}

{
 const {questions}=JSON.parse(await fs.readFile(new URL('../dist/cnxh-data.json',import.meta.url),'utf8'));
 const practice=questions.filter(q=>['doc','slide','de','video'].includes(q.source.kind));
 for(const q of practice){
  assert.doesNotMatch(q.question,/slide|tài liệu|ghi chú|bài giảng|bản tổng hợp|ghi chép|sơ đồ|biểu đồ|theo bảng|trong bảng|trong bài\b|cuối chương|theo mục \d|trong mục \d|theo phần /iu,q.id);
 }
 for(const id of ['cn-0-23','cn-0-24','cn-2-35']){
  assert.match(practice.find(q=>q.id===id).question,/giai cấp công nhân hiện đại/i);
 }
 console.log('PASS: standalone CNXH question stems across Google Docs and slides');
}

{
 const data=JSON.parse(await fs.readFile(new URL('../dist/cnxh-data.json',import.meta.url),'utf8'));
 const page=await boot({},{course:'full',data,query:'?track=de'});
 const items=page.api.visibleQuestions();
 assert.equal(items.length,724);
 assert.equal(new Set(items.map(q=>q.chapter)).size,7);
 assert.equal(items.reduce((n,q)=>n+q.source.refs.length,0)+data.de.pending.reduce((n,q)=>n+q.refs.length,0),1010);
 assert.equal(data.de.notes.reduce((n,q)=>n+q.refs.length,0),540);
 assert(items.every(q=>q.choices.length===4&&q.choices[q.answer]));
 assert(!page.html.includes('data-slide-open'));
 page.click('[data-answer]','1');
 assert(page.html.includes('de.pdf::2'));
 page.click('[data-mode]','reader');
 assert(page.html.includes('Trả lời ngắn (503)'));
 page.click('[data-de-review]','pending');
 assert(page.html.includes('Cần đối chiếu (97)'));
 assert.equal(page.api.overall(),1);
 console.log('PASS: TDMU source positions, practice, evidence, short answers and ungraded review');
}

{
 const data=JSON.parse(await fs.readFile(new URL('../dist/cnxh-data.json',import.meta.url),'utf8'));
 const page=await boot({},{course:'full',data,query:'?track=video'});
 const items=page.api.visibleQuestions();
 assert.equal(items.length,49);
 assert.equal(new Set(items.map(q=>q.chapter)).size,7);
 assert(items.every((q,i)=>q.id==='video-'+(i+2)&&q.choices.length===4&&q.choices[q.answer]&&q.explanation));
 assert(!page.html.includes('data-slide-open'));
 page.click('[data-answer]','2');
 assert(page.html.includes('Bo_50_Cau_Hoi_CNXHKH.pdf::1'));
 page.click('[data-mode]','reader');
 assert(page.html.includes('Câu gốc 1 · Không tính điểm'));
 assert.equal(page.api.overall(),1);
 console.log('PASS: 49 graded video questions, 7 chapters, incomplete first item only in reader');
}
