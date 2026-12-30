import { mountInk, inkShortcut } from './ink.js';

const $ = (s, root = document) => root.querySelector(s);
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const isHcm = (window.location?.search || '').replace(/^\?/, '').split('&').includes('course=hcm');
const isBank = isHcm && (window.location?.search || '').replace(/^\?/, '').split('&').includes('track=bank');
const archive = !isHcm && window.location.search.slice(1).split('&').includes('track=archive');
const fullCourse = !isHcm && !archive;
const cnxhTracks = {
 doc:['Google Docs','Vở và slide · 7 chương'],
 slide:['Slide bài giảng','269 slide · 7 chương'],
 pdf:['Đề tổng hợp','Chương 2, 3, 4 và 6'],
 de:['Đề TDMU','Thủ Dầu Một · 7 chương'],
 video:['Đề 50 câu','Đề trực tuyến · 49 câu chấm điểm'],
};
const letters = ['A','B','C','D','E'];
const raw = await fetch(isBank ? '/hcm-bank-data.json' : isHcm ? '/hcm-data.json' : fullCourse ? '/cnxh-data.json' : '/data.json').then(r => { if(!r.ok) throw Error('Không tải được học liệu'); return r.json(); });
const courseName = isHcm ? raw.course.name : 'Chủ nghĩa xã hội khoa học';
const cnxhChapters = {1:'Nhập môn CNXHKH',2:'Sứ mệnh lịch sử của giai cấp công nhân',3:'Chủ nghĩa xã hội và thời kỳ quá độ',4:'Dân chủ và nhà nước XHCN',5:'Cơ cấu xã hội và liên minh giai cấp',6:'Dân tộc và tôn giáo',7:'Gia đình trong thời kỳ quá độ'};
const chapterNames = fullCourse ? cnxhChapters : isHcm ? Object.fromEntries(raw.chapters.map(item=>[item.id,item.title])) : {1:'Nhập môn chủ nghĩa xã hội khoa học',2:'Sứ mệnh lịch sử của giai cấp công nhân',3:'Chủ nghĩa xã hội và thời kỳ quá độ',4:'Dân chủ và nhà nước xã hội chủ nghĩa'};
document.title = `Đại cương | ${courseName}`;
const all = raw.questions;
const theoryFocus = [
 'Ưu tiên chương 2 và 4. Mỗi câu đều có số trang đối chiếu trong bản lý thuyết. Phần văn hóa 6.1 được lược khỏi bài luyện.',
 'Trọng tâm chương 1 · Định nghĩa, các kỳ đại hội, đối tượng, phương pháp nghiên cứu và ý nghĩa học tập.',
 'Trọng tâm chương 2 · Ba cơ sở, năm giai đoạn, bí danh, địa danh, tổ chức và tác phẩm gắn với từng mốc.',
 'Trọng tâm chương 3 · Hai tuyên ngôn, năm luận điểm, đặc trưng và động lực của CNXH, thời kỳ quá độ và độc lập dân tộc.',
 'Trọng tâm chương 4 · Quy luật ra đời, vai trò và nguyên tắc xây dựng Đảng. Phân biệt bản chất, pháp quyền và kiểm soát quyền lực nhà nước.',
 'Trọng tâm chương 5 · Lực lượng đoàn kết, điều kiện, nguyên tắc, các hình thức Mặt trận và đoàn kết quốc tế.',
 'Trọng tâm chương 6 · Chuẩn mực và nguyên tắc rèn luyện đạo đức, vai trò con người và chiến lược trồng người. Bỏ mục 6.1.',
];
const practiceTotal = isBank ? all.filter(q=>!q.duplicateOf&&Number.isInteger(q.answer)).length : all.length;
const byId = Object.fromEntries(all.map(q => [q.id, q]));
const examForms = raw.examForms || [];
const slideKey=(file,page)=>`${file}::${page}`;
const slidesByKey=Object.fromEntries(raw.slidePages.map(page=>[slideKey(page.file,page.slide),page]));
let slideViewer=null,slideZoom=1;
const storageKey = `dai-cuong-${isBank?'hcm-bank':isHcm?'hcm':'cnxh'}-${raw.questionRevision || 'v1'}`;
let stored = {}, previous = {};
try { stored = JSON.parse(localStorage.getItem(storageKey)) || {}; } catch {}
const linkedPractice=fullCourse&&['de','video'].find(kind=>window.location.search.slice(1).split('&').includes('track='+kind));
if(linkedPractice&&stored.source!==linkedPractice){
 Object.assign(stored,{source:linkedPractice,chapter:0,index:stored.study?.slots?.[linkedPractice+'/0']?.index||0,mode:'quiz',review:'all',search:'',reviewIds:null});
}
const linkedSet=isBank && raw.sets.find(set=>set.period==='final' && window.location.search.replace(/^\?/,'').split('&').includes('set='+set.id));
if(linkedSet && stored.bankScope!==linkedSet.id){
 if(stored.mode==='recap')stored.recapHome=null;
 Object.assign(stored,{bankScope:linkedSet.id,bankKind:'all',index:0,review:'all',reviewIds:null,search:''});
}
try { if(archive)previous = JSON.parse(localStorage.getItem('dai-cuong-cnxh-v1')) || {}; } catch {}
const previousExamScores = Object.fromEntries(examForms.map(form=>{
 const attempt=previous.examAttempts?.[form.id],scores=(previous.examHistory?.[form.id]||[]).map(item=>item.score);
 if(attempt?.submittedAt)scores.push(form.questionIds.reduce((n,id)=>n+(attempt.answers?.[id]===byId[id].answer),0));
 return [form.id,scores.length?Math.max(...scores):null];
}));
const hasPreviousWork=Object.keys(previous.answers||{}).length>0||Object.keys(previous.examAttempts||{}).length>0||Object.keys(previous.examHistory||{}).length>0;
const state = {source:isBank?'bank':isHcm?'text':stored.source || previous.source || 'doc',chapter:isBank?0:stored.chapter ?? previous.chapter ?? 0,mode:stored.mode==='exam'&&!isBank?'exam':stored.mode==='reader'?'reader':'quiz',search:stored.search||'',index:stored.index || 0,answers:stored.answers || {},practiceAnswers:{...(stored.practiceAnswers ?? stored.answers ?? {})},bookmarks:(stored.bookmarks ?? previous.bookmarks ?? []).filter(id=>byId[id]),review:['all','wrong','saved'].includes(stored.review)?stored.review:'all',reviewIds:Array.isArray(stored.reviewIds)?stored.reviewIds.filter(id=>byId[id]):null,examId:stored.examId || null,examAttempts:stored.examAttempts || {},examHistory:stored.examHistory || {},confirmSubmit:false,reviewNotice:hasPreviousWork&&!stored.reviewNoticeDismissed,bankResults:stored.bankResults||{},bankScope:stored.bankScope||'all',bankKind:stored.bankKind==='pending'?'checked':['all','mcq','checked','essay'].includes(stored.bankKind)?stored.bankKind:'all',bankRevealed:Array.isArray(stored.bankRevealed)?stored.bankRevealed.filter(id=>byId[id]):[]};
state.practiceOrders=stored.practiceOrders||{};
let recapHome=stored.mode==='recap'?stored.recapHome:null;
if(recapHome)state.mode='recap';
function onQuestionPage(){return state.mode==='quiz'||state.mode==='recap';}
function switchMode(mode){
 if(mode===state.mode)return;
 stopReading();
 if(mode==='recap'){
  const {source,chapter,bankScope,bankKind,review,reviewIds,search,index}=state;
  recapHome={source,chapter,bankScope,bankKind,review,reviewIds,search,index};
  const start=visibleQuestions()[index];
  state.mode=mode;
  state.index=Math.max(0,visibleQuestions().findIndex(q=>q.id===start?.id));
 }else if(recapHome){
  Object.assign(state,recapHome);
  recapHome=null;
 }
 state.mode=mode;
 state.confirmSubmit=false;
 render({position:onQuestionPage()?'question':'top',resetEvidence:true});
}
function save(){try{localStorage.setItem(storageKey,JSON.stringify({recapHome,study,source:state.source,chapter:state.chapter,index:state.index,search:state.search,answers:state.answers,practiceAnswers:state.practiceAnswers,practiceOrders:state.practiceOrders,bookmarks:state.bookmarks,review:state.review,reviewIds:state.reviewIds,mode:state.mode,examId:state.examId,examAttempts:state.examAttempts,examHistory:state.examHistory,reviewNoticeDismissed:!state.reviewNotice,bankResults:state.bankResults,bankScope:state.bankScope,bankKind:state.bankKind,bankRevealed:state.bankRevealed}));}catch{
 const notice=$('#save-error');
 if(notice)notice.hidden=false;
}}
// A study round is separate from lifetime answers and timed exams.
const study = state.study = stored.study || {
 slots:{}, history:[], cards:{}, readers:{}, serial:0
};
// A smaller syllabus changes the order and membership of rounds, never the answers of retained IDs.
if(raw.practiceEdition && study.edition!==raw.practiceEdition){
 if(stored.study){
  study.slots={};
  state.index=0;
  if(recapHome)recapHome.index=0;
 }
 if(!examForms.some(form=>form.id===state.examId))state.examId=null;
 study.edition=raw.practiceEdition;
}
function scopeKey(){return isBank ? state.bankScope+'/'+state.bankKind : state.source+'/'+state.chapter;}
function slot(){return study.slots[scopeKey()] ??= {index:0,first:{},paused:[]};}
// Older versions only stored the latest results. Never invent a first-pass score.
if(!stored.study&&Object.keys(state.answers).length){
 study.legacy={...state.answers};
 if(state.review==='wrong'&&state.reviewIds?.length){
  const ids=visibleQuestions().filter(graded).map(q=>q.id);
  if(ids.length&&ids.some(id=>state.practiceAnswers[id]===undefined)){
   Object.assign(slot(),{ids,original:scopeQuestions().filter(graded).map(q=>q.id),round:1,session:++study.serial});
   clearFilters();
  }
 }
}
let offerResume=true;
function browsing(){return state.review!=='all'||!!state.search;}
function graded(q){return Number.isInteger(q.answer);}
function shuffled(ids){
 const copy=ids.slice();
 for(let i=copy.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1));
  [copy[i],copy[j]]=[copy[j],copy[i]];
 }
 if(copy.length>1&&copy.every((id,i)=>id===ids[i]))copy.push(copy.shift());
 return copy;
}
function roundInfo(qs){
 const s=slot(), items=qs.filter(graded);
 const answer=q=>s.first[q.id]??state.practiceAnswers[q.id];
 const missing=items.filter(q=>answer(q)===undefined);
 const wrong=items.filter(q=>answer(q)!==undefined&&answer(q)!==q.answer);
 const total=items.length, done=total-missing.length;
 return {total,done,wrong,missing,correct:done-wrong.length,complete:total>0&&total===done};
}
function labelScope(){
 return isBank?bankScopeName():[isHcm?'Theo slide':fullCourse?cnxhTracks[state.source][0]:state.source==='doc'?'Ghi chú':'Slide',state.chapter?'Chương '+state.chapter:'Tất cả chương'].join(' · ');
}
function rememberScore(qs){
 if(browsing())return;
 const s=slot(),info=roundInfo(qs);
 if(!info.complete||s.logged)return;
 if(!s.ids&&study.legacy&&qs.some(q=>graded(q)&&s.first[q.id]===undefined&&q.id in study.legacy))return;
 s.logged=true;
 s.finishedAt=qs[state.index]?.id;
 study.history.unshift({when:Date.now(),label:labelScope(),round:s.round||0,total:info.total,correct:info.correct,session:s.session??=++study.serial,
  wrong:info.wrong.map(q=>q.id),mixed:!!s.mixed});
}
function recordChoice(q,choice){
 offerResume=false;
 const s=slot();
 if(!browsing()||!s.ids||s.ids.includes(q.id))s.first[q.id]??=choice;
 const c=study.cards[canonicalId(q)]??={misses:0};
 if(choice!==q.answer){
  c.misses++;
  c.step=0;
 }else if(c.due&&Date.now()>=c.due)c.step=Math.min(2,(c.step||0)+1);
 if(c.misses||c.unsure||c.due)c.due=Date.now()+[1,3,7][c.step||0]*86400000;
}
function snapshot(){
 const {paused,saved,home,...progress}=slot();
 const answers={},orders={};
 for(const {id} of scopeQuestions()){
  if(state.practiceAnswers[id]!==undefined)answers[id]=state.practiceAnswers[id];
  if(state.practiceOrders[id])orders[id]=state.practiceOrders[id];
 }
 return {...progress,index:home??state.index,answers,orders};
}
function restoreProgress(saved,paused){
 const {answers,orders,...progress}=saved;
 study.slots[scopeKey()]={...progress,paused};
 state.index=progress.index;
 const scope=scopeQuestions();
 for(const q of scope){
  delete state.practiceAnswers[q.id];
  delete state.practiceOrders[q.id];
 }
 Object.assign(state.practiceAnswers,answers);
 Object.assign(state.practiceOrders,orders);
 clearFilters();
}
function clearFilters(){delete study.undo;state.search='';state.review='all';state.reviewIds=null;}
function switchScope(change){
 if(state.mode==='recap'){
  change();
  reviewFilter('all');
  return;
 }
 const s=slot();
 offerResume=true;
 s.index=s.home??state.index;
 if(s.ids||(!isBank&&Object.keys(s.first).length)){
  s.saved=snapshot();
 }
 delete s.home;
 change();
 clearFilters();
 const next=slot();
 if(next.saved){
  const saved=next.saved;
  delete next.saved;
  restoreProgress(saved,next.paused);
 }else state.index=next.index;
 render({position:state.mode==='quiz'?'question':'top',resetEvidence:true});
}
function mainQuestions(){return slot().ids?.map(id=>byId[id]).filter(Boolean)??scopeQuestions();}
function beginRound(ids,{repair=false,mix=false,options=false,temporary=false}={}){
 if(!ids.length)return;
 const s=slot(),base=mainQuestions(),info=roundInfo(base);
 const continuing=repair&&info.complete&&!browsing()&&!temporary;
 rememberScore(base);
 if(!continuing&&(info.done&&!info.complete||temporary||s.round&&info.wrong.length||s.ids&&!info.complete&&s.index)){
  s.paused.push(snapshot());
 }
 const next={
  ids:mix?shuffled(ids):ids.slice(),index:0,first:{},paused:s.paused,mixed:mix,
  round:repair?(continuing?s.round||0:0)+1:0,
  fromFilter:continuing?s.fromFilter:browsing(),
  session:continuing&&s.session?s.session:++study.serial,
  original:continuing?s.original||base.filter(graded).map(q=>q.id):ids.slice(),
  initial:continuing?(s.round?s.initial:s.logged?info.correct:undefined):undefined
 };
 study.slots[scopeKey()]=next;
 clearFilters();
 state.index=0;
 for(const id of ids){
  delete state.practiceAnswers[id];
  if(options)shufflePractice(byId[id]);
  else delete state.practiceOrders[id];
 }
 render({position:'question',resetEvidence:true});
}
function resumeRound(){
 const s=slot(),saved=s.paused.pop();
 if(!saved)return;
 const info=roundInfo(mainQuestions());
 if(info.done&&(!info.complete||info.wrong.length))s.paused.unshift(snapshot());
 restoreProgress(saved,s.paused);
 render({position:'question',resetEvidence:true});
}
function quickPool(sort=true){
 const unique=new Map();
 for(const q of scopeQuestions().filter(graded))if(!unique.has(canonicalId(q)))unique.set(canonicalId(q),q);
 if(!sort)return [...unique.values()];
 const priority=q=>{
  const card=study.cards[canonicalId(q)];
  return card?.due<=Date.now()?0:isWrong(q)||card?.misses?1:card?.unsure?2:latestAnswer(q)===undefined?3:4;
 };
 return [...unique.values()].sort((a,b)=>priority(a)-priority(b));
}
const hidePositionKey='dai-cuong-hide-position';
let hidePosition=false;
try{hidePosition=localStorage.getItem(hidePositionKey)==='1';}catch{}
function positionToggle(){
 return `<button class="outline-button position-toggle" data-position-toggle aria-pressed="${hidePosition}" title="Ẩn hoặc hiện số thứ tự câu và số câu đã làm trong lượt">${hidePosition?'Hiện số câu':'Ẩn số câu'}</button>`;
}
function activeChapters(){
 if(!fullCourse||state.source!=='pdf')return chapterNames;
 const available=new Set(sourceQuestions().map(q=>q.chapter));
 return Object.fromEntries(Object.entries(chapterNames).filter(([k])=>available.has(Number(k))));
}
function nextChapter(){return Object.keys(activeChapters()).map(Number).find(n=>n>state.chapter);}
// A stage only changes presentation and forward navigation. Keep the whole
// round intact for scoring, skipped questions, retries and saved progress.
function focusSize(){
 return study.focusSize??(fullCourse?5:0);
}
function focusing(){
 return state.mode==='quiz'&&!browsing()&&focusSize()>0;
}
function localDay(){
 const now=new Date();
 return [now.getFullYear(),now.getMonth()+1,now.getDate()].join('-');
}
function countToday(q){
 const date=localDay();
 if(study.today?.date!==date)study.today={date,ids:{}};
 study.today.ids[canonicalId(q)]=true;
}
function todayCount(){
 return study.today?.date===localDay()?Object.keys(study.today.ids).length:0;
}
function stageProgress(r,q){
 const size=focusSize(),mark=slot().milestone;
 const finished=r.complete||!!(mark&&mark.id===q.id&&mark.size===size&&mark.done===r.done&&state.practiceAnswers[q.id]!==undefined);
 const start=Math.floor(Math.max(0,r.done-(finished?1:0))/size)*size;
 return {done:r.done-start,total:Math.min(size,r.total-start),finished};
}
function renderStage(stage){
 const {done,total}=stage;
 const text=done===total?'Xong chặng':done?'Còn '+(total-done)+' câu trong chặng':'Chặng mới';
 return `<div class="focus-stage">
  <div class="stage-heading"><strong aria-live="polite">${text}</strong><small>Hôm nay · ${todayCount()} câu</small><span>${done}/${total}</span></div>
  <div class="stage-steps" aria-hidden="true">${Array.from({length:total},(_,i)=>`<i class="${i<done?'filled':''}"></i>`).join('')}</div>
 </div>`;
}
function renderPace(){
 return `<select class="pace" aria-label="Số câu mỗi chặng" title="Chia chặng để học hết lượt, giữ nguyên tiến độ">
  ${[5,10,15,0].map(n=>`<option value="${n}" ${focusSize()===n?'selected':''}>${n?n+' câu/chặng':'Toàn lượt'}</option>`).join('')}
 </select>`;
}
function nextUnanswered(qs){
 const missing=new Set(roundInfo(qs).missing);
 const next=qs.findIndex((q,i)=>i>state.index&&missing.has(q));
 return next>=0?next:qs.findIndex(q=>missing.has(q));
}
function advancePractice(){
 const qs=visibleQuestions();
 if(focusing()&&state.practiceAnswers[qs[state.index]?.id]!==undefined){
  const next=nextUnanswered(qs);
  if(next>=0)return navigatePractice(next);
 }
 if(state.index<qs.length-1)navigatePractice(state.index+1);
}
function takeBreak(){
 stopReading();
 const dialog=$('.focus-break'),end=Date.now()+60000;
 dialog.showModal();
 const timer=setInterval(()=>{
  if(!dialog.isConnected)return clearInterval(timer);
  const left=Math.max(0,Math.ceil((end-Date.now())/1000));
  dialog.querySelector('output').textContent=left?clockText(left):'Sẵn sàng khi bạn muốn';
  if(!left)clearInterval(timer);
 },250);
 dialog.onclose=()=>clearInterval(timer);
}
function renderStudyTools(qs){
 const chapters=activeChapters();
 const s=slot(),r=roundInfo(qs),quick=quickPool(false);
 const due=quick.filter(q=>study.cards[canonicalId(q)]?.due<=Date.now()).length;
 const stage=focusing()&&r.total?stageProgress(r,qs[state.index]):null;
 const label=browsing()?'Tra cứu':s.round?'Sửa sai · Vòng '+s.round:s.mixed?'Luyện trộn':'Luyện tập';
 const pool=browsing()?qs.filter(graded):scopeQuestions().filter(graded);
 const log=study.history.map(h=>`<li><span>Buổi ${h.session} · ${escapeHtml(h.label)} · ${h.round?'Sửa sai '+h.round:h.mixed?'Luyện trộn':'Lượt đầu'}<small>${new Date(h.when).toLocaleString('vi-VN')}</small></span><b>${h.correct}/${h.total}</b></li>`).join('');
 return `<div class="practice-tools">
  ${!browsing()?renderPace():''}
  ${stage?'':`<span aria-live="polite">${label} · ${hidePosition?`${r.total} câu`:`${r.done}/${r.total}`}</span>`}
  <div>${stage?'':positionToggle()}${s.paused.length?'<button class="outline-button" data-study="resume">Về lượt dở</button>':''}
  <button class="outline-button" data-study="open">Lượt mới</button>
  <button class="outline-button" data-study="history">Lịch sử</button></div></div>
  <dialog class="study-dialog" aria-label="Lượt luyện tập">
   <button class="outline-button close-study" data-study="close" aria-label="Đóng">×</button>
   <section class="setup"><h2>Lượt luyện mới</h2><p>${escapeHtml(labelScope())} · ${pool.length} câu</p>
   <label>Nội dung <select name="subset">
    <option value="all">Toàn bộ nhóm</option><option value="saved">Đã lưu</option>
    <option value="unsure">Chưa chắc</option><option value="missed">Từng sai</option>
   </select></label>
   <label>Số câu <select name="size"><option value="0">Tất cả</option>${[10,20,30].filter(n=>n<pool.length).map(n=>`<option>${n}</option>`).join('')}</select></label>
   ${!isBank&&!state.chapter&&!browsing()?`<details class="choose-chapters"><summary>Chọn nhiều chương</summary>${Object.keys(chapters).map(k=>`<label><input type="checkbox" name="include" value="${k}" checked>Chương ${k}</label>`).join('')}</details>`:''}
   <label><input type="checkbox" name="mix"> Trộn thứ tự câu hỏi</label>
   <label><input type="checkbox" name="options"> Đảo vị trí đáp án</label>
   <p>Lưu lượt đang làm dở và giữ lịch sử trên thiết bị này.</p>
   <button class="nav-button primary" data-practice-retry="visible">Luyện lại từ đầu · ${pool.length} câu</button>
   ${!s.round||browsing()?`<button class="outline-button" data-practice-retry="wrong" ${qs.some(isWrong)?'':'disabled'}>Luyện lại câu sai (${qs.filter(isWrong).length})</button>`:'<button class="outline-button" data-practice-retry="wrong" disabled>Đang sửa sai</button>'}
   <button class="outline-button" data-study="quick">Ôn nhanh ${Math.min(10,quick.length)} câu</button>
   ${due?`<button class="outline-button" data-study="due">Ôn ${due} câu đến hạn</button>`:''}
   </section><section class="history"><h2>Lịch sử luyện tập</h2>
   <p>Kết quả từng lượt đã hoàn thành trên thiết bị này.</p>
   ${study.legacy?`<p>Trước cập nhật · Đã làm ${Object.keys(study.legacy).length} câu. Chưa có điểm lần đầu.</p>`:''}
   <ul>${log||'<li>Chưa có điểm từng lượt. Tiến độ cũ vẫn được giữ.</li>'}</ul></section>
  </dialog>
  ${due&&!s.round&&!browsing()?`<button class="due" data-study="due">Ôn ${due} câu đến hạn →</button>`:''}
   ${!browsing()&&r.done&&r.missing.length&&state.practiceAnswers[qs[state.index].id]!==undefined&&!s.round&&offerResume&&!stage?.finished?`<button class="continue-missing" data-study="missing">${stage?'Tiếp tục chặng đang học →':`Tiếp tục ${r.missing.length} câu còn lại →`}</button>`:''}
  ${state.review==='wrong'&&qs.some(isWrong)?`<button class="nav-button primary start-repair" data-study="wrong-filter">Ôn lại ${qs.filter(isWrong).length} câu sai →</button>`:''}
  ${stage?renderStage(stage):`<div class="round-track"><i style="width:${r.total?r.done/r.total*100:0}%"></i></div>`}`;
}
function roundFooter(qs,q){
 const s=slot(),r=roundInfo(qs),last=state.index===qs.length-1;
 const completed=r.complete&&!browsing()&&state.practiceAnswers[q.id]!==undefined&&(s.finishedAt===q.id||(!s.finishedAt&&!s.logged));
 let next=`<button class="nav-button primary" data-nav="1" ${last?'disabled':''}>Câu tiếp theo →</button>`;
 let summary='';
 if(completed){
  const wrong=r.wrong.length;
  const title=wrong?(s.round?'Còn '+wrong+' câu cần ôn':'Hoàn thành lượt học'):s.round?'Đã sửa hết câu sai':'Đúng cả '+r.total+' câu';
  summary=`<section class="round-result" role="status"><strong>${title}</strong>
   <span>${s.round?`Lần đầu ${s.initial===undefined?'chưa có điểm':s.initial+'/'+s.original.length} · ${r.correct}/${r.total} đã sửa đúng${s.initial!==undefined&&!wrong?' · Đã sửa hết '+(s.original.length-s.initial)+' câu':''}`:`${r.correct} đúng · ${wrong} sai`}</span>
   ${wrong?'<button class="outline-button" data-study="history">Xem kết quả</button>':'<button class="outline-button" data-study="mixed">Luyện trộn</button>'}
   <button class="outline-button" data-study="rest">Nghỉ tại đây</button></section>`;
  next=wrong?`<button class="nav-button primary" data-study="repair">Ôn lại ${wrong} câu sai →</button>`:s.paused.length?'<button class="nav-button primary" data-study="resume">Về lượt dở →</button>':!isBank&&state.chapter&&nextChapter()?'<button class="nav-button primary" data-study="chapter">Chương tiếp →</button>':'<button class="nav-button primary" data-study="open">Luyện lại từ đầu →</button>';
 }else if(focusing()&&r.missing.length&&state.practiceAnswers[q.id]!==undefined){
  const stage=stageProgress(r,q);
  if(stage.finished){
   summary=`<section class="stage-end" role="status">
    <div><strong>Đã hoàn thành ${stage.total} câu</strong><span>Chặng tiếp theo có ${Math.min(focusSize(),r.missing.length)} câu.</span></div>
    <button class="outline-button" data-study="break">Nghỉ 1 phút</button>
   </section>
   <dialog class="focus-break" aria-label="Nghỉ giữa chặng">
    <h2>Nghỉ một chút</h2><output>01:00</output>
    <p>Thả lỏng vai, nhìn ra xa. Bạn có thể quay lại bất cứ lúc nào.</p>
    <button class="nav-button primary" data-study="continue">Học tiếp →</button>
    <form method="dialog"><button class="outline-button">Xem lại câu vừa làm</button></form>
   </dialog>`;
  }
  next=`<button class="nav-button primary" data-nav="1">${stage.finished?'Chặng tiếp':'Câu tiếp theo'} →</button>`;
 }else if(last&&r.missing.length&&state.practiceAnswers[q.id]!==undefined){
  next=`<button class="nav-button primary" data-study="missing">Làm tiếp ${r.missing.length} câu →</button>`;
 }else if(last&&r.complete&&!browsing())next='<button class="nav-button primary" data-study="result">Xem tổng kết</button>';
 else if(last&&browsing())next='<button class="nav-button primary" data-review="all">Về bài học</button>';
 return `${summary}<div class="question-footer"><button class="nav-button" data-nav="-1" ${state.index===0?'disabled':''}>← Trước</button><button class="nav-button" data-study="grid">Danh sách</button>${next}</div>`;
}
function studyAction(action,el){
 const qs=visibleQuestions(),s=slot(),q=current();
 const dialog=$('.study-dialog');
 if(['open','history'].includes(action)){
  dialog.classList.toggle('show-history',action==='history');
  dialog.showModal();
  return;
 }
 if(action==='close'){dialog.close();return;}
 if(action==='grid'){
  const grid=$('.grid-section');
  grid.classList.toggle('expanded');
  if(grid.classList.contains('expanded')){
   grid.scrollIntoView({block:'nearest'});
   grid.querySelector('.current')?.focus();
  }
  return;
 }
 if(action==='rest'){
  el.closest('.round-result').innerHTML=$('#save-error')?.hidden===false?'<strong>Không lưu được tiến độ. Hãy kiểm tra dung lượng trình duyệt.</strong>':'<strong>Đã lưu lượt học</strong><span>Bạn có thể đóng trang và quay lại sau.</span>';
  return;
 }
 if(action==='undo'){state.bookmarks.push(study.undo);delete study.undo;render();return;}
 if(action==='resume')return resumeRound();
 if(action==='chapter')return switchScope(()=>state.chapter=nextChapter());
 if(action==='result')return navigatePractice(Math.max(0,qs.findIndex(x=>s.finishedAt?x.id===s.finishedAt:graded(x))));
 if(action==='break')return takeBreak();
 if(action==='continue'){$('.focus-break').close();return advancePractice();}
 if(action==='missing')return navigatePractice(focusing()?nextUnanswered(qs):qs.indexOf(roundInfo(qs).missing[0]));
 if(action==='unsure'){
  const card=study.cards[canonicalId(q)]??={misses:0};
  card.unsure=!card.unsure;
  if(card.unsure)card.due=Date.now()+86400000;
  else if(!card.misses)delete card.due;
  el.textContent=card.unsure?'✓ Chưa chắc':'Chưa chắc';
  el.setAttribute('aria-pressed',String(card.unsure));
  save();return;
 }
 if(action==='direct-wrong')return beginRound(scopeQuestions().filter(isWrong).map(x=>x.id),{repair:true,temporary:true});
 if(action==='wrong-filter')return beginRound(qs.filter(isWrong).map(x=>x.id),{repair:true,temporary:true});
 if(action==='repair'){
  const r=roundInfo(qs);
  if(r.complete){
   const wrongIds=new Set(r.wrong.map(q=>q.id));
   beginRound(scopeQuestions().filter(q=>wrongIds.has(q.id)).map(q=>q.id),{repair:true});
  }
  return;
 }
 if(action==='mixed')return beginRound(s.original||qs.filter(graded).map(x=>x.id),{mix:true});
 if(action==='due'||action==='quick'){
  const pool=quickPool();
  const items=action==='due'?pool.filter(x=>study.cards[canonicalId(x)]?.due<=Date.now()):pool.slice(0,10);
  beginRound(items.map(x=>x.id),{temporary:true});
 }
}
function reviewFilter(review){
 if(state.mode==='recap'){
  state.review=review;state.reviewIds=null;state.search='';state.index=0;
  render({position:'question',resetEvidence:true});
  return;
 }
 const s=slot();
 if(review==='all'&&s.fromFilter&&s.paused.length&&s.round&&roundInfo(mainQuestions()).complete&&!roundInfo(mainQuestions()).wrong.length)return resumeRound();
 if(!browsing())s.home=state.index;
 clearFilters();
 state.review=review;
 state.reviewIds=review==='wrong'?all.filter(isWrong).map(q=>q.id):null;
 state.index=review==='all'?s.home??state.index:0;
 if(review==='all')delete s.home;
 render({position:'question',resetEvidence:true});
}
function searchInput(e){
 if(e.isComposing)return;
 const input=e.target;
 if(state.mode==='reader'){
  study.readers[scopeKey()]??={};
  study.readers[scopeKey()].search=input.value;
  filterReader(input.value);save();return;
 }
 if(state.mode==='recap'){
  state.search=input.value;
  state.index=0;
  render({resetEvidence:true,keepSearch:true});
  return;
 }
 if(!browsing())slot().home=state.index;
 state.search=input.value;
 state.index=browsing()?0:slot().home??0;
 if(!browsing())delete slot().home;
 render({resetEvidence:true,keepSearch:true});
}
function filterReader(value){
 for(const item of document.querySelectorAll('.reader-item,.theory-outline'))item.hidden=!item.textContent.toLowerCase().includes(value.trim().toLowerCase());
}
function customIds(){
 const form=$('.study-dialog');
 const subset=form?.querySelector?.('[name=subset]')?.value||'all';
 const chapters=[...document.querySelectorAll('[name=include]')];
 const ids=(browsing()?visibleQuestions():scopeQuestions()).filter(graded).map(q=>q.id);
 return ids.filter(id=>{
  const q=byId[id],card=study.cards[canonicalId(q)];
  if(chapters.length&&!chapters.some(el=>el.checked&&Number(el.value)===q.chapter))return false;
  return subset==='all'||(subset==='saved'?isBookmarked(q):subset==='unsure'?card?.unsure:card?.misses||isWrong(q));
 });
}
function bindStudy(){
 const pace=$('.pace');
 if(pace)pace.onchange=()=>{
  study.focusSize=Number(pace.value);
  delete slot().milestone;
  render();
  $('.pace')?.focus?.({preventScroll:true});
 };
 const form=$('.study-dialog');
 if(form)form.onchange=()=>{
  const count=customIds().length;
  const button=form.querySelector('[data-practice-retry=visible]');
  button.disabled=!count;
  button.textContent=count?'Luyện lại từ đầu · '+Math.min(count,Number(form.querySelector('[name=size]').value)||count)+' câu':'Chưa có câu phù hợp';
 };
 document.querySelectorAll('[data-study]').forEach(el=>el.onclick=()=>{
  if(el.isConnected===false)return;
  studyAction(el.dataset.study,el);
 });
 const select=$('.mobile-chapter');
 if(select)select.onchange=e=>switchScope(()=>state.chapter=Number(e.target.value));
 if(state.mode==='reader'){
  const reader=study.readers[scopeKey()]??={};
  const rows=[...document.querySelectorAll('.reader-item')];
  rows.forEach((row,i)=>{
   if(row.tagName==='ARTICLE')return;
   if(reader.open?.includes(i))row.open=true;
   row.ontoggle=()=>{
    if(!row.isConnected)return;
    reader.last=i;
    reader.open=rows.flatMap((r,n)=>r.open?[n]:[]);
    save();
   };
  });
  filterReader(reader.search||'');
 }
}

