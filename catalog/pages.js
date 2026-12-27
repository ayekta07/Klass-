const CoursePages=(()=>{
 // Keep controls and text lines whole when an older activity needs multiple pages.
 function breaks(host,height,total,origin){
  const blocks=[];
  function record(rect){
   if(rect.height>0&&rect.height<height-6)blocks.push([Math.floor(rect.top-origin),Math.ceil(rect.bottom-origin)]);
  }
  const walk=document.createTreeWalker(host,NodeFilter.SHOW_TEXT);
  const range=new Range();
  while(walk.nextNode()){
   const node=walk.currentNode;
   if(!node.data.trim()||node.parentElement.closest('button,select,svg,script,style,[hidden],.dialogPages'))continue;
   range.selectNodeContents(node);
   for(const rect of range.getClientRects())record(rect);
  }
  host.querySelectorAll('button,select,input,textarea,summary,.categoryTile,.studyTerms>div,.studyQuote,.rcTile,.studyHead,.courseFilters,.rcTop,.shelfNav,article.card,.lise-card,.littleLevel,.studyActions,.studyBar').forEach(el=>{
   if(!el.closest('.dialogPages'))record(el.getBoundingClientRect());
  });
  const cuts=[0];
  for(let pos=0;pos+height<total-1;){
   let edge=pos+height,prev;
   do{
    prev=edge;
    for(const [start,end] of blocks)if(start<edge-1&&end>edge+1&&start>pos+12)edge=start;
   }while(edge<prev);
   pos=edge;cuts.push(pos);
  }
  cuts.push(total);
  return cuts;
 }
// Overflowing dialogs use the same previous/next controls. Keep the original
 // elements and listeners alive, including forms and media in progress.
 function dialogs(){
  const active=new WeakMap();
  function update(d){
   if(!d.open)return;
   const state=active.get(d)??{index:0};
   const nav=state.nav;
   const freeScroll=d.matches('#guide:not(.touring)'),offset=d.scrollTop;
   if(state.sync)d.removeEventListener('scroll',state.sync);
   d.classList.remove('pagedModal');
   d.style.removeProperty('--modal-size');
   if(nav)nav.hidden=true;
   const size=d.scrollHeight;
   if(size<=d.clientHeight+1){state.index=0;d.scrollTop=0;return}
   const room=Math.min(d.clientHeight,innerHeight-70);
   if(!nav||!nav.isConnected){
    const bar=document.createElement('div');
    bar.className='dialogPages';bar.setAttribute('role','navigation');
    bar.innerHTML='<button type="button" aria-label="Previous">‹</button><span aria-live="polite"></span><button type="button" aria-label="Next">›</button><button type="button" aria-label="Kapat">×</button>';
    d.append(bar);state.nav=bar;active.set(d,state);
   }
   d.classList.add('pagedModal');
   const [prev,counter,next,close]=state.nav.children;
   state.nav.hidden=false;
   close.onclick=()=>d.close();
   // The companion supports continuous scrolling as well as page buttons.
   if(freeScroll){
    d.style.setProperty('--modal-size',room+'px');
    const end=d.scrollHeight-d.clientHeight;
    const steps=Math.max(1,Math.ceil(end/Math.max(80,d.clientHeight-24)));
    const stride=Math.max(1,end/steps);
    const position=()=>Math.round(d.scrollTop/stride);
    state.sync=()=>{
     prev.disabled=d.scrollTop<=1;
     next.disabled=d.scrollTop>=end-1;
     const label=(1+Math.max(0,Math.min(steps,position())))+' / '+(steps+1);
     if(counter.textContent!==label)counter.textContent=label;
    };
    prev.onclick=()=>d.scrollBy(0,-Math.ceil(stride));
    next.onclick=()=>d.scrollBy(0,Math.ceil(stride));
    d.addEventListener('scroll',state.sync);
    d.scrollTop=offset;
    state.sync();
    return;
   }
   const pages=breaks(d,Math.max(90,room-8),size,d.getBoundingClientRect().top-d.scrollTop);
   function turn(i){
    state.index=Math.max(0,Math.min(i,pages.length-2));
    const start=pages[state.index];
    d.style.setProperty('--modal-size',(pages[state.index+1]-start+2)+'px');
    d.scrollTop=start;
    counter.textContent=(state.index+1)+' / '+(pages.length-1);
    prev.disabled=!state.index;next.disabled=state.index===pages.length-2;
   }
   prev.onclick=()=>turn(state.index-1);next.onclick=()=>turn(state.index+1);
   turn(state.index);
  }
  const pending=new Set();
  const schedule=d=>{
   if(!d||pending.has(d))return;
   pending.add(d);requestAnimationFrame(()=>{pending.delete(d);update(d)});
  };
  new MutationObserver(events=>{
   for(const e of events){
    const el=e.target;
    if(el.closest('.dialogPages'))continue;
    const d=el.closest('dialog');
    if(!d){for(const n of e.addedNodes)if(n.matches?.('dialog[open]'))schedule(n);continue}
    if(e.attributeName==='open'&&d===el&&!d.open){
     const state=active.get(d);
     if(state?.sync)d.removeEventListener('scroll',state.sync);
     state?.nav.remove();active.delete(d);d.classList.remove('pagedModal');d.scrollTop=0;continue
    }
    if(e.type==='childList'&&e.addedNodes[0]?.className==='dialogPages')continue;
    if(e.type==='childList'&&active.has(d)&&el!==d.querySelector('.tcTimeline'))active.get(d).index=0;
    schedule(d);
   }
  }).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['open','hidden']});
  const scan=()=>document.querySelectorAll('dialog[open]').forEach(schedule);
  addEventListener('resize',scan);scan();
 }
 function attach(root,dock,refresh){
  const header=document.querySelector('header'),view=document.createElement('div'),leaf=document.createElement('div');
  view.className='courseWindow';leaf.className='courseLeaf';
  root.before(view);view.append(leaf);leaf.append(root,document.getElementById('discover'));
  const [,prev,label,next]=dock.children;
  let cuts=[0,0],index=0,job=0;
  function show(i){
   index=Math.max(0,Math.min(cuts.length-2,i));
   leaf.style.setProperty('--leaf',-cuts[index]+'px');
   leaf.style.setProperty('--cut',Math.max(0,cuts.at(-1)-cuts[index+1])+'px');
   prev.disabled=!index;next.disabled=index===cuts.length-2;
   const value=(index+1)+' / '+(cuts.length-1);
   if(label.textContent!==value)label.textContent=value;
  }
  function layout(){
   job=0;refresh();
   const top=Math.ceil(header.getBoundingClientRect().bottom);
   view.style.setProperty('--start',top+'px');
   const box=leaf.getBoundingClientRect(),total=Math.ceil(box.height);
   let room=view.clientHeight-5;
   dock.hidden=total<=room;
   if(!dock.hidden)room-=dock.offsetHeight;
   cuts=dock.hidden?[0,total]:breaks(leaf,Math.max(85,room),total,box.top);
   show(index);
  }
  function schedule(){if(!job)job=requestAnimationFrame(layout)}
  prev.onclick=()=>show(index-1);next.onclick=()=>show(index+1);
  leaf.addEventListener('focusin',e=>{
   if(!e.target.matches('button,a,input,textarea,select,summary,[tabindex="0"]'))return;
   const y=e.target.getBoundingClientRect().top-leaf.getBoundingClientRect().top;
   const n=cuts.findIndex(p=>p>y)-1;
   if(n>=0&&n!==index)show(n);
  });
  const resize=new ResizeObserver(schedule);resize.observe(leaf);resize.observe(header);
  new MutationObserver(events=>{
   if(events.some(e=>e.target===root&&e.type==='childList'))index=0;
   schedule();
  }).observe(root,{childList:true,subtree:true,attributes:true,attributeFilter:['open']});
  addEventListener('resize',schedule);
  dialogs();layout();
 }
 return {attach};
})();
