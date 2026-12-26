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
 function screen(title,back,make,kicker='İngilizce Kitaplığı',top=true){
   stop();page=medContext=0;header();links=[];
   app.innerHTML=`<section id="academy"><div class="studyHead">${btn('‹ Geri',back)}<span>${esc(kicker)}</span>${btn('Ana sayfa',launchHome)}</div><h1>${esc(title)}</h1>${make()}</section>`;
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
   return btn('▷ Dinle',b=>{
     function fallback(){readEnglish(text,{fail:()=>{if(b.isConnected)b.textContent='Ses kullanılamıyor'}})}
     if(lesson?.group!=='ear')return fallback();
     stop();
     if(!appVolume())return;
     const serial=playToken;
     setMediaLevel(voiceSample,appVolume());
     voiceSample.src=audioPath(lesson.i+'-guided');
     voiceSample.playbackRate=Number(state.englishRate)||1;
     voiceSample.play().catch(()=>{if(serial===playToken)fallback()});
   });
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
   ${cards([['Adım adım','Rehberli ders'],['Anlam ve tekrar','Sadece kelime'],['Kural ve örnek','Sadece gramer'],['Parçaları sırala','Cümle kur'],['Sesli tekrar','Telaffuz'],['Mevcut etkinlikler',group==='school'?'Sınıf seç':group==='ear'?'Dinleme dersleri':group==='core'?'Hikâye kitaplığı':'Karma çalışma']],i=>i===5?go(areas[group]):list(group,i))}</div>`,labels[group]);
 }
 function shortcuts(){
   return `<div class="studyBar"><button class="primary" onclick="Academy.plan()">30 günlük plan</button><button onclick="Academy.shelf()">Kitaplarım</button><button onclick="Academy.list('social')">Günlük ve sosyal</button></div>`;
 }
 function shelf(){
   const books=[['Temel gramer','A1–A2'],['Orta düzey gramer','B1–B2'],['Karma gramer','A1–C2'],['Kelime çalışması','A1–C2'],['İş İngilizcesi','Ofis ve e-posta'],['100 Moral Stories',mark().read.length+' / 100 okundu'],['Açık kaynaklı okumalar','Seviyeye göre'],['Günlük ve sosyal','30 ders']];
   screen('Kitaplarım',()=>pick('core'),()=>`<p>Bir konu seçerek derse başla veya bir metin açıp kaldığın yerden oku.</p>`+cards(books.map(([a,b])=>[b,a]),i=>[
    ()=>list('core',0,0,[0,1]),()=>list('core',0,2,[2,3]),()=>list('core',2),()=>list('words',1),()=>list('business'),()=>fables(),()=>sources(),()=>list('social')
   ][i]()));
 }
 function story(i){
   const r=rows[i],word=r[4][0];
   const lines=r[2].split(/(?<=[.!?])\s+/);
   const line=lines.find(s=>s.toLowerCase().includes(word.toLowerCase()))||lines[0];
   const words=line.split(' '),size=Math.max(1,Math.ceil(words.length/7)),chunks=[];
   for(let n=0;n<words.length;n+=size)chunks.push(words.slice(n,n+size).join(' '));
   return {level:levels[Math.floor(i/10)],group:'story',i,id:'story'+i,title:r[0],rule:why[i*2],words:storyPairs[i],chunks,tr:'Metindeki ifadeyi aynı sırayla kur. Anahtar sözcük — '+word,passage:r[2],translation:r[3]};
 }
 function list(group,mode=0,l=levelIndex(),range=null,filter=0){
   const basic=group==='words',school=group==='school',social=group==='social';
   const levelled=!school&&!['exam','kids'].includes(group);
   const topics=school?['9. sınıf','10. sınıf','11. sınıf','12. sınıf']:social?['Tümü','Günlük','WhatsApp','Gmail','Instagram','X','Facebook']:null;
   let lessons=basic?[...syllabus.core,...Array.from({length:60},(_,i)=>story(i))]:syllabus[group].slice();
   if(group==='business')lessons.push(...syllabus.social.filter(t=>t.title.startsWith('Gmail')));
   if(levelled)lessons=lessons.filter(t=>t.level===levels[l]);
   if(school)lessons=lessons.filter(t=>Math.floor(t.i/8)===filter);
   if(social&&filter)lessons=syllabus.social.filter(t=>t.title.startsWith(topics[filter]));
   const reload=()=>list(group,mode,l,range,filter);
   const indices=range||[0,1,2,3,4,5];
   const back=()=>range||basic||['social','business'].includes(group)?shelf():group==='exam'?liseHome():pick(group);
   screen(labels[group]||'Kelime çalışması',back,()=>`
    ${basic?'<p>Kelime kartları ve anlam soruları</p>':choices(modes,mode,i=>list(group,i,l,range,filter))}
    ${topics?choices(topics,filter,i=>list(group,mode,l,range,i)):''}
    ${levelled&&!(social&&filter)?choices(indices.map(i=>levels[i]),indices.indexOf(l),i=>list(group,mode,indices[i],range,filter)):''}
    ${school?btn('12. sınıf · 10 temada sınav tekrarı',()=>list('exam',mode)):''}
    ${group==='exam'?'<p>OGM temalarına göre ek tekrar. Düzenli lise programındaki altı temadan ayrı çalışılır.</p>':''}
    ${cards(lessons.map(t=>[t.level+' · '+(mark().completed[t.id+'-'+mode]?'✓ Tamamlandı':modes[mode]),t.title]),i=>study(lessons[i],mode,reload,lessons[i+1]?()=>studyNext(i+1):null))}
    ${group==='core'?shortcuts():''}`,modes[mode]);
   function studyNext(i){study(lessons[i],mode,reload,i+1<lessons.length?()=>studyNext(i+1):null)}
 }
 function study(t,mode,back,next=null,day=null){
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
       ea('explain').textContent=locked?'Doğru! '+hint:'Bir daha dene. '+hint;
       ea('ahead').hidden=!locked;
     })).join('')}</div><p role="status" id="explain"></p><div id="ahead" hidden>${btn('Devam →',advance,'primary')}</div>`;
   }
   function task(){
     const part=seq[step];
     if(part==='terms')return `<h2>Kelimeleri tanı</h2>${glossary(t)}${btn('Kendini dene →',advance,'primary')}`;
     if(Number.isInteger(part)){
       const [en,tr]=t.words[order[part]];
       return ask(en,t.words.map(w=>w[1]),tr,en+' — '+tr);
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
         ea('statusBuild').textContent=ok?'Doğru!':'Örnekteki sırayı tekrar dene. '+t.rule;
         ea('finishBuild').hidden=!ok;
       }
     })).join('')}</div><p id="statusBuild" role="status"></p><div class="studyActions">${btn('Sıfırla',()=>{selected=[];draw(false)})}${btn('İpucu',()=>ea('statusBuild').textContent=sentence(t))}<div id="finishBuild" hidden>${btn('Bitir ✓',advance,'primary')}</div></div>`;
   }
   function draw(top=true){
     if(step===seq.length)return done();
     screen(t.title,back,()=>`<div class="box"><progress max="${seq.length}" value="${step+1}"></progress>${task()}</div>`,t.level+' · '+modes[mode]+' · '+(step+1)+' / '+seq.length,top);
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
 function plan(l=levelIndex()){
   const days=schedule(l),history=mark().days,id=i=>levels[l]+'-'+i;
   function open(i){
     const t=days[i],back=()=>plan(l);
     study(t,t.group==='review'?1:0,back,i<29?()=>open(i+1):null,id(i));
   }
   const count=days.filter((_,i)=>history[id(i)]).length;
   const next=days.findIndex((_,i)=>!history[id(i)]);
   const tags={core:'Dil bilgisi',story:'Okuma',social:'İletişim',ear:'Dinleme',medical:'Tıp',software:'Yazılım',business:'İş hayatı',review:'Tekrar'};
   screen('30 günlük plan',launchHome,()=>`
    ${choices(levels,l,i=>{mark().level=i;save();plan(i)})}
    <div class="box"><h2>${levels[l]} · ${count} / 30 gün</h2><progress max="30" value="${count}"></progress>
     <p>Günde bir ders çalış. Altıncı günlerde önceki kelimeleri hatırla. Daha çok pratik için her gün bir metin seç.</p>
     <div class="studyActions">${next<0?'<strong>Tüm günleri tamamladın!</strong>':btn(`Devam et · ${next+1}. gün`,()=>open(next),'primary')}${btn('Seviyeme göre oku',()=>sources(l))}${btn('100 metinden seç',()=>fables())}</div></div>
    ${cards(days.map((t,i)=>[`${history[id(i)]?'✓ ':''}${i+1}. gün · ${tags[t.group]}`,t.title]),open)}`,levels[l]+' · Öğrenme planı');
 }
 const library=[
 [['I like to read!','0087'],['Feelings','0030']],
 [['Children of wax','0337'],['Donkey Child','0201']],
 [['Anansi and Wisdom','0006'],['The Honeyguide’s revenge','0072']],
 [['Simbegwire','0052'],['Magozwe','0262'],['Aesop’s Fables',21]],
 [['Alice’s Adventures in Wonderland',11],['The Adventures of Sherlock Holmes',1661]],
 [['Pride and Prejudice',1342],['Glance at Genre · Rhetorical Strategies',0]]];
 function sources(l=levelIndex()){
   screen('Açık kaynaklı okumalar',shelf,()=>choices(levels,l,sources)+`<p>Seviye eşleştirmeleri TikLiona önerisidir. Metin kendi kaynağında açılır.</p>`+
    library[l].map(([title,n])=>{
      const [name,url]=typeof n==='string'?['Storybooks Canada','https://www.storybookscanada.ca/stories/en/'+n+'/']:n?['Project Gutenberg','https://www.gutenberg.org/ebooks/'+n]:['OpenStax','https://openstax.org/books/writing-guide/pages/9-3-glance-at-genre-rhetorical-strategies'];
      return `<a class="box studyCard" href="${url}" target="_blank" rel="noopener noreferrer"><small>${name}</small><strong>${title} ↗</strong></a>`;
    }).join('')+`<div class="box">${['Bildiğin nesneleri bul ve adlarını söyle.','Karakterleri ve eylemlerini listele.','İki olayı because ile bağla.','Bir karakterin kararını gerekçelendir.','Anlatıcının tutumunu gösteren üç sözcük seç.','İroni veya ikna araçlarını iki örnekle değerlendir.'][l]}</div>`);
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
 async function fables(query='',unread=false,direct=null){
   screen('100 Moral Stories',shelf,()=>'<p id="fetchBooks" role="status">Metinler açılıyor…</p>');
   const pending=ea('fetchBooks');
   try{await books()}catch{if(pending.isConnected)pending.textContent='Kitap açılamadı. Bağlantını kontrol edip tekrar dene.';return}
   if(!pending.isConnected)return;
   const saved=mark();
   screen('100 Moral Stories',shelf,()=>`<p>Derleyen Akramulla Syed · ${saved.read.length} / 100 okundu</p>
   <p>Özgün İngilizce metinler farklı dönemlere ait ifadeler, dinî öğütler ve hassas konular içerebilir.</p>
   ${Number.isInteger(saved.last)?btn('Son açılan · '+esc(anthology[saved.last][0]),()=>read(saved.last),'primary'):''}
   <div class="studyActions"><input type="search" id="bookSearch" aria-label="Metinlerde ara" placeholder="Başlık, kelime veya numara"><label><input type="checkbox" id="onlyUnread" ${unread?'checked':''}> Okumadıklarım</label></div><div id="bookList" class="studyCards"></div>`);
   const fixed=links.length;
   function filter(){
     links.length=fixed;
     const term=ea('bookSearch').value.trim().toLowerCase();
     const only=ea('onlyUnread').checked;
     ea('bookList').innerHTML=anthology.map(([title,paragraphs],i)=>{
       const readBefore=saved.read.includes(i);
       if(only&&readBefore||term&&String(i+1)!==term&&!(title+' '+paragraphs.join(' ')).toLowerCase().includes(term))return '';
       return btn(`<small>${readBefore?'✓ ':''}${i+1} · ${paragraphs.join(' ').split(/\s+/).length} kelime</small><strong lang="en">${esc(title)}</strong>`,()=>read(i),'box studyCard');
     }).join('')||'<p>Bu filtreye uygun metin yok.</p>';
   }
   ea('bookSearch').value=query;
   ea('bookSearch').oninput=ea('onlyUnread').onchange=filter;
   filter();
   if(direct!=null)read(direct);
   function read(i){
     if(ea('bookSearch')){query=ea('bookSearch').value;unread=ea('onlyUnread').checked}
     const back=()=>fables(query,unread);
     const [title,paragraphs]=anthology[i];
     const words=termsFor(paragraphs.join(' '));
     const practice=()=>study({title,words,id:'fable'+i,level:'Metin '+(i+1)},1,()=>read(i));
     saved.last=i;save();
     screen(title,back,()=>`<p>Altı çizili kelimelere dokunarak anlamlarına bakabilir, defterine ekleyebilirsin.</p>${words.length>1?btn('Önce '+words.length+' kelime öğren',practice):''}<article class="box studyText" lang="en">${paragraphs.map(p=>`<p>${annotated(p)}</p>`).join('')}</article>
     <div class="box"><h2>Okuduktan sonra</h2><p>Üç yeni kelime seç. Metnin ana fikrini kendi İngilizce cümlenle anlat.</p><label>Okuma notum<textarea id="readingNote" rows="3" maxlength="600" placeholder="The main idea is …"></textarea></label>${words.length>1?btn('Kelimeleri tekrarla',practice):''}
     <div class="studyActions">${i?btn('‹ Önceki',()=>read(i-1)):''}
     ${btn(saved.read.includes(i)?'✓ Okundu':'Okudum ✓',b=>{if(!saved.read.includes(i))saved.read.push(i);save();b.textContent='✓ Okundu'},'primary')}
     ${i<99?btn('Sonraki ›',()=>read(i+1)):btn('Kitaba dön',back)}</div></div>`,`${i+1} / 100 · Akramulla Syed`);
     saved.notes??={};
     ea('readingNote').value=saved.notes[i]||'';
     ea('readingNote').onchange=e=>{saved.notes[i]=e.target.value;save()};
   }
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
 return {pick,tools,intro,shortcuts,shelf,list,plan,defer,reminder,schedule};
})();
