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
  layout();
 }
 return {attach};
})();
