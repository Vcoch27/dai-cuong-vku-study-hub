// Store only marks, separately from scores. Each question has its own undo stack.
const sheets = new Map();
let active, database, palette = 0;
const colors = [
  ['Xanh dương / Vàng', '#1756ce', '#ffe35e'],
  ['Đỏ / Hồng', '#dc354a', '#ff9bb4'],
  ['Xanh lá / Xanh ngọc', '#06855e', '#72e5bb'],
];
const tools = {
  select: ['Chọn đáp án', 'V', 'M5 3l15 9-7 1-3 7z'],
  pen: ['Bút vẽ', 'P', 'M4 16 16 4a2.8 2.8 0 0 1 4 4L8 20l-5 1zM14 6l4 4'],
  highlight: ['Tô chữ', 'H', 'M9 16l-3-3L17 2l5 5-11 11zM6 13l-4 6h5l3-3M3 22h17'],
  erase: ['Tẩy nét', 'E', 'M10 21 3 14 15 2l7 7-12 12h11M7 10l7 7'],
  undo: ['Hoàn tác', 'Control+Z', 'M9 5 3 11l6 6M3 11h11q7 0 7 8'],
  redo: ['Làm lại nét', 'Control+Y', 'M15 5l6 6-6 6M21 11H10q-7 0-7 8'],
  clear: ['Xóa nét câu này', 'Shift+Delete', 'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7'],
};
function actionButton(name) {
  const [label, key, path] = tools[name];
  const shortcut = key.replace('Control','Ctrl');
  return `<button type="button" data-ink="${name}" title="${label} (${shortcut})" aria-label="${label}" aria-keyshortcuts="${key}">
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>
    ${['pen','highlight'].includes(name)?`<span>${label}</span><kbd>${key}</kbd>`:''}</button>`;
}
function openDB() {
  return database ??= new Promise((resolve,reject)=>{
    const request = indexedDB.open('dai-cuong-ink',1);
    request.onupgradeneeded = () => request.result.createObjectStore('sheets');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
function loadSheet(key) {
  if (sheets.has(key)) return sheets.get(key);
  const sheet = {marks:[], past:[], future:[], failed:false};
  sheets.set(key,sheet);
  sheet.ready = openDB().then(db=>new Promise((resolve,reject)=>{
    const request=db.transaction('sheets').objectStore('sheets').get(key);
    request.onsuccess=()=>{sheet.marks=request.result || [];resolve();};
    request.onerror=()=>reject(request.error);
  })).catch(()=>{sheet.failed=true;});
  return sheet;
}
async function persist(key,sheet) {
  try {
    const db=await openDB();
    await new Promise((resolve,reject)=>{
      const tx=db.transaction('sheets','readwrite'), store=tx.objectStore('sheets');
      if(sheet.marks.length)store.put(sheet.marks,key);
      else store.delete(key);
      tx.oncomplete=resolve;
      tx.onabort=()=>reject(tx.error);
    });
  } catch {
    sheet.failed=true;
    if(active?.key===key)active.update();
  }
}

export function inkShortcut(e) {
  if (!active || e.defaultPrevented || e.isComposing || e.altKey ||
      e.target?.closest?.('input,textarea,select,[contenteditable],dialog')) return false;
  const k=e.key.toLowerCase();
  const action=e.ctrlKey||e.metaKey ? (k==='z' ? (e.shiftKey?'redo':'undo') : k==='y'?'redo':null)
    : e.shiftKey && k==='delete' ? 'clear'
    : ({p:'pen', h:'highlight', e:'erase', v:'select', escape:'select'})[k];
  if(!action)return false;
  e.preventDefault();
  if(!e.repeat)active.run(action);
  return true;
}

// Find the nearest character, including on touch screens and disabled answer buttons.
function textHitboxes(block) {
  const text=block.querySelector('span:last-child')?.firstChild || block.firstChild;
  const boxes=[],range=document.createRange();
  if(text?.nodeType!==3)return boxes;
  for(let i=0;i<text.length;i++){
    range.setStart(text,i);
    range.setEnd(text,i+1);
    const r=range.getBoundingClientRect();
    boxes.push([r.x+r.width/2,r.y+r.height/2]);
  }
  return boxes;
}
function nearest(boxes,e) {
  let min=Infinity, index=0;
  boxes.forEach(([x,y],i)=>{
    const d=(x-e.clientX)**2+4*(y-e.clientY)**2;
    if(d<min){min=d;index=i;}
  });
  return index;
}

// Keep freehand shapes intact. For a horizontal stroke over words, also
// remember the text range so a line break can split the underline in two.
function anchorLine(mark,node,rect) {
  const points=mark.points;
  if(!points || points.length<2)return;
  let [x1,y1]=points[0], [x2,y2]=points.at(-1);
  if(Math.abs(x2-x1)*rect.width<22 || points.some(([,y])=>Math.abs(y-y1)*rect.height>5))return;
  const boxes=textHitboxes(node);
  if(!boxes.length)return;
  const hit=(x,y)=>nearest(boxes,{clientX:rect.x+x*rect.width,clientY:rect.y+y*rect.height});
  const first=hit(x1,y1),last=hit(x2,y2);
  const [ax,ay]=boxes[first],[bx,by]=boxes[last];
  if(first===last || Math.abs(ay-by)>2 || Math.abs(ax-rect.x-x1*rect.width)>9 ||
      Math.abs(bx-rect.x-x2*rect.width)>9 || Math.abs(ay-rect.y-y1*rect.height)>16)return;
  mark.line={start:Math.min(first,last),end:Math.max(first,last)+1,
    offset:rect.y+(y1+y2)*rect.height/2-ay, width:rect.width, height:rect.height};
}

export function mountInk(title,key) {
  active?.dispose();
  active=null;
  if(!title?.closest || !key)return;
  const card=title.closest('.question-card');
  const sheet=loadSheet(key);
  const bar=document.createElement('div');
  bar.className='ink-bar';
  bar.setAttribute('role','group');
  bar.setAttribute('aria-label','Ghi chú trên câu hỏi');
  bar.innerHTML=`<div class="ink-tools">${['select','pen','highlight','erase'].map(actionButton).join('')}</div>
    <div class="ink-colors" hidden>${colors.map(([label],i)=>`<button type="button" data-color="${i}" aria-label="${label}" title="${label}"></button>`).join('')}</div>
    <div class="ink-tools">${['undo','redo','clear'].map(actionButton).join('')}</div>
    <small role="status"></small>`;
  const area=document.createElement('div');
  area.className='ink-area';
  title.before(bar,area);
  area.append(title);
  for(const node of card.querySelectorAll('.options,.bank-editorial-note,.bank-original-options,.recap-answer'))area.append(node);
  const blocks=new Map([['title',title]]);
  area.querySelectorAll('.option,.bank-original-options li,[data-recap-choice]').forEach((node,i)=>{
    blocks.set(String(node.dataset.answer??node.dataset.examChoice??node.dataset.recapChoice??i),node);
  });
  const ns='http://www.w3.org/2000/svg';
  const svg=document.createElementNS(ns,'svg');
  svg.setAttribute('aria-hidden','true');
  area.append(svg);
  const status=bar.querySelector('small');
  let mode='select', gesture, loaded=false, frame;
  function update(){
    area.dataset.inkMode=mode;
    for(const btn of bar.querySelectorAll('[data-ink]')){
      const a=btn.dataset.ink;
      const stack={undo:sheet.past,redo:sheet.future,clear:sheet.marks}[a];
      if(stack)btn.disabled=!stack.length;
      else btn.setAttribute('aria-pressed',String(mode===a));
    }
    bar.querySelector('.ink-colors').hidden=!['pen','highlight'].includes(mode);
    for(const btn of bar.querySelectorAll('[data-color]')){
      const i=Number(btn.dataset.color);
      btn.style.setProperty('--swatch',colors[i][mode==='highlight'?2:1]);
      btn.setAttribute('aria-pressed',String(i===palette));
    }
    status.textContent=sheet.failed?'Nét vẽ chỉ được giữ trong phiên này.':mode==='select'?'':
      (mode==='highlight'?'Kéo qua chữ để tô. ':mode==='erase'?'Chạm vào nét cần xóa. ':'')+'Chọn lại để tắt hoặc nhấn Esc.';
  }
  function draw(){
    frame=0;
    const origin=area.getBoundingClientRect();
    const fragment=document.createDocumentFragment();
    const marks=gesture?.preview??sheet.marks;
    marks.forEach((mark,i)=>{
      const node=blocks.get(mark.block);
      if(!node)return;
      const add=(tag,attrs)=>{
        const el=document.createElementNS(ns,tag);
        for(const [attr,val] of Object.entries(attrs))el.setAttribute(attr,val);
        el.dataset.mark=String(i);
        fragment.append(el);
      };
      const r=node.getBoundingClientRect();
      const line=mark.line;
      if(mark.points && (!line || (r.width===line.width && r.height===line.height))){
        const points=mark.points.map(([x,y])=>[r.left-origin.left+x*r.width,r.top-origin.top+y*r.height]);
        if(points.length===1)points.push([points[0][0]+0.1,points[0][1]]);
        add('polyline',{points:points.join(' '),stroke:colors[mark.color][1],fill:'none','stroke-width':2.6,'stroke-linejoin':'round','stroke-linecap':'round'});
      }else{
        const text=node.querySelector('span:last-child')?.firstChild || node.firstChild;
        const {start,end}=line||mark;
        if(text?.nodeType!==3 || end>text.length)return;
        const range=document.createRange();
        range.setStart(text,start);
        range.setEnd(text,end);
        for(const rect of range.getClientRects()){
          if(line){
            const y=rect.y-origin.y+rect.height/2+line.offset;
            add('line',{x1:rect.left-origin.x,x2:rect.right-origin.x,y1:y,y2:y,stroke:colors[mark.color][1],'stroke-width':2.6,'stroke-linecap':'round'});
          }else{
            add('rect',{x:rect.x-origin.x,y:rect.y-origin.y,width:rect.width,height:rect.height,rx:2,fill:colors[mark.color][2],opacity:.65});
          }
        }
      }
    });
    svg.replaceChildren(fragment);
  }
  function redraw(){if(!frame)frame=requestAnimationFrame(draw);}
  function commit(marks) {
    sheet.past.push(sheet.marks);
    if(sheet.past.length>60)sheet.past.shift();
    sheet.future=[];
    sheet.marks=marks;
    persist(key,sheet);
    update();redraw();
  }
  function run(action){
    if(gesture){gesture=null;redraw();}
    if(action==='clear'){
      if(sheet.marks.length)commit([]);
    }else if(action==='undo'||action==='redo'){
      const [from,to]=action==='undo'?[sheet.past,sheet.future]:[sheet.future,sheet.past];
      if(from.length){to.push(sheet.marks);sheet.marks=from.pop();persist(key,sheet);redraw();}
    }else mode=mode===action?'select':action;
    update();
  }
  bar.onclick=e=>{
    const btn=e.target.closest('button');
    if(!btn)return;
    if(btn.dataset.ink)run(btn.dataset.ink);
    else {palette=Number(btn.dataset.color);update();}
  };
  function sample(e){
    const {mark,rect,boxes,start}=gesture;
    if(mark.points){
      const x=(e.clientX-rect.x)/rect.width, y=(e.clientY-rect.y)/rect.height;
      const last=mark.points.at(-1);
      if(!last||Math.hypot((last[0]-x)*rect.width,(last[1]-y)*rect.height)>1)
        mark.points.push([+x.toFixed(5),+y.toFixed(5)]);
    }else{
      const end=nearest(boxes,e);
      mark.start=Math.min(start,end);
      mark.end=Math.max(start,end)+1;
    }
    redraw();
  }
  // A quick drag should not initiate inertial scrolling and eat the next tap.
  svg.addEventListener('touchstart',e=>{
    if(mode!=='select' && e.cancelable)e.preventDefault();
  },{passive:false});
  svg.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0||gesture||mode==='select'||!loaded)return;
    e.preventDefault();
    if(mode==='erase'){
      const hit=e.target.dataset.mark;
      if(hit!=null)commit(sheet.marks.filter((_,i)=>i!==Number(hit)));
      return;
    }
    let distance=Infinity,block,rect;
    for(const [id,node] of blocks){
      const r=node.getBoundingClientRect(), d=Math.max(0,r.top-e.clientY,e.clientY-r.bottom);
      if(d<distance){distance=d;rect=r;block=id;}
    }
    const mark={block,color:palette};
    if(mode==='pen')mark.points=[];
    const boxes=mark.points?null:textHitboxes(blocks.get(block));
    if(boxes&&!boxes.length)return;
    svg.setPointerCapture(e.pointerId);
    gesture={id:e.pointerId,mark,rect,boxes,start:boxes&&nearest(boxes,e),preview:[...sheet.marks,mark]};
    sample(e);
  };
  svg.onpointermove=e=>{if(gesture?.id===e.pointerId)sample(e);};
  svg.onpointerup=e=>{
    if(gesture?.id!==e.pointerId)return;
    sample(e);
    const marks=gesture.preview;
    anchorLine(gesture.mark,blocks.get(gesture.mark.block),gesture.rect);
    gesture=null;
    commit(marks);
  };
  svg.onlostpointercapture=svg.onpointercancel=e=>{
    if(gesture?.id===e.pointerId){gesture=null;redraw();}
  };
  const observer=new ResizeObserver(redraw);
  blocks.forEach(node=>observer.observe(node));
  const handle=active={key,run,update,dispose(){
    observer.disconnect();
    cancelAnimationFrame(frame);
  }};
  update();
  sheet.ready.then(()=>{
    if(active!==handle)return;
    loaded=true;
    update();redraw();
  });
}
