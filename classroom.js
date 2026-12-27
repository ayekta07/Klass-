// All slides and captions follow the media clock, including after a seek or speed change.
const Classroom=(()=>{
 const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
 const root='./narration/classroom/';
 const file=(id,ext)=>root+id+'.'+ext+'?v='+document.querySelector('meta[name="app-version"]').content;
 let active=null;
 function label(id){
  const record=state.classes?.[id];
  const mark=record?.score!=null?' · '+record.score+'/'+record.total:
   record?.time?' · '+clock(record.time):'';
  return (englishMode?'▶ A1 · Introductions':'▶ A1 · Tanışma')+mark
 }
 async function open(id){
  if(active)return;
  stop();
  const box=active=document.createElement('dialog');
  box.id='timeClass';
  box.dataset.language='';
  box.setAttribute('aria-labelledby','classTitle');
  box.innerHTML=`<div class="tcTop"><strong id="classTitle">Zaman Profesörü</strong><button aria-label="Dersi kapat">✕</button></div>
   <div class="tcLoad" role="status">Ders hazırlanıyor…</div>`;
  document.body.append(box);
  box.showModal();
  const get=s=>box.querySelector(s);
  const close=()=>box.close();
  get('button').onclick=close;
  box.onkeydown=e=>e.stopPropagation();
  const controller=new AbortController();
  box.onclose=()=>{
   controller.abort();
   box.remove();
   active=null;
   document.querySelectorAll('.classLaunch').forEach(b=>b.textContent=label(id))
  };
  try{
   const response=await fetch(file(id,'json'),{signal:controller.signal});
   if(!response.ok)throw Error(response.status);
   const data=await response.json();
   if(!box.open)return;
   if(data.id!==id||!data.cues?.length)throw Error('Invalid lesson');
   // Load this short track only on demand. A local blob permits precise
   // seeking even on servers that reply to Range requests with a full 200.
   get('.tcLoad').textContent='Ders sesi yükleniyor…';
   const track=await fetch(file(id,'mp3'),{signal:controller.signal});
   if(!track.ok)throw Error(track.status);
   const bytes=await track.blob();
   if(!box.open)return;
   const url=URL.createObjectURL(bytes);
   controller.signal.addEventListener('abort',()=>URL.revokeObjectURL(url));
   show(box,get,data,controller.signal,url)
  }catch(error){
   if(!box.open)return;
   console.error(error);
   const retry=document.createElement('button');
   retry.textContent='Tekrar dene';
   retry.onclick=()=>{box.addEventListener('close',()=>open(id),{once:true});close()};
   const message=get('.tcLoad')||box.appendChild(document.createElement('p'));
   message.textContent='Ders yüklenemedi. ';
   message.append(retry)
  }
 }
 function show(box,get,data,signal,url){
  const {id,duration,cues,questions,chapters}=data;
  const record=(state.classes??={})[id]??={time:0,answers:[]};
  get('#classTitle').textContent=data.level+' · '+data.title;
  get('.tcLoad').outerHTML=`
   <div class="tcScreen">
    <div class="tcSky">
     <div class="tcOrbit" aria-hidden="true"><i></i><i></i></div>
     <svg viewBox="0 0 900 115" aria-hidden="true">
      <g fill="#0f112e" opacity=".55">
       <path d="M0 115V76h23v-8h4v8h24V57h8v19h30V63h11v17h21V58l20 14v-9l23 13v14h46V69h13V46l8-10 8 10v23h13V44h10v25h24V53l13-13 14 13v26h15V66h38v9h8V44h11v28h40V56l16-15 16 15v15h45V47h27V37h8v10h12V29l11-26 11 26v53h25V45h14v23h28V47h32v22h34V49h32v28h41V57h26v23h36V57h32v17h70v41Z"/>
       <path d="M0 95h900v20H0z"/>
      </g>
      <circle cx="560" cy="41" r="7" fill="#ffdb91"/><path d="M560 36v5h4" fill="none" stroke="#302950" stroke-width="1.5"/>
      <path d="M0 93h900" stroke="#ffe5a8" stroke-dasharray="3 12 3 24" stroke-width="4" opacity=".57"/>
     </svg>
     <div class="tcEra"></div>
     <div class="tcSlide"><small></small><strong></strong><span></span></div>
     <div class="tcHost"><canvas width="480" height="714" role="img" aria-label="Zaman Profesörü"></canvas></div>
    </div>
    <div class="tcCaption"><div lang="tr"></div><div lang="en"></div></div>
   </div>
   <div class="tcControls">
    <div class="tcTimeline"><time></time><input aria-label="Ders konumu" type="range" min="0" step="0.1"><time></time></div>
    <div class="tcActions">
     <button aria-label="10 saniye geri">↶ 10</button><button class="tcPlay"></button><button aria-label="10 saniye ileri">10 ↷</button>
     <select aria-label="Dinleme hızı"><option value="0.75">Yavaş · 0,75×</option><option value="1">Normal · 1×</option><option value="1.25">1,25×</option><option value="1.5">1,5×</option></select>
     <select aria-label="Altyazı"><option value="both">TR + EN</option><option value="tr">Türkçe</option><option value="en">English</option><option value="off">Kapalı</option></select>
    </div>
    <div class="tcNotice" role="status"></div>
   </div>
   <nav class="tcChapters" aria-label="Ders bölümleri"></nav>
   <section class="tcTest" hidden></section>
   <div class="tcFoot"><span>Zaman Profesörü</span><button></button></div>`;
  get('.tcEra').textContent=data.location;
  sprite('explorers').then(sheet=>{
   const canvas=get('canvas');
   if(!canvas)return;
   const src=figureSource(sheet,4,0);
   canvas.getContext('2d').drawImage(src,(480-src.width)/2,714-src.height)
  }).catch(()=>get('.tcHost')?.remove());
  const player=new Audio(), bar=get('input'), play=get('.tcPlay'), test=get('.tcTest');
  const [back,,forward,speed,cc]=get('.tcActions').children;
  const slide=get('.tcSlide'), caption=get('.tcCaption'), notice=get('.tcNotice');
  const score=get('.tcFoot button');
  const buttons=chapters.map((name,i)=>{
   const b=document.createElement('button');
   b.textContent=(i+1)+' · '+name;
   b.onclick=()=>seek(cues.find(c=>c.chapter===i).at);
   get('.tcChapters').append(b);
   return b
  });
  const clamp=t=>Math.min(duration,Math.max(0,t));
  let pending=clamp(record.time||0), last=null, saved=-1, frame;
  const position=()=>pending??clamp(player.currentTime);
  bar.max=duration;
  get('.tcTimeline time:last-child').textContent=clock(duration);
  speed.value=String(record.rate||1);
  cc.value=record.cc||(englishMode?'en':'both');
  function persist(){
   record.time=Math.floor(position()*10)/10;
   try{localStorage.setItem(key,JSON.stringify(state))}
   catch{notice.textContent='Kayıt alanı kapalı. İlerlemen yalnızca bu oturumda saklanacak.'}
  }
  function draw(){
   const t=position(), cue=cues.findLast(c=>c.at<=t)||cues[0];
   bar.value=t;
   bar.style.setProperty('--tcDone',(100*t/duration)+'%');
   if(get('time').textContent!==clock(t))get('time').textContent=clock(t);
   const turn=cue.turn!=null&&t>=cue.turn;
   const key=cue.at+':'+turn+':'+cc.value;
   if(key!==last){
    last=key;
    buttons.forEach((b,i)=>b.setAttribute('aria-current',String(i===cue.chapter)));
    box.dataset.scene=cue.chapter;
    slide.children[0].textContent=turn?'Sıra sende':chapters[cue.chapter];
    if(slide.children[1].textContent!==cue.title){
     slide.children[1].textContent=cue.title;
     if(!state.still&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
      slide.animate([{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'}],{duration:380})
    }
    slide.children[2].textContent=cue.tip;
    for(const line of caption.children){
     const lang=line.lang;
     line.textContent=cue[lang];
     line.hidden=cc.value!=='both'&&cc.value!==lang;
     line.classList.toggle('spoken',cue.lang===lang)
    }
   }
   const action=!player.paused?'Ⅱ Duraklat':t>=duration?'↺ Baştan':t>0?'▶ Sürdür':'▶ Başlat';
   if(play.textContent!==action)play.textContent=action;
   if(Math.floor(t)!==saved){saved=Math.floor(t);persist()}
  }
  function tick(){
   applyPosition();draw();
   if(!player.paused)frame=requestAnimationFrame(tick)
  }
  // A metadata-only response sometimes exposes just the first buffered
  // seconds as seekable. Keep the requested position until it is available.
  function applyPosition(){
   if(pending==null||!player.readyState)return;
   const ranges=player.seekable;
   if(pending>0&&player.readyState<3&&(!ranges.length||ranges.end(ranges.length-1)+.1<pending))return;
   const target=pending;
   player.currentTime=target;
   if(Math.abs(player.currentTime-target)<.2)pending=null
  }
  function seek(to){
   test.hidden=true;
   to=clamp(to);
   pending=to;applyPosition();
   draw();persist();
   if(to===duration)quiz()
  }
  function setSpeed(){
   player.defaultPlaybackRate=player.playbackRate=record.rate=+speed.value;
   player.preservesPitch=true;
   persist()
  }
  speed.onchange=setSpeed;
  cc.onchange=()=>{record.cc=cc.value;draw();persist()};
  bar.oninput=()=>seek(+bar.value);
  back.onclick=()=>seek(position()-10);
  forward.onclick=()=>seek(position()+10);
  player.oncanplaythrough=player.onprogress=player.oncanplay=applyPosition;
  player.onloadedmetadata=()=>{
   applyPosition();
   setSpeed();draw()
  };
  player.onplaying=()=>{
   box.classList.toggle('running',!state.still);
   cancelAnimationFrame(frame);tick()
  };
  player.onpause=()=>{
   box.classList.remove('running');cancelAnimationFrame(frame);draw();persist()
  };
  player.onended=()=>{pending=duration;draw();quiz()};
  player.onerror=()=>{notice.textContent='Ses yüklenemedi. Bağlantını kontrol edip tekrar başlat.'};
  play.onclick=async()=>{
   if(!player.paused)return player.pause();
   if(!appVolume()){notice.textContent='Uygulama sesi kapalı. Ayarlar’dan sesi açabilirsin.';return}
   notice.textContent='';
   test.hidden=true;
   if(position()>=duration)seek(0);
   if(player.error){pending=position();player.load()}
   applyPosition();
   setMediaLevel(player,appVolume());
   try{await player.play()}catch{if(box.open)notice.textContent='Ses başlatılamadı. Yeniden dene.'}
  };
  const updateResult=()=>score.textContent=record.score!=null?'Son test · '+record.score+'/'+questions.length+' →':'Mini teste geç →';
  function quiz(){
   player.pause();persist();
   test.hidden=false;
   const picks=record.answers;
   const total=questions.length;
   const n=picks.length;
   if(n===total){
    record.score=questions.filter((q,i)=>q.answer===picks[i]).length;
    record.total=total;
    record.finished=position()>=duration;
    persist();updateResult();
    test.innerHTML='<h2 tabindex="-1"></h2><div></div><button>Testi tekrar çöz</button>';
    get('.tcTest h2').textContent='Sonucun · '+record.score+' / '+total;
    questions.forEach((q,i)=>{
     const row=document.createElement('p');
     row.textContent=(picks[i]===q.answer?'✓ ':'✗ ')+q.line+' → '+q.choices[q.answer]+' · '+q.why;
     get('.tcTest div').append(row)
    });
    get('.tcTest button').onclick=()=>{record.answers=[];quiz()}
   }else{
    const q=questions[n];
    test.innerHTML='<small>Mini test · '+(n+1)+' / '+total+'</small><h2 tabindex="-1"></h2><strong lang="en"></strong><div></div><p role="status"></p><button hidden></button>';
    get('.tcTest h2').textContent=q.prompt;
    get('.tcTest strong').textContent=q.line;
    const next=get('.tcTest>button');
    q.choices.forEach((option,i)=>{
     const b=document.createElement('button');
     b.textContent=option;
     b.onclick=()=>{
      if(picks.length!==n)return;
      picks.push(i);
      if(picks.length===total)return quiz();
      persist();
      for(const choice of get('.tcTest div').children)choice.disabled=true;
      get('.tcTest p').textContent=(i===q.answer?'Doğru! ':'Doğru yanıt “'+q.choices[q.answer]+'”. ')+q.why;
      next.hidden=false;next.textContent='Sonraki soru →';next.onclick=quiz;next.focus()
     };
     get('.tcTest div').append(b)
    })
   }
   get('.tcTest h2').focus({preventScroll:true});
   test.scrollIntoView({block:'nearest'})
  }
  score.onclick=quiz;
  window.addEventListener('pagehide',persist,{signal});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){player.pause();persist()}},{signal});
  signal.addEventListener('abort',()=>{
   persist();cancelAnimationFrame(frame);
   player.oncanplaythrough=player.onprogress=player.oncanplay=player.onpause=player.onerror=player.onloadedmetadata=player.onended=player.onplaying=null;
   player.pause();player.removeAttribute('src');player.load()
  });
  player.preload='auto';
  box.append(player);
  player.src=url;
  updateResult();draw();
  if(position()>=duration)quiz()
 }
 return {open,label}
})();
