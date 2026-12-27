async()=>{
  const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
  await Academy.fables();
  // Isolated test page. Skip animation, media and repeated storage writes during
  // the exhaustive pass. The separate reload check uses the real save function.
  save=()=>{};stop=()=>{};header=()=>{};travelFinish=travelCheer=voyageLog=()=>{};
  const summary={},seen=new Set();
  function unique(value){
   assert(!seen.has(value),'Duplicate '+value);
   seen.add(value);
  }
  for(const {text} of CoursePlus.stories)unique(text);
  for(const t of syllabus.words)for(const [word] of t.words)unique(word);
  for(const t of Object.values(syllabus).flat()){
   const pic=CoursePlus.picture(t);
   assert(Number.isInteger(pic)&&pic>=0&&pic<64,t.id+' cover');
   if(t.context)unique(t.chunks.join(' '));
  }
  function assert(v,x){if(!v)throw Error(x+' '+$('#app').textContent.slice(0,180))}
  function click(s){assert($(s),s);$(s).click()}
  function label(s,scope='#academy'){let b=$$(scope+' button').find(b=>b.textContent.trim()===s);assert(b,s);b.click()}
  for(const [g,a] of Object.entries(syllabus)){
   const more=a.filter(t=>t.context||g==='words');
   for(const t of more){
    const mode=g==='words'?1:0;
    Academy.revisit(g,t.i,mode);
    label('Kendini dene →');
    for(let k=0;k<3;k++){
     const prompt=$('#academy h2').textContent;
     const pair=t.words.find(w=>prompt.endsWith(' → '+w[0])||prompt===w[0]);
     assert(pair,t.id+' '+prompt);
     label(pair[1]);
     assert(!$('#ahead').hidden,t.id+' glossary');
     click('#ahead button')
    }
    if(mode===0){
     label('Kuralı uygula →');label(t.chunks[1]);assert(!$('#ahead').hidden,t.id+' grammar');click('#ahead button');
     t.chunks.forEach(c=>label(c));
     assert(!$('#finishBuild').hidden,t.id+' build');click('#finishBuild button');
    }
    assert(state.learning.completed[t.id+'-'+mode],t.id+' complete');
   }
   summary[g]=more.length
  }
  let n=0;
  for(const g of Object.keys(sourceShelf))for(let l=0;l<6;l++){
   for(let r of Academy.texts(g,l).filter(r=>r.original)){
    assert(r.title && !r.title.toLowerCase().split(/[^a-z]+/).includes(r.key.toLowerCase()),r.id+' title');
    unique(r.text);Academy.reading(g,l,r.i);label('Kendini dene →');
    assert($('#academy p').textContent.includes('_____'),r.id);
    assert($$('#readChoices button').length===3,r.id+' choices');
    label(r.key,'#readChoices');
    assert($('#readResult').textContent.includes('✓'),r.id+' key');
    label('Bitir');assert(state.learning.completed[r.id],r.id+' complete');n++
   }
  }
  summary.short=n;
  for(let i=102;i<342;i++){
   await Academy.fables('',false,i);
   const {text}=CoursePlus.stories[i-102];
   while(!$$('#academy button').some(b=>b.textContent.includes('Sorular')))label('Sonraki ›');
   label('Sorular →');
   const answers=new Set();
   for(let j=0;j<6;j++){
    const line=$('#academy section p')?.textContent;
    if(j===5){
     const opts=$$('#academy section button').filter(b=>text.includes(b.textContent));
     assert(opts.length===1,i+' detail');opts[0].click();
    }else{
     const candidates=text.match(/[A-Za-z]{4,}/g);
     let answer=candidates.find(w=>text.includes(line.replace('_____',w)));
     assert(answer,i+' gap '+line);
     answers.add(answer.toLowerCase());
     if(j<2)label(answer,'#academy section');
     else{$('#rcForm input').value=answer;$('#rcForm').requestSubmit()}
    }
    assert($('#academy [role=status] strong')?.textContent.includes('✓'),i+' correctness '+j);
    label(j===5?'Telaffuz →':'Devam →');
   }
   assert(answers.size===5,i+' distinct');
   label('Bitir');assert(state.learning.readScores[i]?.last===6,i+' result');
  }
  summary.stories=240;
  return summary
}
