// One row per age. Native sprite bounds followed by the hat seat (x, y, tilt)
// and the visible lapel (x, y) for the badge. Angles run front to back.
const travellerFrames=[
 [[86,9,310,536,206,47,-11,238,222],[92,3,265,464,200,37,-12,237,190],[471,3,231,464,573,40,-25,625,202],[877,4,199,463,969,55,-17],[1245,6,187,460,1338,62,0]],
 [[460,4,303,540,598,42,-13,620,239],[69,503,282,497,214,536,-13,231,716],[441,505,270,497,572,543,-18,586,724],[838,507,236,494,970,554,-12],[1208,504,269,496,1346,563,0]],
 [[890,0,252,545,991,38,-9,1049,192],[129,6,219,450,225,31,-12,270,155],[495,2,171,452,567,47,-26,631,160],[871,2,180,452,945,43,-18],[1217,2,180,451,1308,41,0]],
 [[12,599,389,598,204,633,-9,182,802],[60,492,317,489,219,516,-10,223,628],[452,489,299,485,566,525,-19,585,650],[849,490,233,487,948,530,-11],[1217,488,239,492,1310,535,0]],
 [[453,597,319,597,591,632,-12,594,783],[97,5,250,487,203,33,-11,214,162],[466,4,216,488,555,42,-17,567,165],[850,4,233,488,957,53,-15],[1217,4,224,488,1333,52,0]],
 [[815,596,430,598,982,634,-9,983,777],[74,520,286,484,190,548,-12,212,670],[451,517,256,487,535,558,-18,594,673],[839,519,234,484,947,568,-11],[1200,517,252,486,1332,563,0]]
];
const travellerFaces=[[228,139,253],[644,141,243],[1028,115,213],[228,706,214],[615,708,219],[1008,703,215]];
const baseFigures=new Map(),crownImages=new Map();
const canvasOf=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});

function figureSource(atlas,age,side){
 const id=age*5+side;
 if(baseFigures.has(id))return baseFigures.get(id);
 const [x,y,w,h]=travellerFrames[age][side],source=canvasOf(w,h);
 const pen=source.getContext('2d',{willReadFrequently:true});
 pen.drawImage(atlas,x,y,w,h,0,0,w,h);
 if(!side){
  // The front sheet is on white. Key the paper only along connected edges.
  const image=pen.getImageData(0,0,w,h),p=image.data;
  const seen=new Uint8Array(w*h),queue=[];
  function visit(k){
   if(seen[k])return;
   seen[k]=1;
   const j=k*4,lo=Math.min(p[j],p[j+1],p[j+2]),hi=Math.max(p[j],p[j+1],p[j+2]);
   const ground=k>w*h*.71&&age!==2;
   if(lo<(ground?125:170)||hi-lo>52)return;
   const glow=age===5&&k%w>270&&k<w*h*.25;
   p[j+3]=glow?(255-lo)*1.5:Math.max(0,((ground?174:242)-lo)*5);
   if(p[j+3]<210)queue.push(k)
  }
  for(let i=0;i<w;i++){visit(i);visit((h-1)*w+i)}
  for(let j=0;j<h;j++){visit(j*w);visit(j*w+w-1)}
  while(queue.length){
   const k=queue.pop();
   if(k%w)visit(k-1);
   if(k%w<w-1)visit(k+1);
   if(k>=w)visit(k-w);
   if(k<w*(h-1))visit(k+w)
  }
  // Also clear isolated paper between the boots, preserving light shoelaces.
  for(let k=Math.floor(w*h*.71);k<w*h;k++){
   if(age===2)break;
   const j=4*k,lo=Math.min(p[j],p[j+1],p[j+2]);
   p[j+3]=Math.min(p[j+3],Math.max(0,(244-lo)*5))
  }
  pen.putImageData(image,0,0)
 }
 baseFigures.set(id,source);
 return source
}

