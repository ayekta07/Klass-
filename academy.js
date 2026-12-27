const Academy=(()=>{
 const labels={core:'İngilizce Kitaplığı',medical:'Tıp İngilizcesi',software:'Yazılım İngilizcesi',school:'Lise İngilizcesi',exam:'12. sınıf · Sınav tekrarı',kids:'Minik Kaşifler',ear:'Sesle Erişim',social:'Günlük ve sosyal İngilizce',business:'İş İngilizcesi'};
 const areas={core:0,medical:4,software:5,school:7,kids:8,ear:6};
 const modes=['Rehberli','Kelime','Gramer','Cümle kur','Telaffuz'];
 const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 const mark=()=>state.learning??={completed:{},days:{},read:[],pending:[]};
 const levelIndex=()=>Math.min(5,Math.max(0,Number(mark().level??state.placementResult?.level??state.base)||0));
 const mix=a=>{
   a=a.slice();
   for(let i=a.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [a[i],a[j]]=[a[j],a[i]];
   }
   return a;
 };
 let links=[],bookPromise;
 const btn=(text,fn,cls='outline',attrs='')=>`<button class="${cls}" data-act="${links.push(fn)-1}" ${attrs}>${text}</button>`;
 function bookCover(title,l,n){
   const index=bookOrder[57*l+n-3];
   return CoursePlus.tile(n<3?CoursePlus.picture({g:'core',l,i:n}):CoursePlus.book(index));
 }
 function select(values,current,action,label){
   const id=links.push(el=>action(Number(el.value)))-1;
   return `<select aria-label="${label}" data-choice="${id}">${values.map((v,i)=>`<option value="${i}" ${i===current?'selected':''}>${esc(v)}</option>`).join('')}</select>`;
 }
 function tile(t,number,count,done){
   return CoursePlus.tile(CoursePlus.picture(t))+`<strong>${esc(t.title)}<small>${englishMode?'Lesson':'Ders'} ${number} · ${count} ${englishMode?(count===1?'question':'questions'):'soru'}${t.g?(englishMode?' · Reading':' · Okuma'):''}${done?' · ✓':''}</small></strong><span aria-hidden="true">→</span>`;
 }
 function arrows(p,pages,turn){
   return '<div class="rcTop courseNav">'+btn('‹',()=>turn(p-1),'outline',p?'aria-label="Previous"':'disabled')+'<b>'+(p+1)+' / '+pages+'</b>'+btn('›',()=>turn(p+1),'outline',p+1<pages?'aria-label="Next"':'disabled')+'</div>';
 }
 const pageSize=()=>innerHeight<440?1:innerHeight<630?2:3;
 function screen(title,back,make,kicker='İngilizce Kitaplığı',top=true,cover=''){
   stop();page=medContext=0;header();links=[];
   app.innerHTML=`<section id="academy"><div class="studyHead">${btn('‹ Geri',back)}<span>${esc(kicker)}</span>${btn('Ana sayfa',launchHome)}</div><h1>${cover}${esc(title)}</h1>${make()}</section>`;
   ea('academy').onchange=e=>links[e.target.dataset.choice]?.(e.target);
   ea('academy').onclick=e=>{
    const b=e.target.closest('button[data-act]');
    if(b&&!b.disabled)links[b.dataset.act]?.(b);
   };
   if(top)scrollTo(0,0);
 }
 const choices=(items,selected,fn)=>`<div class="studyActions">${items.map((name,i)=>btn(esc(name),()=>fn(i),i===selected?'primary':'outline',`aria-pressed="${i===selected}"`)).join('')}</div>`;
 function cards(items,fn){
   return `<div class="studyCards">${items.map(([a,b],i)=>btn(`<small>${esc(a)}</small><strong>${esc(b)}</strong>`,()=>fn(i),'box studyCard')).join('')}</div>`;
 }
 const sentence=t=>t.chunks.join(' ');
 function hear(text,lesson){
   const listen=(label,pace)=>btn(label,b=>{
     readEnglish(text,{pace,fail:()=>{
       if(b.isConnected)b.textContent=englishMode?'Voice unavailable':'Ses kullanılamıyor';
     }});
   });
   if(lesson&&(lesson.id==='core0'||lesson.group==='ear')){
     return listen(englishMode?'▷ Normal':'▷ Normal dinle',1)+listen(englishMode?'Slow':'Yavaş dinle',.8)
   }
   return listen('▷ Dinle',1);
 }
 const glossary=t=>`<div class="studyTerms">${t.words.map(([a,b])=>`<div><strong lang="en">${esc(a)}</strong><span>${esc(b)}</span>${hear(a)}</div>`).join('')}</div>`;
 function note(t){
   return `<p>${esc(t.rule)}</p><div class="studyQuote"><strong lang="en">${esc(sentence(t))}</strong><p>${esc(t.tr)}</p>${hear(sentence(t),t)}</div>`;
 }
 function intro(i){
   const t=syllabus.school[i];
   return `<details class="box"><summary>Önce öğren · ${esc(t.title)}</summary><p>${t.words.map(w=>esc(w.join(' — '))).join(' · ')}</p><p>${esc(t.rule)}</p><strong lang="en">${esc(sentence(t))}</strong><p>${esc(t.tr)}</p></details>`;
 }
 function tools(group){
   return `<div class="studyBar"><button onclick="Academy.pick('${group}')">Çalışma türü</button>${group==='core'?`<button onclick="Academy.plan()">30 gün</button><button onclick="Academy.shelf()">Kitaplarım</button>`:`<button onclick="Academy.list('${group}')">Konu anlatımı</button>`}${group==='school'?'<button onclick="Academy.list(\'exam\')">12 · Sınav tekrarı</button>':''}</div>`;
 }
 function pick(group){
   screen(labels[group],launchHome,()=>`${group==='core'?shortcuts():''}<div class="box"><h2>Ne çalışmak istersin?</h2><p>Rehberli derste önce kelimeleri öğren, ardından kuralı incele ve cümle kur. Tek beceri seçersen yalnız o çalışmayı görürsün.</p>
   ${cards([['Adım adım','Rehberli ders'],['Anlam ve tekrar','Sadece kelime'],['Kural ve örnek','Sadece gramer'],['Parçaları sırala','Cümle kur'],['Sesli tekrar','Telaffuz'],['Mevcut etkinlikler',group==='school'?'Sınıf seç':group==='ear'?'Dinleme dersleri':group==='core'?'Okuma atölyesi · 360 metin':'Karma çalışma']],i=>i===5?go(areas[group]):list(group,i))}</div>`,labels[group]);
 }
 function shortcuts(onShelf=false){
   return `<div class="studyBar"><button class="classLaunch" onclick="Classroom.open('core0')">${Classroom.label('core0')}</button><button class="${onShelf?'':'primary'}" onclick="Academy.plan()">30 günlük plan</button><button ${onShelf?'class="primary" aria-current="page"':''} onclick="Academy.shelf()">Kitaplarım</button><button onclick="Academy.list('social')">Günlük ve sosyal</button></div>`;
 }
 function shelf(){
   const books=[['Temel gramer','A1–A2'],['Orta düzey gramer','B1–B2'],['Karma gramer','A1–C2'],['Kelime çalışması','A1–C2'],['İş İngilizcesi','Ofis ve e-posta'],['Okuma atölyesi','360 metin'],['Günlük ve sosyal','90 ders']];
   screen('Kitaplarım',()=>pick('core'),()=>`<div class="bookShelf">${shortcuts(true)}`+cards(books.map(([a,b])=>[b,a]),i=>[
    ()=>list('core',2,0,[0,1]),()=>list('core',2,2,[2,3]),()=>list('core',2),()=>list('words',1),()=>list('business'),()=>fables(),()=>list('social')
   ][i]())+'</div>');
 }
 function story(i){
   const r=rows[i],word=r[4][0];
   const lines=r[2].split(/(?<=[.!?])\s+/);
   const line=lines.find(s=>s.toLowerCase().includes(word.toLowerCase()))||lines[0];
   const words=line.split(' '),size=Math.max(1,Math.ceil(words.length/7)),chunks=[];
   for(let n=0;n<words.length;n+=size)chunks.push(words.slice(n,n+size).join(' '));
   return {level:levels[Math.floor(i/10)],group:'story',i,id:'story'+i,title:r[0],rule:why[i*2],words:storyPairs[i],chunks,tr:'Metindeki ifadeyi aynı sırayla kur. Anahtar sözcük — '+word,passage:r[2],translation:r[3]};
 }
 const kidSteps=()=>englishMode?['First steps','Colours','Stars']:['İlk Keşif','Renkli Yol','Yıldız Avı'];
 const tag=(g,l)=>g==='kids'?kidSteps()[l]:levels[l];
 function texts(g,l){
  const entries=sourceShelf[g]?.[l]||[];
  const original=entries.filter(x=>x[2]).map(([title,url,text,owner,license],i)=>({g,l,i,title,url,text,owner,license,id:'reading-'+g+'-'+l+'-'+i,extra:entries.filter(x=>!x[2])[i]}))
  return original.concat((CoursePlus.briefs[g+'-'+l]||[]).map((item,n)=>{
   const i=n+original.length;
   return {...item,g,l,i,id:'reading-'+g+'-'+l+'-'+i};
  }))
 }
 const finished=r=>!!mark().completed[r.id];
 function reading(group,l,i=0,back=launchHome){
  const readings=texts(group,l),r=readings[i];if(!r)return back();
  const en=englishMode,tr=(a,b)=>en?b:a;
  const attr=()=>r.original?'<small>TikLiona</small>':'<details><summary>'+tr('Metin bilgisi','Text credits')+'</summary><small>'+esc(r.owner)+(r.owner.includes('Wikipedia')?tr(' katkıda bulunanları',' contributors'):'')+' · '+tr('Alıntı, dipnotlar çıkarıldı','Excerpt, references omitted')+' · <a target="_blank" rel="noopener noreferrer" href="'+r.url+'">'+tr('Orijinal','Original')+' ↗</a> · <a target="_blank" rel="noopener noreferrer" href="https://creativecommons.org/licenses/'+r.license+'/">CC '+r.license.replace('/',' ').toUpperCase()+'</a></small></details>';
  const line=r.text,parts=line.split(/\s+/),indices=parts.map((_,j)=>j).filter(j=>/^[A-Za-z]{3,}[.,!?]?$/.test(parts[j])&&!/^(the|and|are|that|this|with|from|for|have|has)$/i.test(parts[j]));
  const at=r.original?parts.findIndex(w=>w.replace(/[^A-Za-z]/g,'')===r.key):indices[Math.floor(indices.length/2)]??parts.length-1;
  const key=parts[at].replace(/[^a-zA-Z'-]/g,'');
  const listen=()=>hear(line,group==='ear'&&r.original?{group}:null);
  const child=group==='kids',area=child?'kid':group==='medical'?'med':group==='software'?'dev':'book';
  const title=tag(group,l)+' · '+(labels[group]||({words:tr('Kelime ve gramer','Words and grammar'),trip:tr('Zaman yolculuğu','Time travel')})[group]);
  function done(){
    mark().completed[r.id]=true;save();
    screen(r.title,back,()=>'<div class="box embeddedText"><strong>✓ '+tr('Okuma tamamlandı','Reading complete')+'</strong><p lang="en">'+esc(line)+'</p>'+btn(tr('Derslere dön','Back to lessons'),back,'primary')+(i+1<readings.length?btn(esc(readings[i+1].title)+' →',()=>reading(group,l,i+1,back)):'')+'</div>',title)
  }
  const prompts=[["What am I doing?|Singing|Reading|Running","Who is singing?|The speaker|A dog|Two friends"],["What kind of food is mentioned?|Cat food|Bird food|Dog food","How many types are there?|Many|Only one|Exactly two"],["Where are dogs found?|All over the world|Only in cities|Only on farms","When is this true?|Today|Only in the past|Next year"],["Who carries the tray?|Tom|Sam|Ben","What is on the tray?|Ripe bananas|Green apples|Fresh bread"],["Where are these things often found?|In a park|At a station|In a shop","What can people sit on there?|Benches|Trees|Ponds"],["What form of transport is described?|Passenger trains|Buses|Ships","How is the journey usually described?|Comfortable|Dangerous|Difficult"],["Who worked with the girl?|Her mother|Her aunt|Her sister","Where did they work?|In the fields|At a market|In a school"],["How are oral tales passed on?|By word of mouth|In writing only|Through photographs","Which other form is mentioned?|Literary|Musical|Architectural"],["What has become part of English sayings?|The morals|The authors’ names|The illustrations","How familiar are many of these fables?|Well known|Almost forgotten|Known only to experts"],["Which city is the setting?|Nairobi|Lagos|Cairo","What did the boys lack?|A home|A city to live in|A group of companions"],["What kind of writing is a short story?|Narrative fiction|A factual report|A verse dictionary","How long does it typically take to read?|One sitting|Several weeks|A whole year"],["Which restriction is rejected?|Only old material counts|Only new material counts|Only songs count","What can folklore also include by implication?|Contemporary material|Obsolete material alone|Ancient texts exclusively"],["Who is the Honeyguide?|Ngede|Gingile|An unnamed man","How is Gingile described?|Greedy|Generous|Timid"],["Which larger work contains the allegory?|The Republic|The Odyssey|The Symposium","Whose example is cited?|Plato’s|Homer’s|Aristotle’s"],["What often informs new satire?|Earlier satire|Weather reports|Scientific data","What does reprising suggest here?|Reusing familiar elements|Avoiding all conventions|Discarding earlier work"],["Whose death is mentioned?|Simbegwire’s mother’s|Simbegwire’s sister’s|Simbegwire’s father’s","How did Simbegwire react?|With sorrow|With relief|With amusement"],["How do flashbacks move through time?|Backward|Forward|Without a shift","What must the audience grasp?|The underlying chronology|The author’s biography|The ending in advance"],["Which tradition does modernism often reject?|Nineteenth-century realism|Ancient epic poetry|Medieval allegory","Which qualification is central to this claim?|How realism is defined|Where a novel was printed|Who first read the text"]];
  if(group==='core'&&!r.original){
    const tasks=prompts[l*3+i].map(t=>t.split('|'));
    const hidden=parts.map((part,j)=>j===at?part.replace(key,'_____'):part).join(' ');
    const pool=[...new Set(parts.map(x=>x.replace(/[^a-zA-Z'-]/g,'')).filter(x=>x&&x.toLowerCase()!==key.toLowerCase()))];
    tasks.splice(1,0,[hidden,key,...(l===0&&i===0?['running','reading']:mix(pool).slice(0,2))]);
    const render=(n,choice)=>{
      const [ask,answer,...rest]=tasks[n];
      screen(r.title,back,()=>'<div class="rc"><div class="rcTop"><b>'+levels[l]+' · '+(n+1)+' / 3</b>'+listen()+'</div>'+
        '<article class="rcText" lang="en">'+esc(n===1?ask:line)+'</article><section lang="en">'+
        (n===1?'':'<h2>'+esc(ask)+'</h2>')+tasks[n].order.map(x=>btn(esc(x),()=>{
          voyageLog('Reading',tag(group,l)+' · '+r.title,x===answer,['excerpt',group,l,i],null,n);
          render(n,x);travelCheer(x===answer)
        },'outline '+(choice?(x===answer?'rcYes':x===choice?'rcNo':''):''),choice?'disabled':'')).join('')+'</section>'+
        (choice?'<div role="status">'+(choice===answer?'✓ '+tr('Doğru','Correct'):'✗ '+tr('Doğru cevap','Correct answer')+' · '+esc(answer)+'<p>'+esc(line)+'</p>')+'</div>'+
        (n<2?btn(tr('Devam →','Next →'),()=>render(n+1),'primary'):'<div class="rcTop">'+btn(tr('Bitir','Finish'),done,'primary')+btn(tr('Sesli tekrar','Say it aloud'),()=>oralFinal([line],done,area))+'</div>'):'')+
        attr()+(r.extra?'<a target="_blank" rel="noopener noreferrer" href="'+r.extra[1]+'">'+esc(r.extra[0])+' ↗</a>':'')+'</div>',title,true,group==='core'?bookCover(r.title,l,i):'');
    };
    tasks.forEach(t=>t.order=mix(t.slice(1)));render(0);return
  }
  function quiz(){
    const hidden=parts.map((part,j)=>j===at?part.replace(key,'_____'):part).join(' ');
    const options=r.original?[key,...mix(readings.filter(x=>x.original&&x!==r&&!line.toLowerCase().includes(x.key.toLowerCase())).map(x=>x.key)).slice(0,2)]:[...new Set([key,...readings.filter(x=>x!==r).map(x=>x.text.match(/[A-Za-z]{3,}/g)?.at(-1)),...parts.map(s=>s.replace(/[^a-zA-Z'-]/g,''))].filter(x=>x&&x.length>1))].filter((x,j,a)=>a.findIndex(y=>x.toLowerCase()===y.toLowerCase())===j).slice(0,3);
    let locked=false;
    function check(b,x){
      if(locked)return;locked=true;const ok=x===key;
      ea('readChoices').querySelectorAll('button').forEach(n=>{n.disabled=true;if(n.textContent===key)n.classList.add('good')});
      if(!ok)b.classList.add('bad');
      ea('readResult').textContent=(ok?'✓ ':tr('Doğru kelime','Correct word')+' · '+key+' — ')+line;
      ea('readDone').hidden=false;
      voyageLog('Reading',tag(group,l)+' · '+r.title,ok,['excerpt',group,l,i]);travelCheer(ok)
    }
    screen(r.title,back,()=>'<div class="box embeddedText"><p lang="en">'+esc(hidden)+'</p>'+listen()+'<div id="readChoices" class="studyActions">'+mix(options).map(x=>btn(esc(x),b=>check(b,x))).join('')+'</div><p id="readResult" role="status" lang="en"></p><div id="readDone" hidden>'+btn(tr('Bitir','Finish'),done,'primary')+btn(tr('Sesli tekrar','Say it aloud'),()=>oralFinal([line],done,area))+'</div></div>',title)
  }
  screen(r.title,back,()=>'<article class="box embeddedText'+(child?' childReading':'')+'" data-language="excerpt"><p lang="en">'+esc(line)+'</p><div class="studyActions">'+listen()+btn(tr('Kendini dene →','Practise →'),quiz,'primary')+'</div>'+attr()+(r.extra?'<a target="_blank" rel="noopener noreferrer" href="'+r.extra[1]+'">'+esc(r.extra[0])+' ↗</a>':'')+'</article>',title)
 }
 function list(group,mode=0,l=group==='school'||group==='exam'?2:group==='kids'?0:levelIndex(),range=null,filter=0,p=0){
   const basic=group==='words',school=group==='school',social=group==='social',kids=group==='kids',exam=group==='exam';
   const topics=school?['9. sınıf','10. sınıf','11. sınıf','12. sınıf']:social?['Tümü','Günlük','WhatsApp','Gmail','Instagram','X','Facebook']:null;
   const indices=kids?[0,1,2]:range||[0,1,2,3,4,5];
   if(!indices.includes(l))l=indices[0];
   let lessons=basic?[...syllabus.core,...Array.from({length:60},(_,i)=>story(i)),...syllabus.words]:syllabus[group].slice();
   if(group==='business')lessons.push(...syllabus.social.filter(t=>t.title.startsWith('Gmail')));
   if(school)lessons=lessons.filter(t=>(t.band??Math.floor(t.i/8))===filter&&t.level===levels[l]);
   else if(kids)lessons=lessons.filter(t=>(t.band??Math.floor(t.i/2))===l);
   else lessons=lessons.filter(t=>t.level===levels[l]);
   if(social&&filter)lessons=lessons.filter(t=>t.title.startsWith(topics[filter]));
   const levelsHere=[l];
   const readings=levelsHere.flatMap(j=>texts(group,j));
   if(mode===2&&group==='core')readings.push(...texts('words',l));
   const cases=lessons.filter(t=>t.brief);
   const items=lessons.filter(t=>!t.brief);
   readings.forEach((r,j)=>items.splice(Math.min(j*2+1,items.length),0,r));
   items.unshift(...cases);
   const size=pageSize(),pages=Math.max(1,Math.ceil(items.length/size));
   p=Math.min(p,pages-1);
   const reload=()=>list(group,mode,l,range,filter,p);
   const back=()=>range||basic||['social','business'].includes(group)?shelf():exam?liseHome():pick(group);
   function open(i){const item=items[i];if(item.g)return reading(item.g,item.l,item.i,reload);study(item,mode,reload,i+1<items.length?()=>open(i+1):null)}
   const questions=t=>t.g?t.g==='core'&&!t.original?3:1:mode===0?t.brief?t.checks.length:t.words.length+2:mode===1?t.words.length:1;
   screen(labels[group]||'Kelime çalışması',back,()=>`
    <div class="rc rcShelf">
     <div class="courseFilters">
      ${basic?'':select(modes,mode,i=>list(group,i,l,range,filter),'Çalışma türü')}
      ${topics?select(topics,filter,i=>list(group,mode,school?2:l,range,i),'Konu') :''}
      ${select(indices.map(i=>tag(group,i)),indices.indexOf(l),i=>list(group,mode,indices[i],range,filter),'Seviye')}
      ${school?btn('Sınav',()=>list('exam',mode,2)):''}
     </div>
     ${items.slice(p*size,p*size+size).map((t,k)=>btn(tile(t,p*size+k+1,questions(t),t.g?finished(t):mark().completed[t.id+'-'+mode]),()=>open(p*size+k),'outline rcTile')).join('')}
     ${arrows(p,pages,i=>{p=i;reload()})}
     ${group==='core'?'<details><summary>'+(englishMode?'More activities':'Diğer çalışmalar')+'</summary>'+shortcuts()+'</details>':''}
    </div>`,tag(group,l)+' · '+items.length+(englishMode?' lessons':' ders'));
 }
function workPractice(t,back,next){
   const tr=(a,b)=>englishMode?b:a;
   const attempts=t.checks.map(q=>mix(q.slice(1,4)));
   let draft='',score=0;
   const show=(step,make)=>screen(t.title,back,()=>'<div class="rc">'+make()+'</div>',t.level+' · '+tr('İş senaryosu','Work scenario')+' · '+step+' / 4');
   const brief=()=>'<div lang="en">'+esc(t.brief)+'</div>';
   const reference=()=>'<details><summary>'+tr('Metne bak','Review brief')+'</summary>'+brief()+'</details>';
   function question(n,choice){
     const [ask,right,,,why]=t.checks[n];
     show(n+1,()=>`
      ${choice?reference():brief()}
      <div class="rcTop">${hear(t.brief,t)}<details><summary>${tr('Kelimeler','Words')}</summary>${glossary(t)}</details></div>
      <section lang="en"><strong>${esc(ask)}</strong>
      ${attempts[n].map(x=>btn(esc(x),()=>{
         if(x===right)score++;
         voyageLog('Yazılım',t.level+' · '+t.title,x===right,['academy','software',t.i,0],null,n);
         question(n,x);travelCheer(x===right)
       },'outline '+(choice?(x===right?'rcYes':x===choice?'rcNo':''):''),choice?'disabled':'')).join('')}</section>
      ${choice?'<div role="status" lang="en">'+esc(why)+'</div>'+btn(n?tr('Yanıtını yaz →','Write a reply →'):tr('Devam →','Next →'),()=>n?write():question(1),'primary'):''}`);
   }
   function write(){
     show(3,()=>brief()+'<strong lang="en">'+esc(t.prompt)+'</strong><textarea id="devDraft" lang="en" rows="4" maxlength="1600" placeholder="Write your answer in English…" aria-label="Your answer"></textarea>'+
       btn(tr('Örnekle karşılaştır','Compare with example'),()=>{draft=ea('devDraft').value.trim();if(draft)compare()},'primary','id="devCompare"'));
     const input=ea('devDraft');
     input.value=draft;
     input.oninput=()=>{ea('devCompare').disabled=!input.value.trim()};
     input.oninput();
   }
   function compare(){
     show(4,()=>'<div class="rcTop"><strong>'+tr('Örnek yanıt','Sample answer')+'</strong>'+hear(t.example,t)+'</div><p lang="en">'+esc(t.example)+'</p>'+
       '<details><summary>'+tr('Yanıtım','My answer')+'</summary><p lang="en" style="white-space:pre-wrap;overflow-wrap:anywhere">'+esc(draft)+'</p></details>'+
       '<strong>'+tr('Kendini değerlendir','Self-check')+'</strong>'+
       t.criteria.map(c=>'<label lang="en"><input type="checkbox" style="width:auto;min-width:0"> '+esc(c)+'</label>').join('')+
       '<div class="rcTop">'+btn(tr('Düzenle','Edit'),write)+btn(tr('Bitir ✓','Finish ✓'),finish,'primary')+'</div>');
   }
   function finish(){
     mark().completed[t.id+'-0']=true;save();
     screen(t.title,back,()=>'<div class="rc"><strong>✓ '+tr('Okuduğunu anlama','Reading comprehension')+' · '+score+' / 2</strong>'+note(t)+
       '<div class="rcTop">'+btn(tr('Listeye dön','Back to list'),back)+btn(tr('Tekrarla','Retry'),()=>workPractice(t,back,next))+(next?btn(tr('Sıradaki →','Next →'),next,'primary'):'')+'</div></div>',t.level+' · '+tr('Tamamlandı','Completed'));
   }
   question(0)
 }
function study(t,mode,back,next=null,day=null){
   if(t.brief&&mode===0&&day==null)return workPractice(t,back,next);
   let selected=[],step=0;
   const seq=mode===0?['terms',...t.words.map((_,i)=>i),'rule','grammar','build']:mode===1?['terms',...t.words.map((_,i)=>i)]:mode===2?['rule','grammar']:mode===3?['build']:['speak'];
   const order=mix(seq.filter(Number.isInteger));
   const deck=mix((t.chunks||[]).map((_,i)=>i));
   if(deck.every((x,i)=>x===i))deck.reverse();
   const advance=()=>{step++;draw()};
   function done(){
     mark().completed[t.id+'-'+mode]=true;
     if(day!=null)mark().days[day]=true;
     save();
     screen('Çalışma tamamlandı',back,()=>`<div class="box"><h2>✓ ${esc(t.title)}</h2>${mode===1?glossary(t):note(t)}${day!=null?btn('Günün ek okuması →',()=>fables('',false,(Number(day.split('-')[1])+levels.indexOf(t.level)*15)%100)):''}<div class="studyActions">${btn('Tekrarla',()=>study(t,mode,back,next,day))}${next?btn('Sıradaki →',next,'primary'):btn('Listeye dön',back,'primary')}</div></div>`,t.level+' · '+modes[mode]);
   }
   function ask(question,answers,right,hint){
     let locked=false;
     return `<h2>${esc(question)}</h2><div class="studyActions">${mix([...new Set(answers)]).map(a=>btn(esc(a),b=>{
       if(locked)return;
       b.disabled=true;
       locked=a===right;
       voyageLog(Number.isInteger(seq[step])?'Kelime':'Gramer',t.level+' · '+t.title,locked,['academy',t.group,t.i,mode],Number.isInteger(seq[step])?t.words[order[seq[step]]]:null);
       ea('explain').textContent=locked?'Doğru! '+hint:'Bir daha dene. '+hint;
       ea('ahead').hidden=!locked;
     })).join('')}</div><p role="status" id="explain"></p><div id="ahead" hidden>${btn('Devam →',advance,'primary')}</div>`;
   }
   function task(){
     const part=seq[step];
     if(part==='terms')return `<h2>Kelimeleri tanı</h2>${glossary(t)}${btn('Kendini dene →',advance,'primary')}`;
     if(Number.isInteger(part)){
       const [en,tr]=t.words[order[part]];
       return ask(t.context?sentence(t)+' → '+en:t.group==='words'?t.title+' → '+en:en,t.words.map(w=>w[1]),tr,en+' — '+tr);
     }
     if(part==='rule')return `<h2>${t.passage?'Metinde gör':'Kuralı keşfet'}</h2>${t.passage?`<p lang="en">${esc(t.passage)}</p><details><summary>Türkçesi</summary>${esc(t.translation)}</details>`:''}${note(t)}${btn('Kuralı uygula →',advance,'primary')}`;
     if(part==='grammar'){
       const at=Math.floor(t.chunks.length/2);
       return ask(t.chunks.map((s,i)=>i===at?'_____':s).join(' '),t.chunks,t.chunks[at],t.rule);
     }
     if(part==='speak')return `${note(t)}${btn('Telaffuza başla',()=>oralFinal([sentence(t)],skip=>skip?back():done()),'primary')}`;
     const output=()=>selected.map(j=>t.chunks[j]).join(' ');
     return `<h2>Cümleyi kur</h2><p>${esc(t.tr)}</p><div id="assembled" class="studyQuote" lang="en" aria-live="polite">…</div><div class="studyActions">${deck.map(i=>btn(esc(t.chunks[i]),b=>{
       selected.push(i);b.disabled=true;
       ea('assembled').textContent=output();
       if(selected.length===deck.length){
         const ok=output()===sentence(t);
         voyageLog('Cümle kur',t.level+' · '+t.title,ok,['academy',t.group,t.i,mode]);
         ea('statusBuild').textContent=ok?'Doğru!':'Örnekteki sırayı tekrar dene. '+t.rule;
         ea('finishBuild').hidden=!ok;
       }
     })).join('')}</div><p id="statusBuild" role="status"></p><div class="studyActions">${btn('Sıfırla',()=>{selected=[];draw(false)})}${btn('İpucu',()=>ea('statusBuild').textContent=sentence(t))}<div id="finishBuild" hidden>${btn('Bitir ✓',advance,'primary')}</div></div>`;
   }
   function draw(top=true){
     if(step===seq.length)return done();
     screen(t.title,back,()=>`${step===0&&t.id==='core0'?btn(Classroom.label(t.id),()=>Classroom.open(t.id),'classLaunch'):''}<div class="box"><progress max="${seq.length}" value="${step+1}"></progress>${task()}</div>`,t.level+' · '+modes[mode]+' · '+(step+1)+' / '+seq.length,top);
   }
   draw();
 }
 function schedule(l){
   const result=[];
   for(let w=0;w<5;w++){
     const n=l*5+w;
     const lessons=[syllabus.core[n],story(2*n),syllabus.social[n],story(2*n+1),
       [syllabus.ear[2*l],syllabus.medical[l],syllabus.ear[2*l+1],syllabus.software[l],syllabus.business[l]][w]];
     const review=lessons.map(t=>t.words[w%t.words.length]);
     if(w)review.push(result[(w-1)*6].words[0]);
     result.push(...lessons,{level:levels[l],id:'review'+n,group:'review',title:`${w+1}. tekrar · Hatırla`,words:review});
   }
   return result;
 }
 function plan(l=levelIndex(),p=0){
   const days=schedule(l),history=mark().days,id=i=>levels[l]+'-'+i;
   function open(i){
     const t=days[i],back=()=>plan(l,Math.floor(i/size));
     study(t,t.group==='review'?1:0,back,i<29?()=>open(i+1):null,id(i));
   }
   const count=days.filter((_,i)=>history[id(i)]).length;
   const next=days.findIndex((_,i)=>!history[id(i)]);
   const size=pageSize(),pages=Math.ceil(30/size);
   p=Math.min(p,pages-1);
   screen('30 günlük plan',launchHome,()=>`<div class="rc rcShelf">
    <div class="courseFilters">${select(levels,l,i=>{mark().level=i;save();plan(i)},'Seviye')}
     ${next<0?'<b>✓</b>':btn(`Devam et · ${next+1}. gün`,()=>open(next),'primary')}
     ${btn('Kitaplar',()=>fables())}</div>
    ${days.slice(p*size,p*size+size).map((t,k)=>btn(tile(t,p*size+k+1,t.words.length+(t.group==='review'?0:2),history[id(p*size+k)]),()=>open(p*size+k),'outline rcTile')).join('')}
    ${arrows(p,pages,n=>plan(l,n))}
   </div>`,levels[l]+' · '+count+' / 30 gün');
 }
 function termsFor(text){
   const words=[...new Set(text.toLowerCase().match(/[a-z]+/g))];
   return words.filter(w=>w.length>=4&&Object.hasOwn(dict,w)&&dict[w]&&!['that','then','there','this','with','they','their','from','were','them','said','would','when','what','which','have','been','will','some'].includes(w))
     .sort((a,b)=>b.length-a.length).slice(0,5).map(w=>[w,dict[w]]);
 }
 function annotated(paragraph){
   return paragraph.split(/([a-zA-Z]+)/).map(w=>Object.hasOwn(dict,w.toLowerCase())&&typeof dict[w.toLowerCase()]==='string'&&/^[a-zA-Z]+$/.test(w)?
    `<span class="readWord" onclick="meaning('${w.toLowerCase()}')">${w}</span>`:esc(w)).join('');
 }
 function books(){
   if(!bookPromise)bookPromise=new Promise((resolve,reject)=>{
     const tag=document.createElement('script');
     tag.src='./anthology.js?v=1.12.0';
     tag.onload=resolve;tag.onerror=()=>{tag.remove();bookPromise=null;reject()};
     document.head.append(tag);
   });
   return bookPromise;
 }
 const readingClues=["Kral her evden bir bardak süt ister.","Kralın uzun yolculukta ayakları ağrır.","Yolcular sıcaktan ağacın gölgesine sığınır.","Başarısız denemeler hangi malzemelerin işe yaramadığını gösterir.","Önceki yalanlar çobanın güvenilirliğini yok eder.","Turnalar ekine zarar verir.","Kaplumbağa hızlarını yarışarak ölçmeyi önerir.","Karınca su ararken pınara gelir.","Maymun bir denizcinin evcil hayvanıdır.","İlk daveti tilki yapar.","Kuzu sürüden ayrılınca savunmasız kalır.","Tilki avcılardan çekinir.","Çakıl taşları su seviyesini yükseltir.","Kız sütü satmak için pazara gider.","Kaleme öğüt veren onu yapan kişidir.","Çocuk ilk zamanlarda ağacın çevresinde oynar.","Meleğin kimliği son cümlede anne olarak açıklanır.","Ördek yavrularına zaman kazandırır.","Yarışmacılar kazanmak yerine arkadaşlarına yardım eder.","Anne mutfakta akşam yemeği hazırlamaktadır.","Genç mezuniyetine hazırlanmaktadır.","Çocuk babasıyla zaman geçirmek ister.","Baba oğluna yoksulluğu göstermek ister.","Baba çocuğa bir torba çivi verir.","Dedenin elleri titremektedir.","Baba maçlara düzenli olarak gelir.","Kelebeğin ilerleyememesi gözlemciyi endişelendirir.","Varlıklı kişiler taşın etrafından dolaşır.","Çoban ve köpekler sürüyü dikkatle korur.","Çift kıyafetleri yüzünden küçümsenir.","Çocuk düşünce canı yanar.","Çukura iki kurbağa düşer.","Savunma için rakibin çocuğun olmayan kolunu tutması gerekir.","Adamın görevi kayayı itmektir.","Mühendisin hedefi bir köprü kurmaktır.","Sızan su yol kenarındaki çiçekleri besler.","Konuşma berberde başlar.","Anlatıcı çocuğu ilk kez ormanda görür.","Büyükanne ibadeti geciktirmemeyi öğütler.","Adam önce kendi tatlı alışkanlığını bırakır.","Mücevherler kızının değerini anlatan bir benzetmedir.","Geyik bir gözünü kaybetmiştir.","Tüccar kuşun şarkılarını sever.","Halk Nasreddin’i öne çıkarır.","Eşeğin yükü iki çuval buğdaydır.","Tüccar önce tuz yükler.","Çekirge hem üşür hem acıkır.","Tilkiyi harekete geçiren açlıktır.","Başlangıçta horozlar kedileri yönetir.","Gül ormanda açar.","Adam kayıp paraların sayısını otuzdan kırka çıkarır.","Buruşan para yine aynı değeri taşır.","Tohumlar hükümdarın halefini belirlemek için kullanılır.","Küçük bağış veren kişi için büyük fedakârlıktır.","Nasir’in çaldığı çalgı flüttür.","Çift başlangıçta mutludur.","Kadın ödemenin her yıl tekrarlanacağını öğrenmek ister.","İlk eş ihmal edilen ruhu temsil eder.","Adam rüyasında aslandan kaçar.","Genç kalbinin güzelliğiyle övünür.","Kral zenginliğine rağmen huzursuzdur.","Komşularının zararını düşünmediği için pişman olur.","Komşusunun aç olduğunu fark etmemiştir.","Baba altın renkli kâğıdın boşa harcandığını düşünür.","Birlikleri bozulunca savunmasız kalırlar.","Olay uçakta geçer.","Öykü oyunun kumara dönüşebileceğini anlatır.","Yolcu taşı verebilmeyi sağlayan cömertliği ister.","Yıllarca süren sağlık tek gecelik ağrıyla karşılaştırılır.","Sikaki ilerleyen yaşta da öğrenilebileceğini gösterir.","Bahçede üç yaşlı adam vardır.","Adada duygular kişileştirilmiştir.","Ashe acısını geçmişteki başarılarıyla karşılaştırır.","Gösteri felsefe dersinde yapılır.","Kasabada daha önce alkol satılmazdı.","Her oğul aynı ağacı başka bir mevsimde görür.","Gülü yetiştiren kişi dikenlerden dolayı vazgeçer.","Bardağı tutma süresi arttıkça yük ağır gelir.","Adam dondurucu soğukta bekler.","Anlatıcı arabasını silmektedir.","Bahçıvan herkesin eylemlerinden sorumlu olduğunu vurgular.","Öğretmen doğruyu söylemeyi ödüllendirir.","İşçi fırtınadan önce hazırlığını tamamlamıştır.","Dağcı karanlıkta ipe tutunur.","İki kişi gemi kazasından kurtulur.","Her kralın görev süresi bir yıldır.","Sudaki görüntü nesnenin yansımasıdır.","Marangoz emekli olmayı planlar.","Arkadaş kırgınlığını kuma yazar.","Ders programında ibadet için zaman ayrılmamıştır.","Anlatı İsfahan’da başlar.","Çiftçi yavru köpekleri satmak ister.","Yönetici e-posta adresini ister.","Anlatıcı tıp eğitimi almıştır.","Metin İbn Mesud’u tanıtarak başlar.","Bu sözü sık sık anlatıcının annesi kullanır.","Adam yeni kamyonuna bakmak için çıkar.","Baba sürekli tartışan oğullarına birlik olmayı gösterir.","Kazlar V düzeninde uçar.","Kurtarılan her denizyıldızı için sonuç değişir.","En küçük oğul elma hırsızını yakalamak ister.","Hayvanlar ağaçların arasından görünen ışığa yönelir."];
 const readingChecks=[["What did the king ask each household to bring?","A glass of milk","A bucket of water","A sack of rice"],["Why did the king complain after his trip?","His feet hurt","His horse was missing","He lost his crown"],["Why did the men stop under the tree?","The heat made walking difficult","They needed fruit","A storm broke out"],["What did Edison learn from the trials?","Which materials would not work","How to sell lamps","Which assistant to hire"],["Why did the villagers stop responding?","The boy had fooled them before","They had moved away","They had no tools"],["Why did the farmer set a net?","Cranes were damaging his crop","He wanted a pet","He wanted to protect a stork"],["What did the tortoise propose?","A race","A shared meal","A swimming lesson"],["What was the ant looking for?","Water","A nest","A hunter"],["How did the monkey get out to sea?","A sailor took it along","It followed a dolphin","It built a raft"],["Who invited the other animal first?","The fox","The stork","A neighbour"],["Why was the lamb vulnerable?","She had wandered away","She was trapped in a net","She could not see"],["What worried the fox before he tried to eat?","Hunters nearby","Poisonous fruit","A broken branch"],["How did the crow raise the water level?","By adding pebbles","By tipping the jug over","By breaking its neck"],["Why was the milkmaid going to market?","To sell milk","To buy a cow","To repair a jug"],["Who gives the pencil advice?","Its maker","A schoolchild","A shopkeeper"],["What did the boy enjoy doing at first?","Playing around the tree","Selling wood","Building houses"],["Who is the angel in the story?","The child's mother","A neighbour","A teacher"],["Why did the duck pretend to be hurt?","To give her young time to escape","To find food","To get a ride"],["What mattered more than winning the race?","Helping another runner","Breaking a record","Pleasing the judges"],["Where was the mother when the boy handed her the paper?","In the kitchen","At the bank","In the garden"],["What occasion was the young man preparing for?","Graduation","A wedding","A job interview"],["What did the son want to buy with his money?","Time with his father","A new toy","A train ticket"],["Why did the father take his son to the country?","To show him how poorer families lived","To sell their house","To visit a school"],["What was the boy given to manage his temper?","A bag of nails","A box of chalk","A diary"],["What made eating difficult for the grandfather?","His hands trembled","He had no chair","He disliked the food"],["Who regularly came to the teenager's games?","His father","His uncle","His sister"],["What made the observer think the butterfly needed help?","It stopped making progress","A bird approached","It fell into water"],["How did the wealthy passers-by deal with the rock?","They walked around it","They moved it together","They broke it apart"],["What kept the wolf away from the sheep?","The watchful shepherd and dogs","A deep river","A forest fire"],["What influenced the first impression of the couple?","Their worn clothes","Their expensive car","Their loud voices"],["What made the boy cry out on the mountain?","He fell and hurt himself","He saw a bear","His father left"],["How many frogs fell into trouble?","Two","Three","All of them"],["Why was the usual defense impossible?","It required grabbing the boy's missing arm","The rules banned it","The opponent forgot it"],["What was the man asked to do each day?","Push against a rock","Build a cabin","Dig a well"],["What was Roebling determined to build?","A bridge","A tower","A railway station"],["What benefited from the leaking pot?","Flowers along the path","Fish in a pond","Birds in a cage"],["Where did the conversation begin?","At a barbershop","In a library","On a train"],["Where did the narrator first see the boy?","In the jungle","Inside a shop","By a harbour"],["What had the grandmother warned him against?","Delaying prayer","Skipping breakfast","Travelling alone"],["Why did the man delay advising the boy?","He needed to change his own habit first","He could not find the boy","He wanted more money"],["What does the comparison with jewels emphasize?","The daughter's value","The price of clothes","The size of a necklace"],["What limited the doe's ability to spot danger?","She could see with only one eye","She could not hear","She was asleep"],["Why did the merchant enjoy keeping the bird?","She sang for him","She carried his letters","She guarded his house"],["Whom did the district present as its wisest man?","Nasreddin","The king","A merchant"],["What was the donkey carrying to market?","Wheat","Salt","Wool"],["What was the merchant's first load?","Salt","Sponges","Cotton"],["Why did the grasshopper approach the ants?","It was cold and hungry","It wanted to sing","It had lost a map"],["What drove the fox to search so persistently?","Hunger","Fear of dogs","Curiosity about music"],["Who ruled at the start of the story?","The roosters","The cats","The farmers"],["Where did the rose bloom?","In a forest","Beside a city gate","Inside a greenhouse"],["What did the man change in his account of the loss?","The number of coins","The colour of the bag","The name of the judge"],["What did the speaker demonstrate with the bill?","Damage did not change its value","Money always brings happiness","The audience could print money"],["Why did the emperor distribute seeds?","To choose a successor","To start a market","To feed his army"],["Why did Gandhi prize the small coin?","It was a great sacrifice for the giver","It was made of gold","It was an ancient coin"],["What instrument did Nasir play?","A flute","A drum","A violin"],["How is the couple's life described at first?","Happy","Lonely","Full of arguments"],["What assurance did the woman seek before leaving?","That she would be paid every year","That she could stay in the palace","That her son would be king"],["What did the merchant neglect in the allegory?","His soul","His appearance","His possessions"],["What drove the dreamer up the tree?","A lion","A flood","A swarm of bees"],["What was the young man boasting about?","The beauty of his heart","His physical strength","The size of his house"],["What puzzled the king despite his wealth?","His lack of contentment","His inability to read","His empty treasury"],["Why did the man regret his first reaction?","He overlooked his neighbours' losses","He lost a bet","He forgot to close his shop"],["What fact about his neighbour had escaped his notice?","The neighbour was hungry","The neighbour had moved","The neighbour had found work"],["Why was the father upset about the wrapping paper?","He thought it had been wasted","He disliked gold","It belonged to his boss"],["What made the cows easier to attack?","They became divided","They learned to run","They stayed together"],["Where does the incident take place?","On a flight","On a train","At a hotel"],["What danger does the game represent in the story?","Temptation to gamble","A physical injury","A missed flight"],["What did the traveller want more than the stone?","The generosity to give it away","A bag of gold","A larger stone"],["What contrast does the saint point out?","One night of pain versus years of health","Wealth versus education","Youth versus old age"],["What belief does Sikaki's later success challenge?","That learning has an age limit","That art requires patience","That books are expensive"],["Who appeared in the woman's front yard?","Three elderly men","Three children","A group of soldiers"],["What makes the island unusual?","Feelings live there","It has no water","It moves each night"],["What does Ashe compare with his present pain?","His earlier success","A friend's illness","The cost of training"],["Where did the professor give the demonstration?","A philosophy class","A coffee shop","A sports club"],["What was unusual about opening a bar in this town?","Alcohol had not been sold there","The town had no roads","The town had too many bars"],["Why did the sons describe the tree differently?","They visited in different seasons","They saw different species","They studied different drawings"],["What discouraged the gardener when he examined the rose?","Its thorns","A broken fence","A lack of sunlight"],["What makes holding the same glass harder?","The length of time it is held","Its colour","The number of students"],["What made the old man's wait uncomfortable?","The bitter cold","The midday heat","The heavy traffic"],["What was the narrator doing outside the mall?","Wiping a car","Selling fruit","Waiting for a bus"],["What responsibility does the gardener insist on?","Taking ownership of one's actions","Buying more land","Planting only one crop"],["What did the teacher reward?","Honesty","Perfect spelling","Speed"],["Why could the worker rest during a storm?","He had prepared in advance","He could not hear the wind","The farm was deserted"],["What did the climber cling to in the dark?","A rope","A ladder","A tree trunk"],["What brought the two survivors together?","A shipwreck","A festival","A business deal"],["How long could each king rule?","One year","Ten years","Until retirement"],["Why did searching the water prove misleading?","The image was a reflection","The river was frozen","The princess had sold the gift"],["What was the carpenter planning to do?","Retire","Open a school","Hire a new crew"],["Where did the friend record the hurtful incident?","In sand","On stone","In a letter"],["What was missing from the school schedule?","Time for prayer","A lunch break","A science lesson"],["Where does the story begin?","Isfahan","London","Seattle"],["Why did the farmer put up a sign?","To sell puppies","To find a lost horse","To advertise a job"],["What did the manager ask for after the practical test?","An email address","A university diploma","A driving licence"],["Which profession had the narrator trained for?","Medicine","Engineering","Law"],["Who is introduced as a close companion of the Prophet?","Ibn Masud","Sikaki","Nasreddin"],["Who often used the phrase in the title?","The narrator's mother","A teacher","A stranger"],["What had the man come outside to admire?","His new truck","His garden","A bicycle"],["Why did the father choose a practical demonstration?","His sons kept quarrelling","He needed firewood","He wanted to teach counting"],["What pattern do the migrating geese form?","A V","A circle","A single vertical line"],["Why did the man keep throwing starfish back?","Each individual rescue mattered","He wanted a reward","He was collecting shells"],["Why did the youngest son stay awake?","He wanted to catch the thief","He feared a storm","He was waiting for a letter"],["Why did the animals leave the road?","They saw a light","They heard a train","They found a boat"]];
 const extraReadings=[
 ['THE GOLDEN BIRD',['Every morning the gardener counted the apples on the king’s favourite tree. They were made of gold, and each morning there was one less. His two older sons tried to guard the tree, but both fell asleep before midnight.','The youngest son wanted to catch the thief. He sat under the branches and listened to the leaves. As the clock struck twelve, a golden bird landed above him. He saw its beak close around an apple.','He fired an arrow. The visitor escaped, leaving a single feather behind. At breakfast the gardener carried it to the palace. The king took one look and decided that a feather would never be enough. Now he wanted the whole bird.']],
 ['THE TRAVELLING MUSICIANS',['An old donkey left the farm to make a living as a musician. Along the way he met a tired dog, a cat and a rooster. Each had lost a place to sleep. Together they imagined the wonderful band they could become.','At night the rooster climbed a tree and spotted a light between the branches. The four friends left the road and followed the light to a cottage. Through the window they saw robbers eating a magnificent supper.','The animals stood on one another’s backs and began their concert. The robbers heard such a terrible noise that they ran away. For the first time in days the friends had a warm meal and a roof over their heads. Their music had finally earned them a home.']]
 ];
 const originalOrder=[12,11,6,68,9,61,13,56,41,22,46,39,23,8,10,5,7,51,15,4,2,71,47,100,70,44,16,36,17,3,67,0,49,83,72,58,19,81,21,101,87,43,40,50,48,53,30,91,77,59,18,99,73,76,79,88,96,75,42,57,62,1,33,14,63,84,92,45,28,97,64,78,80,95,20,82,37,32,65,52,94,38,35,90,24,74,25,27,26,85,98,66,54,29,86,55,93,31,60,34,89,69];
 const bookOrder=Array.from({length:6},(_,l)=>originalOrder.slice(17*l,17*l+17).concat(Array.from({length:40},(_,i)=>102+40*l+i))).flat();
 const bookLevel=i=>Math.floor(bookOrder.indexOf(i)/57);
 function readingNext(){const m=mark();return bookOrder.find(i=>m.readProgress?.[i])??bookOrder.find(i=>!m.readScores?.[i])??bookOrder[0]}
 async function fables(query='',unread=false,direct=null){
  const en=englishMode,tr=(a,b)=>en?b:a,m=mark(),scores=m.readScores??={},resume=m.readProgress??={};
  m.notes??={};
  const label=tr('Okuma atölyesi','Reading workshop');
  screen(label,shelf,()=>'<p id="fetchBooks">…</p>');
  const pending=ea('fetchBooks');
  try{await books()}catch{if(pending.isConnected)pending.textContent=tr('Metinler yüklenemedi. Tekrar dene.','Could not load readings. Try again.');return}
  if(!pending.isConnected)return;
  const size=pageSize(),all=anthology.concat(extraReadings,CoursePlus.stories.map(r=>[r.title,[r.text]]));
  const rows=levels.map((_,l)=>[...texts('core',l).filter(r=>!r.original),...bookOrder.slice(l*57,l*57+57)]);
  const done=i=>typeof i==='object'?finished(i):!!scores[i];
  const name=i=>typeof i==='object'?i.title:i>=102?all[i][0]:all[i][0].toLowerCase().replace(/(^|\s)[a-z]/g,x=>x.toUpperCase());
  let l=Number.isInteger(direct)?bookLevel(direct):0,p=direct==null?0:Math.floor(rows[l].indexOf(direct)/size);
  function open(i){if(typeof i==='object')reading('core',i.l,i.i,catalog);else read(i)}
  function catalog(){
   const row=rows[l],subset=row.filter(i=>(!unread||!done(i))&&(!query||name(i).toLowerCase().includes(query.toLowerCase())));
   const pages=Math.max(1,Math.ceil(subset.length/size));p=Math.max(0,Math.min(p,pages-1));
   screen(label,launchHome,()=>`
   <div class="rc rcShelf">
   <div style="display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:4px">${levels.map((v,k)=>btn(v,()=>{l=k;p=0;query='';catalog()},l===k?'primary':'outline','aria-pressed="'+(l===k)+'" style="min-width:0;padding:6px!important"')).join('')}</div>
   <div class="rcTop"><b>${levels[l]} · ${row.filter(done).length} / ${row.length} ${tr('ders','lessons')}</b>${btn(unread?tr('Tümü','All'):tr('Kalanlar','Remaining'),()=>{unread=!unread;p=0;catalog()})}</div>
   ${subset.slice(p*size,p*size+size).map(i=>btn(bookCover(name(i),l,row.indexOf(i))+'<strong>'+esc(name(i))+'<small>'+(en?'Lesson ':'Ders ')+String(row.indexOf(i)+1).padStart(2,'0')+' · '+(typeof i==='object'?3:6)+tr(' soru',' questions')+(done(i)?' · ✓':resume[i]?.q?' · '+tr('Devam et','Resume'):'')+'</small></strong><span>→</span>',()=>open(i),'outline rcTile')).join('')||tr('Sonuç yok','No results')}
   <div class="rcTop">${btn('‹',()=>{p--;catalog()},'outline',p?'aria-label="Previous"':'disabled')}<b>${p+1} / ${pages}</b>${btn('›',()=>{p++;catalog()},'outline',p+1<pages?'aria-label="Next"':'disabled')}</div>
   <details ${query?'open':''}><summary>${tr('Metin ara ve diğer çalışmalar','Search and more activities')}</summary><div class="rcTop"><input id="rcSearch" type="search" placeholder="${tr('Bu seviyede ara','Search this level')}">${btn(tr('Çalışmalar','Activities'),()=>pick('core'))}${btn(tr('Gramer','Grammar'),grammarHome)}</div></details></div>`,tr('Okuma çalışmaları','Reading practice'));
   const search=ea('rcSearch');search.value=query;search.oninput=()=>{query=search.value;p=0;catalog();ea('rcSearch').closest('details').open=true;ea('rcSearch').focus()};
  }
  function read(i){
   const [title,paragraphs]=all[i],raw=paragraphs.join(' '),words=raw.split(/\s+/).filter(Boolean);
   const chunks=[];for(let at=0;at<words.length;){
    let end=Math.min(at+48,words.length);
    if(end<words.length)for(let j=end;j>at+28;j--)if(/[.!?][”"’]?$/.test(words[j-1])){end=j;break}
    chunks.push(words.slice(at,end).join(' '));at=end
   }
   const data=resume[i]??={part:0,q:0,answers:[],version:2};m.last=i;save();
   const tokens=[...raw.matchAll(/\b[A-Za-z]{4,}\b/g)].filter(x=>! /^(?:that|what|with|from|then|were|this|have|will|they|their|there|would|when|could|which|said|some|into|also|them|been|your|about|only)$/i.test(x[0]));
   const unique=[...new Map(tokens.map(x=>[x[0].toLowerCase(),x])).values()].sort((a,b)=>a.index-b.index);
   const extract=(x,blank=false)=>{if(data.version){const before=raw.slice(0,x.index).split(/(?<=[.!?])\s+/).pop(),after=raw.slice(x.index+x[0].length).split(/(?<=[.!?])\s+/)[0];if((before+after).trim().length>20)return (before.split(/\s+/).slice(-12).join(' ')+(blank?'_____':x[0])+after.split(/\s+/).slice(0,12).join(' ')).trim()}return [raw.slice(0,x.index).trimEnd().split(/\s+/).slice(-6).join(' '),blank?'_____':x[0],raw.slice(x.index+x[0].length).trimStart().split(/\s+/).slice(0,6).join(' ')].join(' ').replace(/ ([,.!?])/g,'$1').trim()}
   const qs=[.13,.39,.63,.85,.51].map((v,k)=>{
    const x=unique[Math.floor(unique.length*(data.version?[.08,.27,.51,.72,.91][k]:v))],answer=x[0],pool=unique.filter(y=>y!==x).map(y=>y[0]);
    const part=chunks.findIndex((_,j)=>chunks.slice(0,j+1).join(' ').length>=raw.slice(0,x.index).trim().replace(/\s+/g,' ').length+1);
    return {part:Math.max(0,part),ask:k===4?'Listen and type the missing word.':k<2?'Which word completes the original passage?':'Type the missing word from the text.',line:extract(x,true),answer,options:k<2?mix([answer,...mix(pool).slice(0,2)]):null,proof:extract(x),audio:k===4}
   });
   const detail=offset=>CoursePlus.stories[40*bookLevel(i)+(i-102+offset)%40].text.split(/(?<=[.!?])\s+/)[1];
   const [ask,answer,...others]=readingChecks[i]||['Which sentence appears in “'+title+'”?',detail(0),detail(1),detail(2)];
   qs.push({ask,answer,options:mix([answer,...others]),proof:readingClues[i]||answer});
   if(!data.version){qs.splice(2,0,qs.pop())}const speech=(data.version?[0,2,4]:[0,3,5]).map(k=>qs[k].proof.replace(/[^a-zA-Z’' -]/g,' ').replace(/\s+/g,' ').trim());
   const back=()=>{l=bookLevel(i);if(!query&&!unread)p=Math.floor(rows[l].indexOf(i)/size);save();catalog()};
   const show=make=>screen(name(i),back,()=>'<div class="rc">'+make()+'</div>',levels[bookLevel(i)]+' · '+label,true,bookCover(name(i),bookLevel(i),bookOrder.indexOf(i)%57+3));
   function passage(review=false){
    const line=chunks[data.part];
    show(()=>`<div class="rcTop"><b>${data.part+1} / ${chunks.length}</b>${btn('▷ '+tr('Dinle','Listen'),()=>sound(line))}${btn(tr('Notum','Notes'),note)}</div>
    <article class="rcText" lang="en">${annotated(line)}</article>
    <div class="rcTop">${btn('‹',()=>{data.part--;save();passage(review)},'outline',data.part?'aria-label="Previous"':'disabled')}
    ${data.part<chunks.length-1?btn(tr('Sonraki','Next')+' ›',()=>{data.part++;save();passage(review)},'primary'):''}
    ${review||data.part===chunks.length-1?btn(tr('Sorular','Questions')+' →',quiz,'primary'):''}</div>
    <small>${i>=102?'TikLiona':i<100?'100 Moral Stories · Akramulla Syed':'<a href="https://www.gutenberg.org/ebooks/2591" target="_blank" rel="noopener">Grimm · Project Gutenberg ↗</a> · '+tr('Uyarlama','Adaptation')}</small>`);
   }
   function note(){show(()=>'<textarea id="rcNote" rows="4" maxlength="600" aria-label="Notes"></textarea>'+btn(tr('Metne dön','Back to reading'),()=>passage(data.q>0)));ea('rcNote').value=m.notes[i]||'';ea('rcNote').oninput=e=>{m.notes[i]=e.target.value;save()}}
   function quiz(){
    const q=qs[data.q];
    if(!q){show(()=>'<h2>'+tr('Sesli tekrar','Speaking practice')+'</h2><p>'+tr('Metinden üç parçayı sesli tekrar et.','Repeat three excerpts from the text.')+'</p>'+btn(tr('Başla','Start'),()=>oralFinal(speech,finish),'primary')+(i>=102?btn(tr('Bitir','Finish'),()=>finish(false)):''));return}
    const answered=data.answers.length>data.q,ok=data.answers[data.q];
    function check(v){if(answered||!v.trim())return;const good=v.trim().toLowerCase()===q.answer.toLowerCase();voyageLog('Okuma',title,good,['fable',i],null,data.q);data.answers.push(good);data.choice=v;save();quiz();travelCheer(good)}
    show(()=>`<div class="rcTop"><b>${data.q+1} / 6</b>${btn(tr('Metne bak','Review text'),()=>{data.part=qs[data.q].part??0;passage(true)})}${q.audio?btn('▷ Listen',()=>sound(q.proof),'primary'):''}</div>
    <section lang="en"><h2>${esc(q.ask)}</h2>${q.line?'<p>'+esc(q.line)+'</p>':''}
    ${q.options?q.options.map(a=>btn(esc(a),()=>check(a),'outline '+(answered?(a===q.answer?'rcYes':a===data.choice?'rcNo':''):''),answered?'disabled':'')).join(''):answered?'<b class="'+(ok?'rcYes':'rcNo')+'">'+esc(data.choice)+'</b>':'<form id="rcForm"><input required maxlength="60" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="One word" aria-label="Answer"><button class="primary">Check</button></form>'}</section>
    ${answered?'<div role="status"><strong>'+(ok?'✓ '+tr('Doğru','Correct'):'✗ '+tr('Doğru cevap','Correct answer')+' · '+esc(q.answer))+'</strong><p>'+esc(q.line?tr('Metindeki ifade','Original wording')+' · '+q.proof:en?'The passage supports this answer: '+answer+'.':q.proof)+'</p></div>'+btn(data.q===5?tr('Telaffuz →','Speaking →'):tr('Devam →','Next →'),()=>{data.q++;save();quiz()},'primary'):''}`);
    if(ea('rcForm'))ea('rcForm').onsubmit=e=>{e.preventDefault();check(e.target.querySelector('input').value)};
   }
   function finish(deferred){
    const n=data.answers.filter(Boolean).length,old=scores[i]?.best??0,points=Math.max(0,n-old)*10;
    state.xpPoints=xp()+points;scores[i]={best:Math.max(n,old),last:n};delete resume[i];
    if(i<100&&!m.read.includes(i))m.read.push(i);
    if(!state.dates.includes(date()))state.dates.push(date());save();
    show(()=>'<h2>'+tr('Okuma tamamlandı','Reading complete')+'</h2><p>'+n+' / 6 · +'+points+' XP</p>'+(deferred?'<p>'+tr('Sesli tekrar ertelendi.','Speaking practice postponed.')+'</p>':'')+btn(tr('Tekrar çöz','Retry'),()=>read(i))+(bookOrder.indexOf(i)<bookOrder.length-1?btn(tr('Sonraki metin','Next reading'),()=>read(bookOrder[bookOrder.indexOf(i)+1]),'primary'):'')+btn(tr('Liste','List'),catalog));travelFinish(true,n===6?6:0)
   }
   if(i>=102&&!data.q&&!data.answers.length)passage();else quiz()
  }
  if(Number.isInteger(direct))read(direct);else catalog()
 }
 const postponed=new Set();
 function defer(items,area){
   const queue=mark().pending;
   const id=JSON.stringify([area,items]);
   postponed.add(id);
   if(!queue.some(q=>q.id===id))queue.push({id,items,area});
   save();
 }
 function reminder(){
   const item=mark().pending.find(x=>!postponed.has(x.id));
   if(!item)return;
   const el=document.createElement('aside');
   el.className='box studyActions';
   el.innerHTML='<strong>Ertelediğin telaffuz çalışması var.</strong><button class="primary">Şimdi çalış</button><button>Sonra</button>';
   el.children[1].onclick=()=>oralFinal(item.items,skip=>{
     if(skip&&postponed.has(item.id)){launchHome();return}
     mark().pending=mark().pending.filter(x=>x!==item);
     launchHome();save();
   },item.area);
   el.children[2].onclick=()=>{postponed.add(item.id);el.remove()};
   app.querySelector('.launch').prepend(el);
 }
 function revisit(group,i,mode){
   const t=group==='story'?story(i):syllabus[group]?.[i];
   if(t)study(t,group==='words'?1:mode,launchHome);else launchHome()
 }
 return {tile,readingLabel:()=>levels[bookLevel(readingNext())]+" · "+(bookOrder.indexOf(readingNext())%57+4),reading,texts,revisit,fables,readingNext,pick,tools,intro,shortcuts,shelf,list,plan,defer,reminder,schedule};
})();