function practiceOrder(q){
 const order=state.practiceOrders[q.id];
 return Array.isArray(order)&&order.length===q.choices.length&&new Set(order).size===order.length&&order.every(i=>Number.isInteger(i)&&i>=0&&i<q.choices.length)?order:q.choices.map((_,i)=>i);
}
function practiceChoice(q,i){
 const choice=q.choices[i];
 if(!q.finalExam||q.mockExam)return choice;
 // References in the PDF use the original letters. Recompute them after retries.
 const pair=/^(?:Tất )?cả a(?:, | và )b(?!, c)/i.test(choice)||/^Nhân dân có tất cả/.test(choice);
 if(!pair&&!/^(?:Cả |Tất cả |Không thuộc ba tác phẩm)/i.test(choice))return choice;
 const labels=practiceOrder(q).flatMap((id,pos)=>id<(pair?2:i)?[letters[pos]]:[]).join(', ');
 if(/đều sai|Không thuộc/.test(choice))return 'Không có đáp án đúng trong các phương án '+labels;
 return 'Các phương án '+labels+(/và nâng cao/.test(choice)?' và nâng cao trình độ học vấn':'');
}
function shufflePractice(q){
 if(['pdf','de','video'].includes(q.source.kind))return;
 if(!q.finalExam&&q.choices.some(c=>/\b[A-D]\s*(?:,|và|hoặc)\s*[A-D]\b|phương án trên/i.test(c))){delete state.practiceOrders[q.id];return;}
 if(!q||!Number.isInteger(q.answer)||q.choices.length<2)return;
 const previous=practiceOrder(q),oldPosition=previous.indexOf(q.answer),order=previous.slice();
 for(let i=order.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[order[i],order[j]]=[order[j],order[i]];}
 // Move the correct answer on every retry, even if the random shuffle kept it.
 if(order.indexOf(q.answer)===oldPosition){const j=(oldPosition+1+Math.floor(Math.random()*(order.length-1)))%order.length;[order[oldPosition],order[j]]=[order[j],order[oldPosition]];}
 state.practiceOrders[q.id]=order;
}
function preservesPositions(){return raw.sets.some(set=>set.id===state.bankScope&&set.preservePositions);}
function bankScopedItems(){const positions=preservesPositions();return all.filter(q=>positions?q.occurrences[0].setId===state.bankScope:!q.duplicateOf&&inBankScope(q));}
function sourceQuestions(){return isBank?bankScopedItems():all.filter(q => q.source.kind === state.source);}
function canonicalId(q){return q.duplicateOf||q.id;}
function isBookmarked(q){return isBank?state.bookmarks.some(id=>byId[id]&&canonicalId(byId[id])===canonicalId(q)):state.bookmarks.includes(q.id);}
function latestAnswer(q){
 if(!isBank)return state.answers[q.id];
 const id=canonicalId(q),result=state.bankResults?.[id];
 if(result!==undefined)return result?q.answer:-1;
 const parent=byId[id];
 if(state.answers[id]!==undefined)return state.answers[id]===parent.answer?q.answer:-1;
 return state.answers[q.id];
}
function isWrong(q){return Number.isInteger(q.answer)&&latestAnswer(q)!==undefined&&latestAnswer(q)!==q.answer;}
function inBankScope(q){return state.bankScope==='all'||q.setIds?.includes(state.bankScope)||q.groupIds?.includes(state.bankScope);}
function bankOccurrenceInScope(record){return state.bankScope==='all'||record.setId===state.bankScope||`${record.setId}-${record.subgroup}`===state.bankScope;}
function bankOrder(q){return Math.min(...q.occurrences.filter(bankOccurrenceInScope).map(record=>raw.sourceOrder[record.id]));}
function scopeQuestions(){
 const questions=sourceQuestions().filter(q => (!isBank||inBankScope(q)&&(state.bankKind==='all'||q.kind===state.bankKind||(state.bankKind==='checked'&&q.rechecked))) && (!state.chapter || q.chapter===state.chapter));
 return isBank?questions.sort((a,b)=>bankOrder(a)-bankOrder(b)):questions;
}
function visibleQuestions(){
 if(!browsing())return state.mode==='recap'?scopeQuestions():mainQuestions();
 const wrong=state.reviewIds&&new Set(state.reviewIds);
 const term=state.search.trim().toLowerCase();
 return scopeQuestions().filter(q=>(!term||(q.question+' '+q.choices.join(' ')).toLowerCase().includes(term))&&
 (state.review==='all'||(state.review==='wrong'?(wrong?wrong.has(q.id):isWrong(q)):isBookmarked(q))));
}
function current(){const qs=visibleQuestions();state.index=Math.max(0,Math.min(state.index,qs.length-1));return qs[state.index];}
function totals(kind){const qs=all.filter(q=>q.source.kind===kind);return {all:qs.length,answered:qs.filter(q=>state.answers[q.id]!==undefined).length};}
function overall(){return all.filter(q=>(!isBank||!q.duplicateOf)&&Number.isInteger(q.answer)&&latestAnswer(q)!==undefined).length;}
function evidenceText(q){return q.source.evidence.replace(/^VỞ\s*│\s*|^SLIDE\s*│\s*/,'').trim();}
function activeForm(){return examForms.find(form=>form.id===state.examId);}
function activeAttempt(){return state.examAttempts[state.examId];}
function examQuestions(form){return form.questionIds.map(id=>byId[id]);}
function timeLeft(form,attempt){return Math.max(0,form.durationSeconds-Math.floor((Date.now()-attempt.startedAt)/1000));}
function clockText(seconds){return `${String(Math.floor(seconds/60)).padStart(2,'0')}:${String(seconds%60).padStart(2,'0')}`;}
function submitExam(reason='manual'){const attempt=activeAttempt();if(!attempt||attempt.submittedAt)return;attempt.submittedAt=Date.now();attempt.reason=reason;state.confirmSubmit=false;render({position:'top',resetEvidence:true});}
function examCurrent(){const form=activeForm(),attempt=activeAttempt();if(!form||!attempt)return null;attempt.current=Math.max(0,Math.min(attempt.current,form.questionIds.length-1));return byId[form.questionIds[attempt.current]];}
const scrollPanels=['.main','.sidebar','.evidence','.number-grid'];
function captureScroll(){return {x:window.scrollX,y:window.scrollY,panels:scrollPanels.map(selector=>({selector,top:$(selector)?.scrollTop||0,left:$(selector)?.scrollLeft||0}))};}
function restoreScroll(view,position,resetEvidence){
 for(const saved of view.panels){const panel=$(saved.selector);if(panel){panel.scrollTop=saved.top;panel.scrollLeft=saved.left;}}
 window.scrollTo({left:view.x,top:view.y,behavior:'instant'});
 const main=$('.main');
 if(position==='top'&&main){
  main.scrollTop=0;
  if(main.scrollHeight<=main.clientHeight)window.scrollTo({left:view.x,top:window.scrollY+main.getBoundingClientRect().top,behavior:'instant'});
 }
 if(position==='question'&&main){
  const card=$('.question-card');
  if(card){
   const timer=state.mode==='exam'?$('.exam-top'):null;
   const gap=12+(timer?.offsetHeight||0),nested=main.scrollHeight>main.clientHeight;
   if(nested){main.scrollTop+=card.getBoundingClientRect().top-main.getBoundingClientRect().top-gap;}
   else{window.scrollTo({left:view.x,top:window.scrollY+card.getBoundingClientRect().top-gap,behavior:'instant'});}
   // Sticky headers sit inside the panel's padding. Measure their final bounds
   // rather than assuming their bottom coincides with the panel's top edge.
   const overlap=timer?timer.getBoundingClientRect().bottom+12-card.getBoundingClientRect().top:0;
   if(overlap>0){if(nested)main.scrollTop-=overlap;else window.scrollTo({left:view.x,top:window.scrollY-overlap,behavior:'instant'});}
  }
 }
 if(resetEvidence&&$('.evidence'))$('.evidence').scrollTop=0;
}
// Keep one copy of the explanation, including the slide viewer controls.
const inlineExplanation=window.matchMedia?.('(max-width: 860px)');
// Desktop panel preferences are independent of answers and course progress.
const layoutKey='dai-cuong-practice-layout-v1';
let layout={};
try{layout=JSON.parse(localStorage.getItem(layoutKey))||{};}catch{}
function saveLayout(){
 try{localStorage.setItem(layoutKey,JSON.stringify(layout));}catch{}
}
function layoutControls(){
 return `<div class="panel-tools" role="group" aria-label="Bố cục luyện tập">
  <button data-panel="sidebar" aria-controls="study-menu">Mục lục</button>
  <button data-panel="evidence" aria-controls="evidence">Giải thích</button>
  <button data-panel="reset" title="Khôi phục bố cục mặc định" aria-label="Khôi phục bố cục mặc định">↺</button>
 </div>`;
}
function panelHandle(name,label,target){
 return `<div class="panel-handle" role="separator" tabindex="0" aria-orientation="vertical"
  data-resize="${name}" aria-controls="${target}" aria-label="Đổi độ rộng ${label}"
  title="Kéo hoặc dùng phím ← → để chỉnh độ rộng"></div>`;
}
function updatePanels(){
 if(!inlineExplanation||!onQuestionPage())return;
 const app=$('.mode-quiz');
 if(!app)return;
 if(inlineExplanation.matches){
  app.style.removeProperty('grid-template-columns');
  return;
 }
 const width=app.clientWidth;
 const showMenu=!layout.sidebar;
 const showEvidence=state.mode==='recap'?!layout.recapEvidence:!layout.evidence;
 const clamp=(value,min,max)=>Math.min(max,Math.max(min,value));
 const maxMenu=width-400-(showEvidence?240:0);
 const menu=showMenu?clamp(layout.menuWidth*width||Math.min(270,width*.16),174,maxMenu):0;
 const available=width-menu;
 const explanation=showEvidence?clamp(available*(layout.split||.45),240,available-400):0;
 app.style.gridTemplateColumns=`${menu}px ${explanation}px minmax(0,1fr)`;
 app.classList.toggle('hide-menu',!showMenu);
 app.classList.toggle('hide-explanation',!showEvidence);
 for(const button of app.querySelectorAll('[data-panel]')){
  const name=button.dataset.panel;
  if(name==='reset')continue;
  const pref=name==='evidence'&&state.mode==='recap'?'recapEvidence':name;
  button.setAttribute('aria-pressed',String(!layout[pref]));
  button.title=(layout[pref]?'Hiện ':'Ẩn ')+(name==='sidebar'?'mục lục':state.mode==='recap'?'đối chiếu học liệu':'giải thích sau khi trả lời');
  button.onclick=()=>{
   layout[pref]=!layout[pref];
   updatePanels();
   saveLayout();
  };
 }
 $('[data-panel=reset]',app).onclick=()=>{layout={};updatePanels();saveLayout();};
 for(const handle of app.querySelectorAll('[data-resize]')){
  const first=handle.dataset.resize==='sidebar';
  const min=first?174:240, max=first?maxMenu:available-400;
  const current=first?menu:explanation;
  handle.setAttribute('aria-valuemin',min);
  handle.setAttribute('aria-valuemax',Math.round(max));
  handle.setAttribute('aria-valuenow',Math.round(current));
  const resize=value=>{
   const size=clamp(value,min,max);
   if(first){
    layout.menuWidth=size/width;
    if(showEvidence)layout.split=Math.max(240,menu+explanation-size)/(width-size);
   }else layout.split=size/available;
   updatePanels();
  };
  handle.onpointerdown=e=>{
   if(e.button!==0||!e.isPrimary)return;
   handle.setPointerCapture(e.pointerId);
   handle.classList.add('dragging');
   handle.onpointermove=move=>{
    if(move.pointerId===e.pointerId)resize(current+move.clientX-e.clientX);
   };
   handle.onlostpointercapture=()=>{
    handle.onpointermove=null;
    handle.classList.remove('dragging');
    saveLayout();
   };
  };
  handle.onkeydown=e=>{
   e.stopPropagation();
   const step=e.shiftKey?48:12;
   const value={ArrowLeft:current-step,ArrowRight:current+step,Home:min,End:max}[e.key];
   if(typeof value!=='number')return;
   e.preventDefault();
   resize(value);
   saveLayout();
  };
 }
}
window.addEventListener?.('resize',updatePanels);
function placeExplanation(){
 if(!inlineExplanation)return;
 const panel=$('.mode-quiz .evidence');
 const answer=$('.mode-quiz .answer-heading, .recap-explanation');
 if(!panel||!answer)return;
 if(inlineExplanation.matches)answer.closest('.answer-box').after(panel);
 else if(panel.parentElement!==$('.app'))$('.app').append(panel);
}
inlineExplanation?.addEventListener('change',placeExplanation);