function crownSource(icons,id){
 if(crownImages.has(id))return crownImages.get(id);
 // Use the artwork bounds, not the varying transparent margins of the shop icons.
 const c=canvasOf(320,320),ctx=c.getContext('2d',{willReadFrequently:true});
 paintItem(ctx,icons,id,160,160,312);
 const data=ctx.getImageData(0,0,320,320).data;
 let l=320,t=320,r=0,b=0;
 for(let p=0;p<data.length;p+=4){
  if(data[p+3]<95)continue;
  const x=p/4%320,y=Math.floor(p/1280);
  l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)
 }
 const rect=[c,l,t,r-l+1,b-t+1];
 crownImages.set(id,rect);
 return rect
}

function seatCrown(ctx,icons,id,frame,age,side){
 const [sx,sy,,,cx,cy,angle]=frame;
 const [img,l,t,w,h]=crownSource(icons,id);
 const width=[.248,.238,.218,.177,.182,.182][age]*frame[3]*(side===2?.87:1);
 const height=Math.min(frame[3]*.118,width*h/w*.86);
 ctx.save();
 ctx.translate(cx-sx,cy-sy);
 ctx.rotate(angle*Math.PI/180);
 ctx.shadowColor='#26132aa0';ctx.shadowBlur=4;ctx.shadowOffsetY=2;
 ctx.drawImage(img,l,t,w,h,-width/2,-height*.85,width,height);
 ctx.restore()
}

