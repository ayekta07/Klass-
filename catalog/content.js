const CoursePlus=(()=>{
 const codes=['A1','A2','B1','B2','C1','C2'];
 const oldIcons={
  core:[48,24,28,58,21,53,16,59,12,23,23,28,53,39,63,28,63,27,61,48,51,52,63,51,25,54,30,63,23,39],
  kids:[29,1,25,2,12,57],medical:[35,32,38,34,52,30],business:[54,28,49,52,55,54],
  ear:[56,60,19,28,24,53,52,20,48,30,48,24],exam:[5,48,54,63,33,54,51,12,40,48],
  software:[40,41,43,25,52,42,40,50,46,47,41,49,41,45,52,42,24,43],
  school:[48,28,33,16,18,23,15,63,17,53,48,63,18,14,15,31,49,51,33,16,23,24,12,31,27,33,47,18,24,63]
 };
 const social={Gmail:49,WhatsApp:44,Instagram:50,Facebook:52,X:51};
 const library=[0,1,22,13,19,58,16,62,56,28,12,2,11,5,34,23,18,60,26,5,12,61,23,13,19,24,48,13,53,39,23,30,10,62,5,40,13,29,52,44,10,55,23,54,49,52,50,28,25,54,12,48,22,24,33,63,51,12,49,25];
 const clinics=[17,11,9,21,27,58,11,53,13,34,49,30,36,58,8,36,53,40,39,34,13,16,36,58,34,13,32,35,12,12,35,28,61,34,28,49];
 const field=i=>i<60?library[i]:i<72?34:[40,43,41,52,40,41,46,43,52,42,55,42][i-72];
 const books=[11,14,8,61,5,5,6,5,11,0,8,0,5,56,25,57,13,33,17,34,27,16,55,16,58,39,9,10,8,24,10,4,27,10,27,15,13,33,24,48,33,39,5,52,61,59,15,0,1,9,55,33,15,54,61,33,55,16,3,33,27,33,16,33,15,54,45,60,36,17,33,28,12,56,56,8,9,56,28,54,8,48,12,10,22,62,11,16,11,17,54,2,40,16,33,39,28,16,5,11,5,1];
 const excerpts={
  medical:[34,34,35,34,32,37,38,32,34,30,37,30],software:[40,40,40,43,41,40,43,41,52,42,42,43],
  business:[59,55,52,55,52,55,53,51,54,53,52,54],social:[48,16,44,49,53,48,44,54,39,48,48,48],
  school:[17,27,12,5,15,20,12,54,40,61,14,23],words:[24,25,24,48,28,23,25,61,25,48,24,25],
  core:[5,1,2,59,8,19,15,62,0,24,24,8,5,24,51,16,24,25],ear:[24,5,12,7,5,5,61,51,44,5,24,48,16,51,63,16,48,51],
  exam:[29,27,17,24,29,14,12,52,40,33,51,61],trip:[12,23,62,18,29,18,63,43,31,31,13,14],kids:[6,5,24,59,11,15]
 };
 function rows(raw,callback){
  let group='',n=0;
  for(const row of raw.trim().split('\n')){
   if(row.startsWith('@')){group=row.slice(1);n=0;continue}
   const [head,...fields]=row.split('|'),cut=head.indexOf(' ');
   callback(group,n++,Number(head.slice(0,cut)),head.slice(cut+1),...fields);
  }
 }
 function rule([a,b,c]){
  const hint=/^used to /.test(b)?'Geçmişte düzenli yapılan bir eylemi used to ve fiilin yalın biçimiyle anlat.':
   /^(?:am|is|are) going to /.test(b)?'Planı belirtmek için be going to yapısının ardından fiilin yalın biçimini kullan.':
   /^(?:am|is|are|was|were) \w+ing\b/.test(b)?'Devam eden eylemi be ve -ing biçimiyle kur. Zamanı be fiili gösterir.':
   /^(can|could|would|may|might|must|should|will)\b/.test(b)?'Kip belirtecinden hemen sonra fiilin yalın biçimi gelir.':
   /^(has|have|had)\s/.test(b)&&!/^has (a|two)\b/.test(b)?'Perfect yapısında yardımcı fiilden sonra asıl fiilin üçüncü biçimini ara.':
   /^(?:is|are|was|were) \w+ed\b/.test(b)?'Edilgen yapıda özne eylemden etkilenir. Yardımcı fiilin zamanına dikkat et.':
   /^(?:when|while|after|before|until|once|as) /.test(c)?'Sondaki yan cümle eylemin zamanını belirtiyor.':
   /\b(?:to|of|for|on|about|with|by)$/.test(b)?'Ortadaki ifadenin sonundaki edatı kendinden sonra gelen grupla birlikte oku.':
   !/^need\b/.test(b)&&/\w+ed\b/.test(b.split(' ')[0])?'Düzenli fiilin geçmiş zamanını -ed ekinden tanıyabilirsin.':
   /^(?:is|are|am|was|were)$/.test(b)?'Be fiilinin biçimini özneye ve cümlenin zamanına göre seç.':
   /^(?:took|left|readied|saw|met|sent|gave|came|went|got|found|sat|bought|kept|lost|made|began|sold|said|won|wrote|fell|broke|grew|spent|ran|brought|built|chose|had)\b/.test(b)?'Düzensiz fiilin geçmiş zaman biçimine dikkat et. Bu biçim özneye göre değişmez.':
   /^[a-z]+s\b/.test(b)?'Geniş zamanda üçüncü tekil şahısla kullanılan fiilin sonundaki -s ekine dikkat et.':
   'Önce özneyi bul. Sonra öznenin ne yaptığına veya nasıl bir durumda olduğuna bak.';
  return hint+' “'+a+'” → “'+b+'”';
 }
 const first=Object.fromEntries(Object.entries(syllabus).map(([g,t])=>[g,t.length]));
 rows(guidedMaterial,(group,n,icon,title,en,turkish)=>{
  const i=first[group]+n,chunks=en.split('/'),parts=turkish.split('/');
  const level=group==='school'||group==='exam'?'B1':group==='kids'?'A1':group==='software'?codes[[2,10,18,26,34,36].findIndex(v=>n<v)]:codes[Math.floor(n*3/first[group])];
  const band=group==='school'?Math.floor(n/16):Math.floor(n/4);
  const words=chunks.map((c,k)=>[c.replace(/\.$/,''),parts[[0,2,1][k]].replace(/\.$/,'')]);
  syllabus[group].push({group,i,id:group+i,icon,title,level,band,words,rule:rule(chunks),chunks,tr:parts.join(' '),context:true});
 });
 syllabus.words=[];
 rows(wordsMaterial,(_,i,icon,title,...pairs)=>{
  const words=pairs.map(pair=>[pair.slice(0,pair.indexOf(' ')),pair.slice(pair.indexOf(' ')+1)]);
  syllabus.words.push({i,id:'words'+i,group:'words',level:codes[Math.floor(i/20)],icon,title,words});
 });
 const stories=[],briefs={};
 rows(storiesMaterial,(g,n,icon,title,text)=>stories.push({title,text,icon}));
 rows(briefsMaterial,(g,n,icon,line)=>{
  const l=Math.floor(n/(['core','ear'].includes(g)?6:4));
  const key=line.match(/\*(\w+)/)[1],text=line.replace('*','');
  (briefs[g+'-'+l]??=[]).push({original:true,icon,text,key,title:key[0].toUpperCase()+key.slice(1)});
 });
 function tile(icon){
  return `<span class="lessonArt" aria-hidden="true"><img loading="lazy" decoding="async" src="./catalog/covers.webp" alt="" width="896" height="896" style="left:-${icon%8*100}%;top:-${Math.floor(icon/8)*100}%"></span>`
 }
 function picture(t){
  if(t.icon!=null)return t.icon;
  if(t.g)return excerpts[t.g][t.l*(['core','ear'].includes(t.g)?3:2)+t.i];
  if(t.group==='social')return social[t.title.split(' ')[0]]??48;
  if(t.group==='story')return library[t.i];
  return oldIcons[t.group]?.[t.i]??27;
 }
 return {stories,briefs,tile,picture,field,clinics,book:i=>i>=102?stories[i-102].icon:books[i]};
})();