function answerPractice(choice){const q=current();if(!q||!Number.isInteger(q.answer)||state.practiceAnswers[q.id]!==undefined)return;
 const fresh=slot().first[q.id]===undefined;
 recordChoice(q,choice);
 state.practiceAnswers[q.id]=choice;
 state.answers[q.id]=choice;
 countToday(q);
 if(isBank)(state.bankResults??={})[canonicalId(q)]=choice===q.answer;
 const qs=visibleQuestions();
 if(focusing()&&fresh){
  const {done}=roundInfo(qs);
  if(done%focusSize()===0)slot().milestone={id:q.id,done,size:focusSize()};
 }
 rememberScore(qs);
 render({resetEvidence:true,practiceOnly:true});
 if(inlineExplanation?.matches)$('.answer-box')?.scrollIntoView({block:'start'});
 else if(document.createElement&&$('.round-result,.stage-end'))$('.round-result,.stage-end').scrollIntoView({block:'nearest'});
}
function retryPractice(kind){
 const qs=visibleQuestions(),s=slot();
 if(kind==='question'){
  const q=current();
  if(!q)return;
  s.first[q.id]??=state.practiceAnswers[q.id];
  delete state.practiceAnswers[q.id];
  render({position:'question',resetEvidence:true});
  return;
 }
 const dialog=$('.study-dialog');
 const mix=dialog?.querySelector?.('[name=mix]')?.checked??false;
 const options=dialog?.querySelector?.('[name=options]')?.checked??false;
 if(kind==='wrong')return beginRound(qs.filter(isWrong).map(q=>q.id),{repair:true,mix,options,temporary:browsing()});
 const ids=customIds();
 const size=Number(dialog?.querySelector?.('[name=size]')?.value)||ids.length;
 const selected=size<ids.length&&mix?shuffled(ids):ids;
 beginRound(selected.slice(0,size),{mix,options,temporary:browsing()});
}