// Render each angle directly from native pixels for both studio and zoom.
function travellerPainter(age,look,icons,front,turns){
 const cache=[];
 const height=620,bottom=696;
 function make(side){
  let src=figureSource(side?turns:front,age,side);
  if(look.outfit!=null){
   const copy=canvasOf(src.width,src.height),pen=copy.getContext('2d');
   pen.drawImage(src,0,0);
   const pic=pen.getImageData(0,0,copy.width,copy.height);
   dyeCloak(pic,look);pen.putImageData(pic,0,0);src=copy
  }
  return src
 }
 function paint(ctx,step){
  const side=Math.min(step,8-step),f=travellerFrames[age][side];
  const [x,y,w,h,,,,px,py]=f;
  const src=cache[side]??=make(side);
  ctx.save();
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  if(look.frame!=null)paintItem(ctx,icons,look.frame,240,275,474);
  ctx.translate(240,bottom-height);
  const scale=height/h;
  ctx.scale(step>4?-scale:scale,scale);
  ctx.translate(-w/2,0);
  ctx.drawImage(src,0,0);
  if(look.crown!=null)seatCrown(ctx,icons,look.crown,f,age,side);
  const owner=travelGoods[look.outfit]?.owner;
  if(px!=null){
   if(look.pin!=null)paintItem(ctx,icons,look.pin,px-x,py-y,h*(side===2?.062:.084));
   else if(owner!=null)drawSpecial(ctx,{owner,slot:'pin'},px-x,py-y,h*.071)
  }else if(owner!=null)drawSpecial(ctx,{owner,slot:'pin'},w*(side===4?.5:.4),h*.11);
  ctx.restore()
 }
 paint.portrait=(banner=false)=>{
  const [x,y,w,h]=travellerFrames[age][0],[cx,cy,size]=travellerFaces[age];
  const out=canvasOf(400,400),ctx=out.getContext('2d');
  const crop=(size*(banner?1.44:1)+(look.crown==null?0:60))*height/h;
  const gradient=ctx.createRadialGradient(220,150,20,190,200,275);
  gradient.addColorStop(0,'#8675bb');gradient.addColorStop(1,'#282045');
  if(!banner){ctx.fillStyle=gradient;ctx.fillRect(0,0,400,400)}
  ctx.translate(200,banner?152:200);ctx.scale(400/crop,400/crop);
  ctx.translate(-240-(cx-x-w/2)*height/h,-bottom+height-(cy-y-(look.crown==null?0:16))*height/h);
  paint(ctx,0);
  return out.toDataURL('image/webp',.96)
 };
 return paint
}
let turnAngle=0;
function spinView(canvas,paint){
 const ctx=canvas.getContext('2d');
 let last=-1;
 function show(n){
  turnAngle=((n%8)+8)%8;
  if(last===turnAngle)return;
  last=turnAngle;
  ctx.setTransform(canvas.width/480,0,0,canvas.height/714,0,0);
  ctx.clearRect(0,0,480,714);
  paint(ctx,turnAngle);
  const label=turnAngle*45+'°';
  bar.children[1].textContent=label;
  canvas.setAttribute('aria-valuenow',turnAngle*45);
  canvas.setAttribute('aria-valuetext',label)
 }
 const bar=document.createElement('div');bar.className='spinBar';
 bar.innerHTML='<button type="button" aria-label="Sola döndür">‹</button><button type="button" class="spinValue" aria-label="Öne dön"></button><button type="button" aria-label="Sağa döndür">›</button>';
 canvas.parentElement.append(bar);
 bar.firstChild.onclick=()=>show(turnAngle-1);bar.lastChild.onclick=()=>show(turnAngle+1);bar.children[1].onclick=()=>show(0);
 canvas.tabIndex=0;canvas.setAttribute('role','slider');canvas.setAttribute('aria-valuemin','0');canvas.setAttribute('aria-valuemax','315');
 canvas.title='Döndürmek için sürükle';canvas.classList.add('turnable');
 let drag;
 canvas.onpointerdown=e=>{if(!e.isPrimary)return;canvas.setPointerCapture(e.pointerId);drag=[e.clientX,turnAngle]};
 canvas.onpointermove=e=>{if(drag&&canvas.hasPointerCapture(e.pointerId))show(drag[1]+Math.round((e.clientX-drag[0])/Math.max(22,canvas.clientWidth/8)))};
 canvas.onlostpointercapture=()=>drag=null;
 canvas.onkeydown=e=>{const k={ArrowLeft:-1,ArrowRight:1,ArrowUp:1,ArrowDown:-1,Home:-turnAngle,End:7-turnAngle}[e.key];if(k!=null){e.preventDefault();e.stopPropagation();show(turnAngle+k)}};
 canvas.rotateTo=show;canvas.turnArgs=[paint];show(turnAngle)
}
function dyeCloak(img,look){
 const item=travelGoods[look.outfit],p=img.data,W=img.width,H=img.height;
 const tone={0:[0,185,211],1:[228,21,64],2:[134,56,230],9:[21,136,48],10:[26,71,212],11:[255,145,5],12:[242,241,255]}[look.outfit]||item?.value?.slice(1).match(/../g).map(v=>parseInt(v,16))||[82,91,135];
 const owner=item?.owner,trim=item?.trim?.slice(1).match(/../g).map(v=>parseInt(v,16));
 for(let j=0;j<p.length;j+=4){

  const r=p[j],g=p[j+1],b=p[j+2],green=Math.min(g-r,g-b+18);
  if(g-r<9||green<3||!p[j+3])continue;
  const amount=Math.min(1,green/24),light=g/(look.outfit===12?72:look.outfit===11?98:owner!=null?100:130);
  let ink=0;
  if(owner!=null){
    const x=(j/4%W-W/2)/H,y=Math.floor(j/4/W)/H;
    const u=x*38,v=y*38,dx=Math.abs(u-Math.round(u)),dy=Math.abs(v-Math.round(v));
    const motif=owner===0?Math.abs(Math.hypot(dx,dy)-.22)<.056:
     owner===1?Math.abs(Math.sin(v*3.14)-Math.cos(u*6.28))<.17:
     owner===2?dx*dy<.012&&dx+dy<.38:
     owner===3?Math.abs(dx-dy)<.055:
     owner===4?Math.abs(Math.hypot(dx,dy*.6)-.26)<.04:
     Math.abs(dx+dy-.39)<.05||dx+dy<.075;
    ink=motif?.52:0;
  }
  for(let k=0;k<3;k++)p[j+k]=p[j+k]*(1-amount)+((ink?trim[k]*ink+tone[k]*(1-ink):tone[k])*light+Math.min(r,b)*.38)*amount
 }
}
const ageRanges=['0–7','8–12','13–17','18–30','31–50','51+'];
const frontPortraits=[];
async function loadTraveller(age,look,rotate=false){
 const needsIcons=rotate||look.crown!=null||look.pin!=null||look.outfit!=null;
 const [front,turns,icons,sheet,jewels]=await Promise.all([
  sprite('explorers'),rotate?sprite('turn-'+Math.floor(age/2)):null,
  needsIcons?sprite('items'):null,needsIcons?sprite('more'):null,needsIcons?sprite('shop'):null
 ]);
 if(needsIcons){sprites.sheet=sheet;sprites.jewels=jewels}
 return {paint:travellerPainter(age,look,icons,front,turns),icons}
}
async function renderLook(container,age,look){
 const c=container.querySelector('.figure');
 try{
  const {paint,icons}=await loadTraveller(age,look,true);
  if(!container.isConnected)return;
  container.querySelectorAll('[data-product]').forEach(tile=>paintItem(tile.getContext('2d'),icons,+tile.dataset.product,110,110,206));
  c.width=960;c.height=1428;
  spinView(c,paint);
  container.querySelector('.enlarge').disabled=false
 }catch(err){
  if(!container.isConnected)return;
  const retry=document.createElement('button');
  retry.textContent='Görünümü yeniden yükle';
  retry.onclick=()=>{retry.remove();renderLook(container,age,look)};
  c.after(retry)
 }
}
function plainPortrait(age){
 if(!frontPortraits[age]){
  frontPortraits[age]=loadTraveller(age,{}).then(({paint})=>paint.portrait()).catch(e=>{delete frontPortraits[age];throw e})
 }
 return frontPortraits[age]
}
let portraitKey='',portraitAge=-1,travellerBanner='';
async function refreshCrown(){
 const i=guideIndex(),look=equipped(),key=[i,look.crown,look.outfit,look.pin].join('/');
 if(portraitAge!==i)turnAngle=0;
 portraitAge=i;
 if(portraitKey===key)return;
 portraitKey=key;
 try{
  const dressed=look.crown!=null||look.outfit!=null||look.pin!=null;
  const {paint}=await loadTraveller(i,dressed?{...look,frame:null}:{});
  const src=paint.portrait();
  if(!dressed)frontPortraits[i]=Promise.resolve(src);
  if(key!==portraitKey)return;
  travellerBanner=paint.portrait(true);
  const banner=document.querySelector('.welcomeStrip img');
  if(banner)banner.src=travellerBanner;
  document.querySelectorAll('#guideArt,#guideMini,#travelFace,.progressGuide').forEach(img=>img.src=src)
 }catch(err){
  if(key===portraitKey)portraitKey=''
 }
}
function agePreview(input,panel){
 const i=companionIndex(input.valueAsNumber);
 panel.hidden=i<0;
 if(i<0)return;
 panel.querySelector('b').textContent=companions[i][0]+' · '+ageRanges[i];
 const img=panel.querySelector('img');
 img.removeAttribute('src');
 plainPortrait(i).then(src=>{
  if(panel.isConnected&&companionIndex(input.valueAsNumber)===i){img.hidden=false;img.src=src}
 }).catch(()=>{if(companionIndex(input.valueAsNumber)===i)img.hidden=true})
}
function watchAge(input){
 const panel=document.createElement('div');
 panel.className='travellerSample';
 panel.setAttribute('aria-live','polite');
 panel.innerHTML='<img alt=""><b></b>';
 input.closest('label').after(panel);
 input.oninput=()=>agePreview(input,panel);
 input.oninput()
}