function navigatePractice(index){if(state.mode!=='recap')offerResume=false;state.index=index;render({position:'question',resetEvidence:true,practiceOnly:true});}
function navigateExam(index){const attempt=activeAttempt();if(!attempt)return;attempt.current=index;render({position:'question',resetEvidence:true});}
function answerExam(choice){const q=examCurrent(),attempt=activeAttempt();if(!q||!attempt||attempt.submittedAt)return;if(timeLeft(activeForm(),attempt)===0){submitExam('time');return;}attempt.answers[q.id]=choice;render();}
function renderCnxhTracks(){
 return Object.entries(cnxhTracks).map(([kind,[title,hint]],i)=>{
  const stats=totals(kind);
  return `<button class="source-card ${kind===state.source?'active':''}" data-source="${kind}" aria-pressed="${kind===state.source}">
   <span><strong>0${i+1} · ${title}</strong><small>${hint}</small></span>
   <span class="count">${stats.answered}/${stats.all}</span>
  </button>`;
 }).join('');
}
function render({position='preserve',resetEvidence=false,keepSearch=false,practiceOnly=false}={}){
 const view=captureScroll();
 const input=keepSearch?$('.search'):null;
 const focused=document.activeElement;
 const readerSearch=study.readers[scopeKey()]?.search||'';
 const qs=visibleQuestions();
 state.index=Math.max(0,Math.min(state.index,qs.length-1));
 const q=qs[state.index],dt=totals('doc'),st=totals('slide'),done=overall();
 const chapters=activeChapters();
 const sourceName=fullCourse?cnxhTracks[state.source][0]:isBank?'Ngân hàng câu hỏi':isHcm?state.chapter?`Chương ${state.chapter}`:`Ôn tập chương ${raw.chapters.map(c=>c.id).join(', ')}`:state.source==='doc'?'Ghi chú':'Slide';
 const form=activeForm(),attempt=activeAttempt(),eq=state.mode==='exam'?examCurrent():null;
 for(const item of examForms){
  const timed=state.examAttempts[item.id];
  if(timed&&!timed.submittedAt&&!timeLeft(item,timed)){
   timed.submittedAt=timed.startedAt+item.durationSeconds*1000;
   timed.reason='time';
   if(item.id===state.examId)state.confirmSubmit=false;
  }
 }
 const today=todayCount();
 const html=`<div class="app ${focusing()?'focus-mode ':''}${state.mode==='recap'?'mode-quiz mode-recap':'mode-'+state.mode}${hidePosition&&state.mode!=='reader'?' hide-position':''}"><div id="save-error" role="alert" hidden>Không lưu được tiến độ. Hãy kiểm tra dung lượng trình duyệt.</div>
  <header class="topbar"><div class="brand-group"><span class="brand"><img class="brand-mark" src="/frog-180.png" alt="" width="46" height="46"><span>Đại cương</span></span><span class="course-name">/ ${escapeHtml(courseName)}</span></div><nav class="course-nav" aria-label="Chọn môn học"><a href="/" ${!isHcm?'aria-current="page"':''}>CNXH khoa học</a><a href="/?course=hcm" ${isHcm?'aria-current="page"':''}>Tư tưởng Hồ Chí Minh</a></nav>${onQuestionPage()?layoutControls():''}<div class="header-right">${focusing()?`<span class="today-count">Hôm nay · ${today} câu</span>`:`<span>${practiceTotal?`${done}/${practiceTotal} ${isBank?'trắc nghiệm đã làm':'đã làm'}`:'Chờ nội dung'}</span>${practiceTotal?`<span class="top-progress"><span style="width:${done/practiceTotal*100}%"></span></span>`:''}`}</div></header>
  ${onQuestionPage()?panelHandle('sidebar','mục lục','study-menu')+panelHandle('evidence','giải thích','evidence'):''}
  <aside class="sidebar" id="study-menu"><div class="side-head">Lộ trình học</div><div class="source-row${fullCourse?" cnxh-tracks":""}">
   ${isBank?`<a class="source-card active" href="/?course=hcm&track=bank"><span><strong>Ngân hàng câu hỏi</strong><small>Sáu tập và đề năm trước</small></span><span class="count">${raw.statistics.uniqueItems}</span></a>`:isHcm?`<button class="source-card ${state.mode!=='exam'?'active':''}" data-source="text"><span><strong>Nội dung bài học</strong><small>${raw.chapters.map(c=>'Chương '+c.id).join(' · ')}</small></span><span class="count">${all.length?`${done}/${all.length}`:'Đang chờ'}</span></button>`:fullCourse?renderCnxhTracks():`<button class="source-card ${state.mode!=='exam'&&state.source==='doc'?'active':''}" data-source="doc"><span><strong>01 · Ghi chú</strong><small>Học trước, theo từng ý</small></span><span class="count">${dt.answered}/${dt.all}</span></button>
   <button class="source-card ${state.mode!=='exam'&&state.source==='slide'?'active':''}" data-source="slide"><span><strong>02 · Slide bài giảng</strong><small>Ôn toàn bộ ý chính</small></span><span class="count">${st.answered}/${st.all}</span></button>`}</div>
   ${isBank?renderBankSets():`<div class="side-divider"></div><div class="side-head">Chương</div><div class="chapter-list">
   <button class="chapter-btn ${state.chapter===0?'active':''}" data-chapter="0"><span>Tất cả chương</span><span>${sourceQuestions().length}</span></button>
   ${Object.entries(chapters).map(([k,v])=>`<button class="chapter-btn ${state.chapter===Number(k)?'active':''}" data-chapter="${k}"><span>${k}. ${escapeHtml(v)}</span><span>${sourceQuestions().filter(x=>x.chapter===Number(k)).length}</span></button>`).join('')}</div>`}
   ${state.mode==='exam'?'':`${!isBank&&all.length?`<select class="mobile-chapter" aria-label="Chọn chương"><option value="0">Tất cả chương</option>${Object.keys(chapters).map(k=>`<option value="${k}" ${state.chapter===Number(k)?'selected':''}>Chương ${k}</option>`).join('')}</select>`:''}
   <input class="search" type="search" placeholder="Tìm ${state.mode==='reader'?'học liệu':'câu hỏi'}…" value="${escapeHtml(state.mode==='reader'?readerSearch:state.search)}" aria-label="Tìm kiếm" ${isHcm&&!all.length?'disabled':''}>`}
   <p class="side-note">${isBank?'Câu xuất hiện ở nhiều tập dùng chung một tiến trình. Câu cần đối chiếu và tự luận không tính vào số trắc nghiệm đã làm.':raw.theoryNotes?escapeHtml(state.mode==='exam'?'Mỗi đề có 30 câu trong 15 phút. Nộp bài để xem giải thích và đối chiếu.':theoryFocus[state.chapter]):isHcm?'Nội dung được bổ sung theo từng chương. Tiến trình, câu đã lưu và kết quả làm bài được giữ riêng cho môn này.':fullCourse?(state.source==='video'?'Câu 1 bị cắt trong video. Mở Đọc học liệu để xem bản gốc. Đáp án tham khảo theo PDF.':state.source==='de'?'Đáp án tham khảo từ bản tổng hợp sinh viên. Mở Hỏi đáp để xem câu trả lời ngắn và các câu cần đối chiếu.':state.source==='pdf'?'Đáp án tham khảo theo bản quét. Trang 18 trống, thiếu câu 12–14 phần 4.1.':'Chọn Đọc học liệu để xem nội dung từng chương. Sau khi trả lời, bạn có thể mở nguồn ngay bên cạnh.'):'Làm hết phần ghi chú trước khi chuyển sang slide. Tám đề giữa kỳ có đồng hồ 15 phút và chấm sau khi nộp.'}</p>
  </aside>
  <main class="main"><div class="eyebrow">${isBank?'Tư tưởng Hồ Chí Minh · Ngân hàng riêng':isHcm?'Tư tưởng Hồ Chí Minh · Học theo bài giảng':fullCourse?'Ôn tập · 7 chương':'Ôn thi giữa kỳ · Trắc nghiệm'}</div><h1 class="page-title">${state.mode==='exam'?(raw.theoryNotes?'Đề ôn tập':'Đề giữa kỳ'):sourceName}</h1><p class="intro">${isBank?'Luyện toàn bộ không lặp câu hoặc chọn đúng tập, nhóm trong tài liệu của bạn.':isHcm?'Học theo từng ý, luyện câu hỏi và đối chiếu nội dung gốc ngay bên cạnh.':fullCourse?cnxhTracks[state.source][1]:state.mode==='exam'?'Tám đề 30 câu, 15 phút mỗi đề. Đáp án và nguồn chỉ hiện sau khi nộp bài.':state.source==='doc'?'Ưu tiên toàn bộ nội dung tài liệu ghi chú. Mỗi đáp án đều có đoạn nguồn đối chiếu.':'Các ý chính từ bốn bộ slide, gồm cả những nội dung đã gặp trong ghi chú để luyện thêm một lượt.'}</p>
   ${isHcm?`<nav class="study-track-nav" aria-label="Chọn nguồn ôn tập"><a href="/?course=hcm" ${!isBank?'aria-current="page"':''}>Ôn theo slide</a><a href="/?course=hcm&track=bank" ${isBank?'aria-current="page"':''}>Ngân hàng câu hỏi</a></nav>`:`<nav class="study-track-nav" aria-label="Học liệu CNXH"><a href="/" ${fullCourse?'aria-current="page"':''}>Ôn tập 7 chương</a><a href="/counts.html">Số đếm</a><a href="/?track=archive" ${archive?'aria-current="page"':''}>Kho giữa kỳ cũ</a></nav>`}
   <div class="toolbar"><button class="tab ${state.mode==='quiz'?'active':''}" data-mode="quiz">Luyện tập</button><button class="tab ${state.mode==='recap'?'active':''}" data-mode="recap">Xem lại</button><button class="tab ${state.mode==='reader'?'active':''}" data-mode="reader">${isBank?'Đọc câu gốc':state.source==='de'?'Hỏi đáp':'Đọc học liệu'}</button>${isBank||fullCourse?'':`<button class="tab ${state.mode==='exam'?'active':''}" data-mode="exam">Thi thử</button>`}${onQuestionPage()&&all.length?`<details class="filters"><summary>${state.review==="saved"?"Đã lưu":state.review==="wrong"?"Câu sai":"Bộ lọc"}</summary><div><button class="outline-button" data-review="all">Tất cả</button><button class="outline-button" data-review="wrong">Xem câu sai</button>${state.mode==='quiz'&&scopeQuestions().some(isWrong)?'<button class="outline-button" data-study="direct-wrong">Ôn lại câu sai</button>':''}<button class="outline-button" data-review="saved">Đã lưu</button></div></details>${browsing()?'<button class="outline-button" data-review="all">Bỏ lọc ×</button>':''}`:''}</div>
   ${isBank?renderBankSummary():''}
   ${state.reviewNotice?'<div class="review-notice" role="status"><div><strong>Bộ câu hỏi đã được biên tập lại</strong><p>Bạn bắt đầu lượt luyện mới với các phương án đã sửa. Câu đã lưu và điểm đề trước biên tập vẫn được giữ riêng trên thiết bị này.</p></div><button class="outline-button" data-review-notice-close>Đã hiểu</button></div>':''}
   ${state.mode==='recap'?`<div class="practice-body">${renderRecap(q,qs)}</div>`:state.mode==='quiz'?`<div class="practice-body">${state.review==='saved'&&study.undo?'<button class="outline-button" data-study="undo">Đã bỏ lưu · Hoàn tác</button>':''}${renderQuiz(q,qs)}</div>`:state.mode==='reader'?renderReader():renderExam()}
  </main>
  <aside class="evidence" id="evidence"><div class="evidence-head"><h2>Đối chiếu học liệu</h2><span class="muted" style="font-size:11px">${state.mode==='exam'&&attempt&&!attempt.submittedAt?'Sau khi nộp bài':q&&onQuestionPage()?'Nguồn gốc':''}</span></div>
   ${isHcm&&!all.length?'<div class="evidence-placeholder"><strong>Nội dung gốc sẽ hiện tại đây</strong><p>Khi chọn đáp án, bạn sẽ thấy giải thích và đúng đoạn nội dung dùng để biên soạn câu hỏi.</p></div>':state.mode==='exam'?eq&&attempt?.submittedAt?renderEvidence(eq,true):'<div class="evidence-placeholder">Trong lúc làm đề, nội dung nguồn được ẩn. Nộp bài để xem đáp án và đối chiếu từng câu.</div>':state.mode==='recap'&&q?renderEvidence(q,true):state.mode==='quiz'&&q?renderPracticeEvidence(q):'<div class="evidence-placeholder">Chọn một câu hỏi để xem đoạn kiến thức tương ứng tại đây.</div>'}
  </aside></div>${renderSlideViewer()}`;
 // Keep the active input, scroll container and unrelated navigation intact.
 if((input||practiceOnly)&&$('.mode-quiz')&&document.createElement){
  if($('.practice-body .evidence'))$('.app').append($('.evidence'));
  const template=document.createElement('template');
  template.innerHTML=html;
  const updated=template.content;
  if(input)$('.app').classList.toggle('focus-mode',focusing());
  for(const selector of ['.practice-body','.evidence','.header-right',...(input?['.toolbar']:[])]){
   $(selector).replaceWith(updated.querySelector(selector));
  }
  const counts=updated.querySelectorAll('.source-card .count');
  document.querySelectorAll('.source-card .count').forEach((node,i)=>node.textContent=counts[i].textContent);
 }else $('#app').innerHTML=html;
 placeExplanation();
 updatePanels();
 bind();
 bindStudy();
 const inkQuestion=state.mode==='exam'?eq:q;
 const inkScope=state.mode==='exam'?`exam:${state.examId}:${attempt?.startedAt}`:state.mode==='recap'?'recap':'practice';
 mountInk($('.question-card .question-title'),inkQuestion && `${storageKey}:${inkScope}:${inkQuestion.id}`);
 if(focused?.dataset?.bookmark)document.querySelector('[data-bookmark]')?.focus({preventScroll:true});
 restoreScroll(view,position,resetEvidence);
 if(state.mode==='reader'&&position==='top'){
  const reader=study.readers[scopeKey()];
  if(reader?.open?.includes(reader.last))document.querySelectorAll('.reader-item')[reader.last]?.scrollIntoView({block:'start'});
 }
 if(slideViewer){const dialog=$('#slide-viewer');dialog.showModal();dialog.oncancel=event=>{event.preventDefault();closeSlideViewer();};dialog.onclick=event=>{if(event.target===dialog)closeSlideViewer();};}
 save();
}
function bankScopeName(){
 if(state.bankScope==='all')return 'Toàn bộ · Không lặp câu';
 for(const set of raw.sets){if(set.id===state.bankScope)return `${set.title} · ${set.description}`;const group=set.groups.find(item=>item.id===state.bankScope);if(group)return `${set.title} · ${group.title}`;}
 return 'Toàn bộ · Không lặp câu';
}
function selectBankScope(scope){
 switchScope(()=>{state.bankScope=scope;state.bankKind='all';});

}
function renderBankSets(){
 const finals=raw.sets.filter(set=>set.period==='final');
 const midterms=raw.sets.filter(set=>set.period!=='final');
 const active=id=>state.bankScope===id;
 const inMidterms=midterms.some(set=>active(set.id)||set.groups.some(group=>active(group.id)));
 const button=(id,title,count,description='',subgroup=false)=>`
  <button class="chapter-btn ${subgroup?'bank-subgroup':''} ${active(id)?'active':''}" data-bank-set="${id}" aria-pressed="${active(id)}">
   <span>${description?`<strong>${escapeHtml(title)}</strong><small>${escapeHtml(description)}</small>`:escapeHtml(title)}</span>
   <span>${count}</span>
  </button>`;
 const card=set=>`<div class="bank-set">
  ${button(set.id,set.title,set.uniqueCount,set.description)}
  ${set.groups.map(group=>button(group.id,group.title,all.filter(q=>q.groupIds.includes(group.id)).length,'',true)).join('')}
 </div>`;
 const option=(id,title)=>`<option value="${id}" ${active(id)?'selected':''}>${escapeHtml(title)}</option>`;
 const options=set=>option(set.id,set.title+' ('+set.uniqueCount+')')+
  set.groups.map(group=>option(group.id,set.title+' · '+group.title)).join('');
 return `<div class="bank-set-list">
  ${finals.map(card).join('')}
  <details class="bank-midterms" ${inMidterms?'open':''}>
   <summary>Giữa kỳ</summary>
   ${midterms.map(card).join('')}
  </details>
  ${button('all','Toàn bộ · Không lặp',raw.statistics.uniqueItems)}
 </div>
 <label class="bank-set-mobile">Chọn tập<select class="bank-set-select" aria-label="Chọn tập câu hỏi">
  <optgroup label="Cuối kỳ">${finals.map(options).join('')}</optgroup>
  <optgroup label="Giữa kỳ">${midterms.map(options).join('')}</optgroup>
  ${option('all','Toàn bộ · Không lặp ('+raw.statistics.uniqueItems+')')}
 </select></label>`;
}
function renderBankSummary(){
 const items=bankScopedItems();
 const stats={sourceOccurrences:items.reduce((count,q)=>count+q.occurrences.filter(bankOccurrenceInScope).length,0),uniqueItems:items.length,gradable:items.filter(q=>q.kind==='mcq').length,checked:items.filter(q=>q.rechecked).length,essays:items.filter(q=>q.kind==='essay').length};
 return `<section class="bank-summary"><strong>${escapeHtml(bankScopeName())}</strong><p>${stats.sourceOccurrences} mục gốc → ${stats.uniqueItems} ${preservesPositions()?'vị trí câu trong đề':'mục không lặp'} · ${stats.gradable} trắc nghiệm · ${stats.checked} đã đối chiếu lại · ${stats.essays} tự luận</p><div class="bank-kind-filter" aria-label="Loại câu hỏi">${[['all','Mọi loại'],['mcq','Trắc nghiệm'],['checked','Đã đối chiếu'],['essay','Tự luận']].map(([key,title])=>`<button class="outline-button ${state.bankKind===key?'selected':''}" data-bank-kind="${key}" aria-pressed="${state.bankKind===key}">${title}</button>`).join('')}</div></section>`;
}
function bankOccurrenceLabel(record){if(record.setTitle)return `${record.setTitle} · Câu ${String(record.number).padStart(2,'0')}${record.page?' · Trang '+record.page:''}`;return `Tập ${record.document}${record.document===1?record.part==='short'?' · Phần 1':' · Phần 2':record.document===2?` · Nhóm ${record.subgroup.slice(1)}`:''} · Câu ${String(record.number).padStart(2,'0')}${record.page?` · Trang ${record.page}`:''}`;}
function bankOriginalText(record){return [record.question,...record.choices.map((choice,index)=>`${letters[index]}. ${choice}`),record.providedAnswer?`Đáp án có sẵn trong nguồn: ${record.providedAnswer}`:'',...(record.notes||[])].filter(Boolean).join('\n');}
function renderBankEvidence(q){
 const shown=state.mode==='recap'||state.practiceAnswers[q.id]!==undefined||state.bankRevealed.includes(q.id);
 return `<span class="evidence-label">${q.occurrences.length} vị trí trong ${q.setIds.length} tập</span>${shown?`${renderHcmSlideEvidence(q)}<p class="source-caption">${q.wordExam?'Bản Word không kèm đáp án. Câu luyện tập dùng lời giải và đáp án đã hiệu đính của bộ cuối kỳ 193 câu.':q.rechecked?'Đáp án luyện tập do biên tập chọn, chưa có khóa chính thức của giảng viên.':q.mockExam?'Bản chép từ đề thi thử, có chuẩn hóa chính tả.':q.finalExam?'Bản hiệu đính từ PDF cuối kỳ. Dấu in đậm trong đề là gợi ý, chưa phải khóa chấm chính thức.':q.keyOrigin==='provided'?'Đáp án đúng có trong nguồn; ba phương án nhiễu được bổ sung.':q.kind==='mcq'?'Nguồn không kèm khóa chấm. Đáp án và giải thích do biên tập bổ sung.':q.kind==='essay'?'Câu tự luận · Gợi ý tham khảo, không chấm A/B/C/D.':'Chưa có đủ căn cứ để chấm một đáp án duy nhất.'}</p>${q.editorialNote?`<p class="bank-editorial-note">${escapeHtml(q.editorialNote)}</p>`:''}${q.occurrences.map((record,index)=>`<details class="bank-source-occurrence" ${index===0&&state.mode!=='recap'?'open':''}><summary>${escapeHtml(bankOccurrenceLabel(record))}</summary><div class="evidence-card ${index===0?'focused':''}">${escapeHtml(bankOriginalText(record))}</div></details>`).join('')}${q.source.references.length?`<div class="bank-references"><h3>Tham khảo đối chiếu</h3>${q.source.references.map(ref=>ref.url?`<a class="source-link" href="${escapeHtml(ref.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(ref.title)} ↗</a>`:`<details class="source-transcript"><summary>${escapeHtml(ref.title)}</summary><div class="evidence-card">${escapeHtml(ref.text)}</div></details>`).join('')}</div>`:''}`:'<div class="evidence-placeholder">Chọn đáp án để xem câu gốc, giải thích và các vị trí xuất hiện. Với câu tự luận, bấm mở hướng dẫn.</div>'}`;
}
function renderBankReadOnly(q,qs){
 const essay=q.kind==='essay',shown=state.bankRevealed.includes(q.id);
 const round=roundInfo(qs);
 const last=state.index===qs.length-1;
 const backToPractice=last&&round.total&&!browsing();
 return `<article class="question-card"><div class="question-meta"><div class="meta-left"><span class="badge">Mục ${state.index+1} / ${qs.length}</span><span class="badge neutral">${essay?'Tự luận':'Cần đối chiếu'}${q.finalExam?' · '+q.source.label:''}</span></div><div class="question-actions">${positionToggle()}${voiceControls(q)}<button class="outline-button" data-bookmark="${q.id}">${isBookmarked(q)?'★ Đã lưu':'☆ Lưu câu'}</button></div></div><h2 class="question-title">${escapeHtml(q.question)}</h2><p class="bank-editorial-note">${essay?'Câu mở, không có một đáp án A/B/C/D để chấm tự động.':escapeHtml(q.editorialNote)}</p>${q.choices.length?`<ol class="bank-original-options" type="A">${q.choices.map(choice=>`<li>${escapeHtml(choice)}</li>`).join('')}</ol>`:''}<button class="outline-button" data-bank-reveal="${q.id}">${shown?'Ẩn hướng dẫn':essay?'Xem gợi ý trả lời':'Mở hướng dẫn đối chiếu'}</button>${shown?`<div class="answer-box">${escapeHtml(q.explanation)}${state.mode==='quiz'&&study.cards[canonicalId(q)]?.misses>=3?`<p>Bạn đã sai câu này ${study.cards[canonicalId(q)].misses} lần. Hãy đối chiếu với học liệu trước khi làm lại.</p>`:''}${renderExplanationSlideLinks(q)}</div>`:''}<div class="question-footer"><button class="nav-button" data-nav="-1" ${state.index===0?'disabled':''}>← Câu trước</button><span class="progress-copy">Không tính vào tiến độ trắc nghiệm</span>${backToPractice?`<button class="nav-button primary" data-study="${round.complete?'result':'missing'}">${round.complete?'Xem tổng kết':'Làm tiếp '+round.missing.length+' câu'}</button>`:`<button class="nav-button primary" data-nav="1" ${last?'disabled':''}>Câu tiếp theo →</button>`}</div></article><section class="grid-section"><div class="grid-heading"><span>Danh sách câu hỏi</span><span>${qs.length} mục</span></div><div class="number-grid">${qs.map((item,index)=>`<button data-index="${index}" class="${state.index===index?'current':''} ${state.practiceAnswers[item.id]===undefined?'':state.practiceAnswers[item.id]===item.answer?'done':'failed'}" aria-label="Câu ${index+1}">${index+1}</button>`).join('')}</div></section>`;
}
function renderCoursePreparation(mode){
 const selected=raw.chapters.find(chapter=>chapter.id===state.chapter);
 const heading=mode==='reader'?'Học liệu sẽ được bổ sung theo từng chương':mode==='exam'?'Đề luyện tập sẽ được mở sau khi có câu hỏi':'Khung ôn tập đã sẵn sàng';
 const description=mode==='reader'?'Nội dung bạn gửi sẽ được chia thành từng mục để đọc và đối chiếu khi làm bài.':mode==='exam'?'Mỗi đề gồm 30 câu trong 15 phút. Kết quả, giải thích và nguồn đối chiếu sẽ hiện sau khi nộp.':'Đang chờ nội dung bạn trích xuất. Bộ câu hỏi sẽ được biên soạn lần lượt cho chương 1 và chương 2.';
 return `<section class="course-preparation"><div class="preparation-heading"><span class="preparation-status"><span></span>Chờ nội dung</span><h2>${heading}</h2><p>${description}</p></div><div class="preparation-chapters" aria-label="Các chương dự kiến">${raw.chapters.map(chapter=>`<button class="preparation-chapter ${state.chapter===chapter.id?'active':''}" data-chapter="${chapter.id}" aria-pressed="${state.chapter===chapter.id}"><span class="chapter-kicker">Chương ${String(chapter.id).padStart(2,'0')}</span><strong>${escapeHtml(chapter.title)}</strong><span class="chapter-topic-count">${chapter.topics.length} nhóm nội dung · Chưa có câu hỏi</span><span class="chapter-open">${state.chapter===chapter.id?'Đang xem':'Xem phạm vi chương →'}</span></button>`).join('')}</div><div class="preparation-outline"><h3>${selected?`Phạm vi chương ${selected.id}`:'Nội dung sẽ ôn tập'}</h3>${(selected?[selected]:raw.chapters).map(chapter=>`<div class="outline-chapter"><h4>Chương ${chapter.id}</h4><ul>${chapter.topics.map(topic=>`<li>${escapeHtml(topic)}</li>`).join('')}</ul></div>`).join('')}</div><p class="preparation-footnote">Sau khi có câu hỏi: xem đáp án và giải thích, lưu câu, luyện lại câu sai và theo dõi tiến trình như môn CNXH khoa học.</p></section>`;
}
function sourceLabel(q){if(fullCourse)return ['pdf','de','video'].includes(q.source.kind)?q.source.label:cnxhTracks[q.source.kind][0];if(q.finalExam)return q.source.label;return q.source.kind==='bank'?q.generatedDistractors?'Nhiễu bổ sung':'Câu gốc':q.source.kind==='text'?'Bài học':q.source.kind==='doc'?'Ghi chú':'Slide';}
// Expand combined keys using the source order, even after a shuffled practice round.
function recapAnswerIds(q){
 if(!graded(q))return [];
 const answer=q.choices[q.answer].trim();
 if(isBank&&q.answer>0){
  if(/^Cả (?:ba|3) .+ còn lại/iu.test(answer))return q.choices.map((_,i)=>i).filter(i=>i!==q.answer);
  if(/^(?:Cả (?:ba|3) .+ trên|Cả a(?:,| và b)|Tất cả (?:3|các|những) .+ trên|Nhân dân có tất cả các quyền trên)/iu.test(answer))
   return q.choices.slice(0,q.answer).map((_,i)=>i);
 }
 return [q.answer];
}
function recapAnswers(q){return recapAnswerIds(q).map(i=>q.choices[i]);}
function renderRecap(q,qs){
 if(!q)return '<div class="empty">Không có câu nào để xem lại. <button class="outline-button" data-review="all">Bỏ lọc</button></div>';
 const answers=recapAnswerIds(q);
 return `<article class="question-card">
  <div class="question-meta">
   <div class="meta-left"><span class="badge">Câu ${state.index+1} / ${qs.length}</span>
    ${isBank?'':`<span class="badge neutral">Chương ${q.chapter}</span>`}<span class="badge neutral">${escapeHtml(sourceLabel(q))}</span></div>
   <div class="question-actions">${positionToggle()}${voiceControls(q)}
    <button class="outline-button" data-bookmark="${q.id}">${isBookmarked(q)?'★ Đã lưu':'☆ Lưu câu'}</button>
   </div>
  </div>
  <h2 class="question-title">${escapeHtml(q.question)}</h2>
  ${answers.length?`<section class="recap-answer"><h3>Đáp án đúng</h3>
    ${answers.map(i=>`<p data-recap-choice="${i}"><span>${escapeHtml(q.choices[i])}</span></p>`).join('')}
   </section>`:''}
  <section class="answer-box recap-explanation"><h3>${answers.length?'Giải thích':'Gợi ý trả lời'}</h3>
   <div>${escapeHtml(q.explanation)}</div>
  </section>
  <div class="question-footer">
   <button class="nav-button" data-nav="-1" ${state.index===0?'disabled':''}>← Trước</button>
   <button class="nav-button" data-study="grid">Danh sách</button>
   ${state.index===qs.length-1?'<button class="nav-button primary" data-index="0">Về đầu</button>':'<button class="nav-button primary" data-nav="1">Câu tiếp theo →</button>'}
  </div>
 </article>
 <section class="grid-section practice-grid"><div class="grid-heading">Danh sách câu hỏi</div>
  <div class="number-grid">${qs.map((item,i)=>`<button data-index="${i}" class="${i===state.index?'current':''}" aria-label="Câu ${i+1}">${i+1}</button>`).join('')}</div>
 </section>`;
}
function renderQuiz(q,qs){
 if(isHcm&&!all.length)return renderCoursePreparation('quiz');
 if(!q)return `<div class="empty">${state.search?'Không tìm thấy câu phù hợp.':state.review==='saved'?'Chưa có câu đã lưu trong nhóm này.':state.review==='wrong'?'Không có câu sai trong nhóm này.':'Không có câu hỏi phù hợp.'} <button class="outline-button" data-review="all">Về bài học</button></div>`;
 if(isBank&&q.kind!=='mcq')return renderBankReadOnly(q,qs);
 const selected=state.practiceAnswers[q.id],answered=selected!==undefined;
 return `<article class="question-card">${renderStudyTools(qs)}
 ${q.source.kind==='video'?'<p class="de-caption">Đáp án theo video · Câu 1 thiếu đề, chỉ có trong Đọc học liệu.</p>':''}
 ${q.source.kind==='de'?'<p class="de-caption">Đề TDMU · Đáp án tham khảo từ bản tổng hợp sinh viên</p>':''}
 <div class="question-meta"><div class="meta-left"><span class="badge">Câu ${state.index+1} / ${qs.length}</span><span class="badge neutral">${isBank?`${q.setIds.length} tập có câu này`:`Chương ${q.chapter}`}</span><span class="badge neutral">${sourceLabel(q)}</span></div><div class="question-actions">${voiceControls(q)}<button class="outline-button ${isBookmarked(q)?'saved':''}" data-bookmark="${q.id}" aria-label="${isBookmarked(q)?'Bỏ lưu':'Lưu'} câu hỏi">${isBookmarked(q)?'★ Đã lưu':'☆ Lưu câu'}</button></div></div>
  <h2 class="question-title">${escapeHtml(q.question)}</h2><div class="options">${practiceOrder(q).map((i,position)=>`<button class="option ${answered?(i===q.answer?'correct':i===selected?'wrong':'dim'):''}" data-answer="${i}" ${answered?'disabled':''}><span class="option-letter">${letters[position]}</span><span>${escapeHtml(practiceChoice(q,i))}</span></button>`).join('')}</div>
  ${answered?`<div class="answer-box ${selected===q.answer?'':'error'}"><div class="answer-heading"><strong>${selected===q.answer?'Chính xác':'Chưa đúng'} · Đáp án ${letters[practiceOrder(q).indexOf(q.answer)]}</strong><button class="outline-button" data-study="unsure" aria-pressed="${!!study.cards[canonicalId(q)]?.unsure}">${study.cards[canonicalId(q)]?.unsure?'✓ ':''}Chưa chắc</button><button class="outline-button" data-practice-retry="question">Làm lại câu này</button></div></div>`:''}
  ${roundFooter(qs,q)}
 </article><section class="grid-section practice-grid"><div class="grid-heading"><span>Danh sách câu hỏi</span><span>${roundInfo(qs).done}/${roundInfo(qs).total} trong lượt này</span></div><div class="number-grid">${qs.map((item,i)=>`<button data-index="${i}" class="${i===state.index?'current':''} ${state.practiceAnswers[item.id]===undefined?'':state.practiceAnswers[item.id]===item.answer?'done':'failed'}" aria-label="Câu ${i+1}">${i+1}</button>`).join('')}</div></section>`;
}
function renderPracticeEvidence(q){
 if(!graded(q)||state.practiceAnswers[q.id]===undefined)return renderEvidence(q);
 return `<section class="practice-explanation"><h2>${q.source.kind==='de'?'Nguồn đáp án':'Giải thích'}</h2><div>${escapeHtml(q.explanation)}${state.mode==='quiz'&&study.cards[canonicalId(q)]?.misses>=3?`<p>Bạn đã sai câu này ${study.cards[canonicalId(q)].misses} lần. Hãy đối chiếu với học liệu trước khi làm lại.</p>`:''}</div>
 </section>${renderEvidence(q)}`;
}
function renderEvidence(q,examReview=false){
 if(isBank)return renderBankEvidence(q);
 if(q.source.theoryPage){
  if(!examReview&&state.practiceAnswers[q.id]===undefined)return '<div class="evidence-placeholder">Chọn đáp án để xem ý chính trong bản lý thuyết và slide liên quan nếu có.</div>';
  const {theoryPage,reference,slides}=q.source;
  return `<span class="evidence-label">Lý thuyết · trang ${theoryPage}</span>
   <div class="evidence-card focused" id="evidence-content">${escapeHtml(raw.theoryNotes[theoryPage])}</div>
   ${reference?`<a class="source-link" href="${escapeHtml(reference.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(reference.title)} ↗</a>`:''}
   ${slides.length?renderHcmSlideEvidence(q)+`<details class="source-transcript"><summary>${q.chapter>=4?'Bản chữ đã hiệu đính':'Xem đoạn văn bản đối chiếu'}</summary><div class="evidence-card">${escapeHtml(evidenceText(q))}</div></details>`:''}`;
 }
 if(isHcm&&q.source.slideMatch){const shown=examReview||state.practiceAnswers[q.id]!==undefined;return shown?renderHcmSlideEvidence(q)+`<details class="source-transcript" ${q.chapter>=4?'open':''}><summary>${q.chapter>=4?'Bản chữ đã hiệu đính':'Xem đoạn văn bản đối chiếu'}</summary><div class="evidence-card focused" id="evidence-content">${escapeHtml(evidenceText(q))}</div></details>`:'<div class="evidence-placeholder">Chọn đáp án để mở slide gốc và đoạn kiến thức tương ứng.</div>';}
 const answered=examReview||state.practiceAnswers[q.id]!==undefined;
 if(fullCourse && q.source.kind!=='doc'){
  if(!answered)return '<div class="evidence-placeholder">Chọn đáp án để xem giải thích và ảnh gốc.</div>';
  const src=q.source;
  return `<span class="evidence-label">${escapeHtml(src.label)}</span>`+[src.page,...src.related].map(n=>{
   const page=slidesByKey[slideKey(src.file,n)];
   const caption=src.kind==='video'?'Đề 50 câu · Trang '+n:src.kind==='de'?'Đề TDMU · Trang '+n:src.kind==='pdf'?'Trang '+n+' · Bản tổng hợp':'Slide '+n+' · Trang PDF '+Math.ceil(n/4);
   return `<p class="source-caption">${caption}</p>${renderSlidePreview(page)}`;
  }).join('');
 }
 const page=q.source.kind==='slide'?slidesByKey[slideKey(q.source.file,q.source.page)]:null;
 return `<span class="evidence-label">${escapeHtml(q.source.label)}</span>${answered?page?`${renderSlidePreview(page)}<details class="source-transcript"><summary>Xem văn bản trích xuất</summary><div class="evidence-card" id="evidence-content">${escapeHtml(evidenceText(q))}</div></details>`:`<div class="evidence-card focused" tabindex="-1" id="evidence-content">${escapeHtml(evidenceText(q))}</div>`:'<div class="evidence-placeholder">Chọn đáp án để mở đoạn kiến thức tương ứng. Đáp án và nguồn sẽ hiện cùng lúc.</div>'}
 ${q.source.kind==='doc'? `<a class="source-link" href="${escapeHtml(q.source.url)}" target="_blank" rel="noopener noreferrer">Mở Google Docs ↗</a>` : q.source.kind==='text'?'<div class="source-caption">Nguồn: nội dung bài học do bạn cung cấp.</div>':`<div class="source-caption">Tệp gốc: ${escapeHtml(q.source.file)}, trang ${q.source.page}.${answered&&page?' Bấm vào ảnh để phóng to slide.':''}</div>`}
 ${answered?'<p class="source-caption">Phần này được trích từ tài liệu bạn cung cấp để kiểm tra lại cách diễn đạt của câu hỏi.</p>':''}`;
}
function renderExplanationSlideLinks(q){
 if(!isHcm||!q.source.slideMatch||(q.source.theoryPage&&!q.source.slides.length))return '';
 const match=q.source.slideMatch,refs=q.source.slides||[];
 return `<div class="explanation-slide-links"><strong>${match.status==='direct'?'Đối chiếu slide gốc':(q.rechecked||q.source.theoryPage)&&match.status==='context'?'Slide liên quan':match.status==='context'?'Slide liên quan · Cần nguồn bổ sung':'Chưa có căn cứ trực tiếp trong sáu bộ slide'}</strong>${refs.map(ref=>`<button class="source-slide-link" data-slide-open="${escapeHtml(slideKey(ref.file,ref.page))}">Chương ${ref.chapter} · Trang ${ref.page} ↗</button>`).join('')}</div>`;
}
function renderHcmSlideEvidence(q){
 const match=q.source.slideMatch,refs=q.source.slides||[];
 if(!match)return '';
 return `<section class="hcm-slide-evidence"><strong class="slide-match-status">${match.status==='direct'?'Căn cứ trong slide gốc':(q.rechecked||q.source.theoryPage)&&match.status==='context'?'Slide liên quan':match.status==='context'?'Slide liên quan · Không đủ chi tiết để chấm':'Không có căn cứ trực tiếp trong sáu PDF'}</strong>${q.source.theoryPage?'':`<p class="source-caption">${escapeHtml(q.rechecked?'Xem lời giải và căn cứ chọn đáp án sau khi hiệu đính.':q.finalExam?(match.status==='direct'?'Nội dung đối chiếu nằm ở trang dưới đây.':match.status==='context'?'Xem giới hạn của dẫn chứng trong lời giải.':'Chưa tìm thấy trang phù hợp trong sáu chương.'):match.reason)}</p>`}${refs.map((ref,index)=>{const page=slidesByKey[slideKey(ref.file,ref.page)];if(!page)return '';return `<div class="hcm-slide-reference">${onQuestionPage()&&graded(q)?`<button class="source-slide-link" data-slide-open="${escapeHtml(slideKey(ref.file,ref.page))}">Chương ${ref.chapter} · Trang ${ref.page} ↗</button>`:`<span class="evidence-label">Slide chương ${ref.chapter} · Trang ${ref.page}</span>`}${index===0||onQuestionPage()?renderSlidePreview(page):`<details class="source-transcript"><summary>Xem thêm slide chương ${ref.chapter} · Trang ${ref.page}</summary>${renderSlidePreview(page)}</details>`}</div>`;}).join('')}</section>`;
}
function renderHcmReaderSlide(section){const page=raw.slidePages.find(p=>p.chapter===section.chapter&&p.slide===section.page);return page?renderSlidePreview(page):'';}
function renderSlidePreview(page){
 if(!page.chapter&&['Tổng hợp','de.pdf','Bo_50_Cau_Hoi_CNXHKH.pdf'].includes(page.file))return `<button class="slide-preview" data-slide-open="${slideKey(page.file,page.slide)}"><img loading="lazy" src="${page.image}" width="${page.imageWidth}" height="${page.imageHeight}" alt="Trang ${page.slide} trong ${page.file}"><span>Phóng to trang ${page.slide} ↗</span></button>`;
 return `<button class="slide-preview" data-slide-open="${escapeHtml(slideKey(page.file,page.slide))}" aria-label="Phóng to slide chương ${page.chapter}, trang ${page.slide}"><img data-slide-image src="${escapeHtml(page.image)}" width="${page.imageWidth}" height="${page.imageHeight}" loading="lazy" decoding="async" alt="${page.chapter?'Slide gốc chương '+page.chapter:page.file}, trang ${page.slide}"><span>Phóng to slide ↗</span></button>`;}
function renderSlideViewer(){
 const page=slidesByKey[slideViewer];if(!page)return '';
 const pages=raw.slidePages.filter(item=>item.file===page.file),index=pages.indexOf(page);
 return `<dialog id="slide-viewer" class="slide-dialog" aria-labelledby="slide-viewer-title"><div class="slide-dialog-inner"><header class="slide-dialog-header"><strong id="slide-viewer-title">${page.file==='Bo_50_Cau_Hoi_CNXHKH.pdf'?'Đề 50 câu · Trang '+page.slide+'/10':page.file==='de.pdf'?'Đề TDMU · Trang '+page.slide+'/230':page.file==='Tổng hợp'?'Bản tổng hợp · Trang '+page.slide+'/32':'Slide chương '+page.chapter+' · Trang '+page.slide+'/'+pages.length}</strong><button class="outline-button" data-slide-close autofocus>Đóng ×</button></header><div class="slide-viewport">${page.corrected?'<div class="evidence-card"><strong>Bản chữ đã hiệu đính</strong><br>'+escapeHtml(page.text)+'</div>':''}<img class="slide-full-image" src="${escapeHtml(page.image)}" width="${page.imageWidth}" height="${page.imageHeight}" style="${slideZoom===1?'width:auto;max-width:100%;max-height:100%':`width:${slideZoom*100}%;max-height:none`}" alt="${page.chapter?'Slide gốc chương '+page.chapter:page.file}, trang ${page.slide}"></div><footer class="slide-dialog-footer"><div><button class="outline-button" data-slide-step="-1" ${index===0?'disabled':''}>← Trang trước</button><button class="outline-button" data-slide-step="1" ${index===pages.length-1?'disabled':''}>Trang sau →</button></div><div><button class="outline-button" data-slide-zoom>${slideZoom===1?'Phóng to +':'Vừa màn hình'}</button><a class="source-link" href="${escapeHtml(page.image)}" target="_blank" rel="noopener noreferrer">Mở ảnh gốc ↗</a></div></footer></div></dialog>`;
}
function closeSlideViewer(){const opener=slideViewer;slideViewer=null;render();[...document.querySelectorAll('[data-slide-open]')].find(button=>button.dataset.slideOpen===opener)?.focus?.({preventScroll:true});}
function changeSlide(step){const page=slidesByKey[slideViewer];if(!page)return;const pages=raw.slidePages.filter(item=>item.file===page.file),next=pages[pages.indexOf(page)+step];if(next){slideViewer=slideKey(next.file,next.slide);slideZoom=1;render();}}
function renderDeReader(){
 const pending=study.deReview==='pending';
 const filter=q=>!state.chapter||q.chapter===state.chapter;
 const notes=raw.de.notes.filter(filter), review=raw.de.pending.filter(filter);
 const rows=(pending?review:notes).map(q=>{
  const ref=q.refs[0];
  const pages=new Set(q.refs.flatMap(r=>[r.page,r.end]));
  if(q.keyPage)pages.add(q.keyPage);
  const title=(q.chapter?'Chương '+q.chapter:'Tổng hợp')+' · Câu '+ref.number+' · Trang '+ref.page;
  const body=pending?q.choices.map((c,i)=>letters[i]+'. '+c).join('\n')+'\n\n'+q.reason:q.text;
  return `<details class="reader-item"><summary><small>${title}</small>${escapeHtml(q.question)}</summary>
   <p>${escapeHtml(body)}</p>
   ${[...pages].map(n=>`<button class="outline-button de-open" data-slide-open="de.pdf::${n}">Xem trang ${n} ↗</button>`).join('')}
  </details>`;
 });
 return `<div class="reader-list"><div class="toolbar">
  <button class="tab ${pending?'':'active'}" data-de-review="notes">Trả lời ngắn (${notes.length})</button>
  <button class="tab ${pending?'active':''}" data-de-review="pending">Cần đối chiếu (${review.length})</button></div>
  <p class="source-caption">${pending?'Các câu thiếu đáp án hoặc có đáp án chưa thống nhất được tách riêng và không tính điểm.':'Chọn một câu để xem phần trả lời từ bản gốc. Chọn tất cả chương để xem thêm câu tổng hợp.'}</p>
  ${rows.join('')}</div>`;
}
function renderCnxhReader(){
 if(state.source==='de')return renderDeReader();
 const inChapter=item=>!state.chapter||item.chapter===state.chapter;
 const item=(label,text,body)=>`<details class="reader-item"><summary><small>${escapeHtml(label)}</small>${escapeHtml(text.slice(0,110))}</summary>${body}</details>`;
 let list;
 if(state.source==='doc'){
  list=raw.notes.filter(inChapter).map(({chapter,text})=>{
   const [origin,body]=text.includes('│')?text.split(/│(.*)/s):['',text];
   const label=['Chương '+chapter,origin.trim()].filter(Boolean).join(' · ');
   return body.length>110?item(label,body,`<p>${escapeHtml(body)}</p>`):
    `<article class="reader-item cnxh-note"><small>${escapeHtml(label)}</small>${escapeHtml(body)}</article>`;
  });
  list.unshift(`<a class="source-link" href="${escapeHtml(sourceQuestions().find(inChapter).source.url)}" target="_blank" rel="noopener noreferrer">Mở Google Docs ↗</a>`);
 }else if(state.source==='slide'){
  list=raw.slidePages.filter(p=>p.chapter&&inChapter(p)).map(p=>item('Chương '+p.chapter+' · Slide '+p.slide,p.text||'Xem slide',renderSlidePreview(p)+`<p>${escapeHtml(p.text)}</p>`));
 }else{
  list=sourceQuestions().filter(inChapter).map(q=>item(q.source.label,q.question,`<p>${escapeHtml(q.question)}</p>${renderEvidence(q,true)}`));
 }
 if(state.source==='video'&&!state.chapter){
  const page=slidesByKey[slideKey('Bo_50_Cau_Hoi_CNXHKH.pdf',1)];
  list.unshift(item('Đề 50 · Câu gốc 1 · Không tính điểm','Thiếu câu hỏi và một phần phương án A',`<p>Video bị cắt ở đầu. PDF đánh dấu phương án D nhưng không đủ dữ kiện để chấm câu này.</p>${renderSlidePreview(page)}`));
 }
 return `<div class="reader-list">${list.join('')}</div>`;
}
function renderReader(){
 if(fullCourse)return renderCnxhReader();
 if(isBank)return `<div class="reader-list">${bankScopedItems().filter(q=>state.bankKind==='all'||q.kind===state.bankKind||(state.bankKind==='checked'&&q.rechecked)).map(q=>`<details class="reader-item"><summary><small>${q.occurrences.length} vị trí nguồn · ${q.kind==='essay'?'Tự luận':q.kind==='pending'?'Cần đối chiếu':'Trắc nghiệm'}</small>${escapeHtml(q.question)}</summary>${q.occurrences.map(record=>`<h3 class="bank-source-title">${escapeHtml(bankOccurrenceLabel(record))}</h3><p>${escapeHtml(bankOriginalText(record))}</p>`).join('')}</details>`).join('')}</div>`;
 if(isHcm){
  const items=(raw.studySections||[]).filter(section=>!state.chapter||section.chapter===state.chapter);
  if(!items.length)return renderCoursePreparation('reader');
  const outlines=raw.theoryNotes?theoryFocus.slice(1).map((focus,i)=>{
   if(state.chapter&&state.chapter!==i+1)return '';
   const pages=[...new Set(all.filter(q=>q.chapter===i+1).map(q=>q.source.theoryPage))];
   return `<details class="theory-outline"><summary>${escapeHtml(focus)}</summary>
    ${pages.map(page=>`<p><strong>Trang ${page}</strong> · ${escapeHtml(raw.theoryNotes[page])}</p>`).join('')}
   </details>`;
  }).join(''):'';
  return `<div class="reader-list">${outlines}${items.map(item=>`<details class="reader-item"><summary><small>Chương ${item.chapter}${item.page?` · Trang ${item.page}`:''}</small>${escapeHtml(item.title)}</summary>${renderHcmReaderSlide(item)}<p>${escapeHtml(item.text)}</p></details>`).join('')}</div>`;
 }
 const items=state.source==='doc'?raw.docLines.map((text,i)=>({label:`Dòng ${i+1}`,text})).filter(x=>x.text.trim()):raw.slidePages.map(page=>({label:`${page.file} · trang ${page.slide}`,text:page.text,page}));
 return `<div class="reader-list">${items.map(item=>`<details class="reader-item"><summary><small>${escapeHtml(item.label)}</small>${escapeHtml(item.text.replace(/^VỞ\s*│\s*|^SLIDE\s*│\s*/,'').slice(0,100).replace(/\n/g,' · '))}</summary>${item.page?renderSlidePreview(item.page):''}<p>${escapeHtml(item.text)}</p></details>`).join('')}</div>`;
}
function renderExam(){
 if(isHcm&&!examForms.length)return renderCoursePreparation('exam');
 const form=activeForm(),attempt=activeAttempt();
 if(!form||!attempt)return `<div class="exam-list">${examForms.map((item,i)=>{
   const previous=state.examAttempts[item.id],completed=previous?.submittedAt;
   const score=completed?item.questionIds.reduce((n,id)=>n+(previous.answers[id]===byId[id].answer),0):null;
   const historical=state.examHistory[item.id]||[],best=Math.max(score??0,...historical.map(a=>a.score));
   const oldScore=previousExamScores[item.id];
   return `<article class="exam-card"><div class="exam-num">Đề ${String(i+1).padStart(2,'0')} · 30 câu · 15 phút</div><h2>${escapeHtml(item.title)}</h2><p>${escapeHtml(item.focus)}</p><div class="exam-card-footer"><span data-exam-progress="${item.id}">${completed?`Lần gần nhất: ${score}/30 · Cao nhất: ${best}/30`:previous?`${Object.keys(previous.answers).length}/30 đã chọn · ${clockText(timeLeft(item,previous))}`:'Chưa làm'}${oldScore!==null?`<small class="legacy-score">Trước biên tập · Cao nhất: ${oldScore}/30</small>`:''}</span><div>${previous?`<button class="nav-button primary" data-exam-open="${item.id}">${completed?'Xem lại':'Tiếp tục'}</button>`:''}<button class="nav-button ${previous?'':'primary'}" data-exam-start="${item.id}">${previous?'Làm lại':'Bắt đầu'}</button></div></div></article>`;
 }).join('')}</div>`;
 const q=examCurrent(),submitted=!!attempt.submittedAt,selected=attempt.answers[q.id];
 const answered=selected!==undefined,position=attempt.current,answeredCount=Object.keys(attempt.answers).length;
 const score=submitted?form.questionIds.reduce((n,id)=>n+(attempt.answers[id]===byId[id].answer),0):0;
 return `<div class="exam-top"><button class="outline-button" data-exam-back>← Danh sách đề</button><strong>${escapeHtml(form.title)}</strong><span class="exam-timer ${!submitted&&timeLeft(form,attempt)<120?'urgent':''}" id="exam-timer">${submitted?'Đã nộp':clockText(timeLeft(form,attempt))}</span></div>
 ${submitted?`<section class="exam-result"><div><span class="eyebrow">${attempt.reason==='time'?'Hết giờ · Bài đã tự nộp':'Kết quả bài làm'}</span><h2>${score}/30 câu đúng</h2><p>Tương đương ${(score/3).toFixed(1)}/10 điểm. Chọn số câu bên dưới để xem đáp án, giải thích và đoạn nguồn.</p></div><div class="exam-result-count">${30-answeredCount} câu bỏ trống</div></section>`:`<div class="exam-progress"><span>${answeredCount}/30 đã chọn</span><span>Đáp án được giữ kín đến khi nộp</span></div>`}
 <article class="question-card exam-question"><div class="question-meta"><div class="meta-left"><span class="badge">Câu ${position+1} / 30</span><span class="badge neutral">Chương ${q.chapter}</span><span class="badge neutral">${sourceLabel(q)}</span></div>${positionToggle()}${voiceControls(q)}</div><h2 class="question-title">${escapeHtml(q.question)}</h2>
 <div class="options">${q.choices.map((choice,i)=>`<button class="option ${submitted?(i===q.answer?'correct':i===selected?'wrong':'dim'):i===selected?'selected':''}" data-exam-choice="${i}" ${submitted?'disabled':''}><span class="option-letter">${letters[i]}</span><span>${escapeHtml(choice)}</span></button>`).join('')}</div>
 ${submitted?`<div class="answer-box ${selected===q.answer?'':'error'}"><strong>${selected===q.answer?'Chính xác':answered?'Chưa đúng':'Chưa trả lời'} · Đáp án ${letters[q.answer]}</strong>${escapeHtml(q.explanation)}${state.mode==='quiz'&&study.cards[canonicalId(q)]?.misses>=3?`<p>Bạn đã sai câu này ${study.cards[canonicalId(q)].misses} lần. Hãy đối chiếu với học liệu trước khi làm lại.</p>`:''}${renderExplanationSlideLinks(q)}</div>`:''}
 <div class="question-footer"><button class="nav-button" data-exam-nav="-1" ${position===0?'disabled':''}>← Câu trước</button><div class="progress-copy">${submitted?'Xem đoạn nguồn bên cạnh':answered?'Đã chọn '+letters[selected]:'Chưa chọn đáp án'}</div><button class="nav-button primary" data-exam-nav="1" ${position===29?'disabled':''}>Câu tiếp theo →</button></div></article>
 <section class="grid-section"><div class="grid-heading"><span>30 câu trong đề</span><span>${answeredCount}/30 đã chọn</span></div><div class="number-grid exam-grid">${form.questionIds.map((id,i)=>{
  const given=attempt.answers[id],item=byId[id],className=submitted?(given===undefined?'skipped':given===item.answer?'done':'failed'):given===undefined?'':'selected';
  return `<button data-exam-index="${i}" class="${i===position?'current':''} ${className}" aria-label="Câu ${i+1}">${i+1}</button>`;
 }).join('')}</div></section>
 ${submitted?'':state.confirmSubmit?`<div class="submit-confirm"><strong>Nộp bài ngay?</strong><span>${30-answeredCount} câu chưa chọn sẽ tính là sai. Sau khi nộp, bạn có thể xem lại hoặc làm đề mới.</span><div><button class="outline-button" data-exam-cancel>Tiếp tục làm</button><button class="nav-button primary" data-exam-confirm>Xác nhận nộp</button></div></div>`:`<div class="submit-row"><button class="nav-button primary" data-exam-submit>Nộp bài và xem kết quả</button></div>`}`;
}
const speechRates=[0.5,0.75,1,1.25,1.5,1.75,2];
const speechKey='dai-cuong-speech-v1';
let speechRate=1,readOptions=false,reading=null;
try{
 const saved=JSON.parse(localStorage.getItem(speechKey));
 if(speechRates.includes(saved?.rate))speechRate=saved.rate;
 readOptions=saved?.options===true;
}catch{}
function voiceControls(q){
 if(!window.Audio&&(!window.speechSynthesis||!window.SpeechSynthesisUtterance))return '<small class="muted">Trình duyệt chưa hỗ trợ đọc câu hỏi.</small>';
 return `<div class="voice-controls">
  <button type="button" class="outline-button voice-toggle" data-speak="${q.id}" aria-label="Đọc câu hỏi" aria-keyshortcuts="R" title="R · Đọc hoặc dừng. Khi thiếu giọng Việt, nội dung đọc được gửi tới Google Dịch.">
   <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 4 5 9H2v6h3l6 5zM15 9a4 4 0 0 1 0 6M18 5a9 9 0 0 1 0 14"/></svg>
   <span data-speech-label>Đọc</span><kbd>R</kbd>
  </button>
  <select data-speech-rate aria-label="Tốc độ đọc" title="Tốc độ đọc">${speechRates.map(rate=>`<option value="${rate}" ${rate===speechRate?'selected':''}>${String(rate).replace('.',',')}×</option>`).join('')}</select>
  ${q.choices.length?`<label title="${state.mode==='recap'?'Đọc cả đáp án đúng':'Đọc cả các phương án theo thứ tự hiển thị'}"><input type="checkbox" data-speech-options ${readOptions?'checked':''}>${state.mode==='recap'?'Cả đáp án':'Cả A–'+letters[q.choices.length-1]}</label>`:''}
  <small role="status" data-speech-error></small>
 </div>`;
}
function updateSpeech(message=''){
 const button=$('[data-speak]');
 if(!button)return;
 button.setAttribute('aria-label',reading?'Dừng đọc':'Đọc câu hỏi');
 button.setAttribute('aria-pressed',String(!!reading));
 $('[data-speech-label]').textContent=reading?'Dừng':'Đọc';
 $('[data-speech-error]').textContent=message;
}
function stopReading(){
 if(!reading)return;
 const {audio}=reading;
 reading=null;
 if(audio){
  audio.onended=audio.onerror=null;
  audio.pause();
  audio.removeAttribute('src');
  audio.load();
 }else window.speechSynthesis.cancel();
 updateSpeech();
}
function readOnline(q,lines,part){
 if(!window.Audio){updateSpeech('Thiết bị chưa có giọng tiếng Việt.');return;}
 const chunks=[];
 for(let index=part;index<lines.length;index++){
  let text=lines[index].trim();
  while(text){
   const boundary=text.length>180?text.lastIndexOf(' ',180):text.length;
   const end=boundary>0?boundary:180;
   chunks.push({index,text:text.slice(0,end)});
   text=text.slice(end).trim();
  }
 }
 const audio=new window.Audio();
 const fail=()=>{
  if(reading?.audio!==audio)return;
  stopReading();
  updateSpeech('Không tải được giọng Việt. Kiểm tra mạng hoặc cài giọng tiếng Việt trên thiết bị.');
 };
 function play(pos){
  const chunk=chunks[pos];
  if(!chunk){reading=null;updateSpeech();return;}
  reading={audio,index:chunk.index,id:q.id,mode:state.mode};
  updateSpeech();
  audio.onended=()=>{if(reading?.audio===audio)play(pos+1);};
  audio.onerror=fail;
  audio.src='https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=vi&q='+encodeURIComponent(chunk.text);
  audio.defaultPlaybackRate=audio.playbackRate=speechRate;
  audio.play().catch(fail);
 }
 play(0);
}
function readQuestion(q,part=0){
 stopReading();
 const synth=window.speechSynthesis;
 const voice=synth?.getVoices().find(v=>/^vi([-_]|$)/i.test(v.lang));
 const lines=[q.question];
 if(readOptions&&state.mode==='recap'){
  lines.push(...recapAnswers(q));
 }else if(readOptions){
  const exam=state.mode==='exam';
  const choices=exam?q.choices:practiceOrder(q).map(i=>practiceChoice(q,i));
  choices.forEach((text,i)=>lines.push(letters[i]+'. '+text));
 }
 if(!voice||!window.SpeechSynthesisUtterance)return readOnline(q,lines,part);
 function speak(index){
  const utterance=new window.SpeechSynthesisUtterance(lines[index]);
  utterance.lang='vi-VN';
  utterance.voice=voice;
  utterance.rate=speechRate;
  reading={utterance,index,id:q.id,mode:state.mode};
  updateSpeech();
  utterance.onend=()=>{
   if(reading?.utterance!==utterance)return;
   reading=null;
   if(index+1<lines.length)speak(index+1);
   else updateSpeech();
  };
  utterance.onerror=()=>{
   if(reading?.utterance!==utterance)return;
   reading=null;
   readOnline(q,lines,index);
  };
  try{synth.speak(utterance);}catch{utterance.onerror();}
 }
 speak(part);
}
window.addEventListener?.('pagehide',stopReading);
function bindSpeech(){
 const button=document.querySelectorAll('[data-speak]')[0];
 if(reading&&(button?.dataset.speak!==reading.id||reading.mode!==state.mode))stopReading();
 if(!button)return;
 const q=byId[button.dataset.speak];
 updateSpeech();
 button.onclick=()=>reading?stopReading():readQuestion(q);
 const rate=$('[data-speech-rate]'),options=$('[data-speech-options]');
 function change(){
  speechRate=Number(rate.value);
  readOptions=options?.checked??readOptions;
  try{localStorage.setItem(speechKey,JSON.stringify({rate:speechRate,options:readOptions}));}catch{}
  if(reading?.audio&&this===rate)reading.audio.defaultPlaybackRate=reading.audio.playbackRate=speechRate;
  else if(reading)readQuestion(q,readOptions?reading.index:0);
 }
 rate.onchange=change;
 if(options)options.onchange=change;
}
function bind(){
 document.querySelectorAll('[data-de-review]').forEach(el=>el.onclick=()=>{
  study.deReview=el.dataset.deReview;
  study.readers[scopeKey()]={};
  render({position:'top'});
 });
 document.querySelectorAll('[data-position-toggle]').forEach(el=>el.onclick=()=>{
  hidePosition=!hidePosition;
  try{localStorage.setItem(hidePositionKey,hidePosition?'1':'0');}catch{}
  render();
  document.querySelectorAll('[data-position-toggle]')[0]?.focus?.({preventScroll:true});
 });
 bindSpeech();
 document.querySelectorAll('[data-bank-set]').forEach(el=>el.onclick=()=>selectBankScope(el.dataset.bankSet));
 const bankSet=$('.bank-set-select');if(bankSet)bankSet.onchange=event=>selectBankScope(event.target.value);
 document.querySelectorAll('[data-bank-kind]').forEach(el=>el.onclick=()=>switchScope(()=>state.bankKind=el.dataset.bankKind));
 document.querySelectorAll('[data-bank-reveal]').forEach(el=>el.onclick=()=>{const id=el.dataset.bankReveal;state.bankRevealed=state.bankRevealed.includes(id)?state.bankRevealed.filter(item=>item!==id):[...state.bankRevealed,id];render({resetEvidence:true});});
 document.querySelectorAll('[data-slide-open]').forEach(el=>el.onclick=()=>{slideViewer=el.dataset.slideOpen;slideZoom=1;render();});
 document.querySelectorAll('[data-slide-close]').forEach(el=>el.onclick=closeSlideViewer);
 document.querySelectorAll('[data-slide-step]').forEach(el=>el.onclick=()=>changeSlide(Number(el.dataset.slideStep)));
 document.querySelectorAll('[data-slide-zoom]').forEach(el=>el.onclick=()=>{slideZoom=slideZoom===1?1.6:1;render();});
 document.querySelectorAll('[data-review-notice-close]').forEach(el=>el.onclick=()=>{state.reviewNotice=false;render({position:'question'});});
 document.querySelectorAll('[data-source]').forEach(el=>el.onclick=()=>switchScope(()=>{state.source=el.dataset.source;state.chapter=0;}));
 document.querySelectorAll('[data-chapter]').forEach(el=>el.onclick=()=>switchScope(()=>state.chapter=Number(el.dataset.chapter)));
 document.querySelectorAll('[data-mode]').forEach(el=>el.onclick=()=>switchMode(el.dataset.mode));
 document.querySelectorAll('[data-review]').forEach(el=>el.onclick=()=>reviewFilter(el.dataset.review));
 const search=$('.search');if(search){search.oninput=searchInput;search.oncompositionend=searchInput;}
 document.querySelectorAll('[data-answer]').forEach(el=>el.onclick=()=>answerPractice(Number(el.dataset.answer)));
 document.querySelectorAll('[data-practice-retry]').forEach(el=>el.onclick=()=>retryPractice(el.dataset.practiceRetry));
 document.querySelectorAll('[data-nav]').forEach(el=>el.onclick=()=>el.dataset.nav==='1'?advancePractice():navigatePractice(state.index-1));
 document.querySelectorAll('[data-index]').forEach(el=>el.onclick=()=>navigatePractice(Number(el.dataset.index)));
 document.querySelectorAll('[data-bookmark]').forEach(el=>el.onclick=()=>{const q=byId[el.dataset.bookmark],id=isBank?canonicalId(q):q.id;state.bookmarks=isBookmarked(q)?state.bookmarks.filter(x=>!byId[x]||canonicalId(byId[x])!==id):[...state.bookmarks,id];
  if(state.review==='saved'){study.undo=id;render();return;}
  if(!el.setAttribute){render();return;}
  const saved=isBookmarked(q);
  el.textContent=saved?'★ Đã lưu':'☆ Lưu câu';
  el.classList.toggle('saved',saved);
  el.setAttribute('aria-label',(saved?'Bỏ lưu':'Lưu')+' câu hỏi');save();});
 document.querySelectorAll('[data-exam-start]').forEach(el=>el.onclick=()=>{const id=el.dataset.examStart,old=state.examAttempts[id],selected=examForms.find(form=>form.id===id);if(old&&!old.submittedAt){
  const confirmed=timeLeft(selected,old)>0&&window.confirm(`Làm lại sẽ bỏ ${Object.keys(old.answers).length} câu đã chọn. Còn ${clockText(timeLeft(selected,old))}. Bạn muốn bắt đầu lại?`);
  if(!timeLeft(selected,old)){state.examId=id;submitExam('time');return;}
  if(!confirmed)return;
 }if(old?.submittedAt){const score=selected.questionIds.reduce((n,qid)=>n+(old.answers[qid]===byId[qid].answer),0);(state.examHistory[id]??=[]).push({score,submittedAt:old.submittedAt});}state.examAttempts[id]={startedAt:Date.now(),answers:{},current:0,submittedAt:null};state.examId=id;state.confirmSubmit=false;render({position:'question',resetEvidence:true});});
 document.querySelectorAll('[data-exam-open]').forEach(el=>el.onclick=()=>{state.examId=el.dataset.examOpen;state.confirmSubmit=false;render({position:'question',resetEvidence:true});});
 document.querySelectorAll('[data-exam-back]').forEach(el=>el.onclick=()=>{state.examId=null;state.confirmSubmit=false;render({position:'top',resetEvidence:true});});
 document.querySelectorAll('[data-exam-choice]').forEach(el=>el.onclick=()=>answerExam(Number(el.dataset.examChoice)));
 document.querySelectorAll('[data-exam-nav]').forEach(el=>el.onclick=()=>navigateExam(activeAttempt().current+Number(el.dataset.examNav)));
 document.querySelectorAll('[data-exam-index]').forEach(el=>el.onclick=()=>navigateExam(Number(el.dataset.examIndex)));
 document.querySelectorAll('[data-exam-submit]').forEach(el=>el.onclick=()=>{state.confirmSubmit=true;render();$('.submit-confirm')?.scrollIntoView({block:'nearest',behavior:'smooth'});});
 document.querySelectorAll('[data-exam-cancel]').forEach(el=>el.onclick=()=>{state.confirmSubmit=false;render();});
 document.querySelectorAll('[data-exam-confirm]').forEach(el=>el.onclick=()=>submitExam());
}
document.addEventListener('keydown',e=>{
 if(slideViewer){if(e.key==='ArrowRight'){e.preventDefault();changeSlide(1);}if(e.key==='ArrowLeft'){e.preventDefault();changeSlide(-1);}return;}
 if($('.study-dialog')?.open||$('.focus-break')?.open)return;
 if(inkShortcut(e))return;
 if((e.key==='r'||e.key==='R')&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.repeat&&!e.isComposing){
  const focus=document.activeElement;
  if(focus?.isContentEditable||focus?.matches?.('textarea,input:not([type=checkbox]),select:not([data-speech-rate])'))return;
  const toggle=document.querySelectorAll('[data-speak]')[0];
  if(toggle){e.preventDefault();toggle.onclick();}
  return;
 }
 const focus=document.activeElement;
 const letterNav=/^[ad]$/i.test(e.key);
 if(letterNav&&(e.ctrlKey||e.metaKey||e.altKey||e.isComposing||e.defaultPrevented))return;
 if(focus?.isContentEditable)return;
 if(['SELECT','INPUT','TEXTAREA'].includes(focus?.tagName)&&
    !(letterNav&&focus.matches?.('[data-speech-rate],[data-speech-options]')))return;
 const next=e.key==='ArrowRight'||/^[d]$/i.test(e.key);
 const previousQuestion=e.key==='ArrowLeft'||/^[a]$/i.test(e.key);
 if(onQuestionPage()){
  if(next){e.preventDefault();advancePractice();}
  if(previousQuestion&&state.index>0){e.preventDefault();navigatePractice(state.index-1);}
  if(state.mode==='quiz'&&/^[1-5]$/.test(e.key)){e.preventDefault();const q=current();if(q&&Number(e.key)<=q.choices.length)answerPractice(practiceOrder(q)[Number(e.key)-1]);}
 }
 if(state.mode==='exam'&&activeAttempt()&&!activeAttempt().submittedAt){
  if(next&&activeAttempt().current<29){e.preventDefault();navigateExam(activeAttempt().current+1);}
  if(previousQuestion&&activeAttempt().current>0){e.preventDefault();navigateExam(activeAttempt().current-1);}
  if(['1','2','3','4'].includes(e.key)){e.preventDefault();answerExam(Number(e.key)-1);}
 }
});
setInterval(()=>{
 for(const item of examForms){
  const pending=state.examAttempts[item.id];
  if(!pending||pending.submittedAt||state.mode==='exam'&&state.examId===item.id)continue;
  const time=timeLeft(item,pending);
  if(!time){
   pending.submittedAt=pending.startedAt+item.durationSeconds*1000;
   pending.reason='time';
   if(state.mode==='exam'&&!state.examId)render();else save();
  }else if(state.mode==='exam'&&!state.examId){
   const line=document.querySelector('[data-exam-progress="'+item.id+'"]');
   if(line?.firstChild)line.firstChild.textContent=Object.keys(pending.answers).length+'/30 đã chọn · '+clockText(time);
  }
 }
 if(state.mode!=='exam')return;const form=activeForm(),attempt=activeAttempt();if(!form||!attempt||attempt.submittedAt)return;const remaining=timeLeft(form,attempt);if(remaining===0){submitExam('time');return;}const timer=$('#exam-timer');if(timer){timer.textContent=clockText(remaining);timer.classList.toggle('urgent',remaining<120);}},1000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&state.mode==='exam')render();});
render({position:state.mode==='reader'?'top':'preserve'});
