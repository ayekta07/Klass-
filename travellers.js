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
const baseFigures=new Map(),productImages=new Map();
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

function productSource(icons,id){
 if(productImages.has(id))return productImages.get(id);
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
 productImages.set(id,rect);
 return rect
}

// Measurements in a common 120-unit head crop. The line follows the hair under the brim.
// x, y, crown width, tilt, hair depth, then the lower edge of the removable hat.
const headFits=[
[[80,33,86,-14,76,[34,115,42,76,75,52,114,39,133,49]],[84,34,83,-13,75,[37,115,49,74,81,52,118,41,134,52]],[79,40,80,-18,72,[37,120,65,82,100,55,126,46]],[63,42,89,-12,72,[15,110,48,118,99,102,127,69]],[68,40,94,0,76,[9,104,40,118,95,118,129,97]]],
[[98,31,78,-12,73,[55,109,65,74,97,54,132,40,150,50]],[99,33,78,-12,70,[55,107,66,74,99,53,133,42,151,51]],[97,36,77,-16,70,[62,111,86,76,121,52,151,43]],[91,39,86,-9,69,[41,97,85,109,128,95,153,73]],[96,39,92,0,70,[47,93,76,108,123,108,154,88]]],
[[72,20,61,-11,41,[30,68,44,51,62,33,93,22,116,35]],[72,22,61,-11,43,[36,77,51,50,82,29,101,27,120,40]],[59,26,57,-15,53,[37,89,53,60,76,39,98,30]],[57,31,62,-6,58,[17,70,46,89,79,86,103,66]],[65,30,64,0,59,[24,72,55,91,92,83,114,60]]],
[[114,20,54,-9,44,[87,64,94,43,125,27,146,30]],[108,22,55,-10,44,[85,65,97,42,128,28,145,34]],[81,23,55,-15,48,[65,78,85,51,116,29]],[70,29,57,-10,45,[36,65,63,75,95,64,113,48]],[65,28,57,0,46,[34,68,61,76,94,67,111,50]]],
[[77,21,56,-11,45,[53,70,60,49,93,27,116,30]],[73,22,55,-10,46,[47,77,54,48,93,29,113,32]],[61,26,54,-14,49,[39,83,68,57,94,34]],[74,29,60,-11,48,[40,73,63,81,93,65,119,39]],[80,28,61,0,51,[42,72,71,82,111,75,126,55]]],
[[90,21,56,-10,48,[66,76,76,47,111,26,133,28]],[84,21,55,-10,47,[56,77,68,47,105,26,123,30]],[73,25,54,-15,50,[46,85,71,56,98,33]],[75,30,56,-12,45,[42,74,64,81,92,67,110,47]],[94,30,61,0,48,[59,73,86,81,120,72,134,49]]]
];
function bareFigure(src,age,side){
 const [cx,cy,width,tilt,depth,line]=headFits[age][side],unit=120/(src.height*.36);
 const out=canvasOf(src.width,src.height),c=out.getContext('2d');
 c.scale(1/unit,1/unit);
 const [dark,mid,light]=[['#542115','#a94c25','#e7974f'],['#542315','#a75428','#f0a658'],['#461d14','#803b21','#cf7843'],['#421a10','#8d4223','#de8848'],['#46302a','#907263','#dcc7ac'],['#69554d','#c4b4a6','#fff8df']][age];
 c.save();c.translate(cx,cy);c.rotate(tilt*Math.PI/180);
 const rx=width*.56,ry=depth*.55;
 function curl(x,y,r){
  const g=c.createRadialGradient(x-r*.4,y-r*.5,0,x,y,r);
  g.addColorStop(0,light);g.addColorStop(.38,mid);g.addColorStop(1,dark);
  c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
  c.strokeStyle=light;c.globalAlpha=.48;c.lineWidth=r*.09;
  for(let k=0;k<3;k++){c.beginPath();c.arc(x,y,r*(.46+.15*k),3.1,5.5);c.stroke()}c.globalAlpha=1
 }
 c.fillStyle=dark;c.beginPath();c.ellipse(0,ry*.74,rx,ry,0,0,Math.PI*2);c.fill();
 for(let j=0;j<9;j++)for(let i=-5;i<=5;i++){
  const u=(i+.36*Math.sin(j*16+i*3))*.19,v=(j-4)*.22;
  if(u*u+v*v<.97)curl(u*rx,(.74+v)*ry,width*(.125+.025*Math.sin(i*37+j*13)))
 }
 c.restore();
 // Retain the original face, hands, hairline and clothes outside the hat.
 c.beginPath();c.rect(0,0,out.width*unit,out.height*unit);
 const start=age===5&&side>=3?39:0;
 c.moveTo(start,0);c.lineTo(start,line[1]);
 for(let i=0;i<line.length;i+=2)c.lineTo(line[i],line[i+1]);
 c.lineTo(line.at(-2)+5,line.at(-1)-10);c.lineTo(line.at(-2)+5,0);c.closePath();c.clip('evenodd');
 c.drawImage(src,0,0,out.width*unit,out.height*unit);return out
}
function seatCrown(ctx,icons,id,frame,age,side){
 const [cx,cy,width,angle]=headFits[age][side];
 const [img,l,t,w,h]=productSource(icons,id);
 const unit=frame[3]*.36/120;
 const height=Math.min(width*.66,width*h/w);
 ctx.save();ctx.scale(unit,unit);ctx.translate(cx,cy);ctx.rotate(angle*Math.PI/180);
 ctx.shadowColor='#30190070';ctx.shadowBlur=3;ctx.shadowOffsetY=2;
 ctx.drawImage(img,l,t,w,h,-width/2,-height*.87,width,height);
 ctx.restore()
}
// Render each angle directly from native pixels for both studio and zoom.
function detailPortrait(src){
 const w=src.width,h=src.height,canvas=canvasOf(w,h),ctx=canvas.getContext('2d');
 ctx.drawImage(src,0,0);
 const frame=ctx.getImageData(0,0,w,h),p=frame.data;
 const y=new Float32Array(w*h);
 for(let i=0;i<y.length;i++)y[i]=.2126*p[4*i]+.7152*p[4*i+1]+.0722*p[4*i+2];
 for(let row=1;row<h-1;row++)for(let col=1;col<w-1;col++){
  const i=row*w+col,k=i*4;
  if(p[k+3]<250||p[k-1]<250||p[k+7]<250||p[k-4*w+3]<250||p[k+4*w+3]<250)continue;
  const mean=(2*(y[i-1]+y[i+1]+y[i-w]+y[i+w])+y[i-w-1]+y[i-w+1]+y[i+w-1]+y[i+w+1])/12;
  const d=y[i]-mean;if(Math.abs(d)<2)continue;
  const gain=Math.max(-19,Math.min(19,d*.86));
  for(let c=0;c<3;c++)p[k+c]+=gain
 }
 ctx.putImageData(frame,0,0);return canvas
}
function travellerPainter(age,look,icons,front,turns){
 let cloth;
 const cache=[];let crisp;
 const height=620,bottom=696;
 function make(side){
  let src=figureSource(side?turns:front,age,side);
  if(look.outfit!=null){
   const copy=canvasOf(src.width,src.height),pen=copy.getContext('2d');
   pen.drawImage(src,0,0);
   const pic=pen.getImageData(0,0,copy.width,copy.height);
   if(!cloth){
    const [tile,x,y,w,h]=productSource(icons,look.outfit);
    cloth=tile.getContext('2d').getImageData(x,y,w,h)
   }
   dressFabric(pic,side,cloth);
   pen.putImageData(pic,0,0);src=copy
  }
  return look.crown==null?src:bareFigure(src,age,side)
 }
 function paint(ctx,step,portrait=false){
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
  ctx.drawImage(portrait?(crisp??=detailPortrait(src)):src,0,0);
  if(look.crown!=null)seatCrown(ctx,icons,look.crown,f,age,side);
  if(px!=null&&look.pin!=null)paintItem(ctx,icons,look.pin,px-x,py-y,h*(side===2?.062:.084));
  ctx.restore()
 }
 paint.portrait=(banner=false)=>{
  const [x,y,w,h]=travellerFrames[age][0],[cx,cy,size]=travellerFaces[age];
  const pixels=banner?400:Math.min(1200,Math.max(800,Math.ceil(365*devicePixelRatio)));
  const out=canvasOf(pixels,pixels),ctx=out.getContext('2d');
  ctx.scale(pixels/400,pixels/400);
  const crop=(size*(banner?1.44:1)+(look.crown==null?0:60))*height/h;
  const gradient=ctx.createRadialGradient(220,150,20,190,200,275);
  gradient.addColorStop(0,'#8675bb');gradient.addColorStop(1,'#282045');
  if(!banner){ctx.fillStyle=gradient;ctx.fillRect(0,0,400,400)}
  ctx.translate(200,banner?152:200);ctx.scale(400/crop,400/crop);
  ctx.translate(-240-(cx-x-w/2)*height/h,-bottom+height-(cy-y-(look.crown==null?0:16))*height/h);
  paint(ctx,0,true);
  return out.toDataURL('image/png')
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
function dressFabric(img,side,cloth){
 const {data:p,width:w,height:h}=img;
 const mask=new Uint8Array(w*h),rows=[];
 // Measure the visible fabric in each pose, excluding the book, hair and boots.
 let top=h,base=0;
 for(let y=Math.floor(h*.19);y<h*.97;y++){
  const runs=[];let start=-1,last=-1;
  for(let x=0;x<w;x++){
   const i=y*w+x,j=i*4,r=p[j],g=p[j+1],b=p[j+2];
   if(p[j+3]<40||g-r<7||g-b< -12||g>211)continue;
   mask[i]=1;
   if(start<0||x-last>Math.ceil(w*.065)){
    if(start>=0&&last-start>=4)runs.push([start,last]);
    start=x
   }
   last=x
  }
  if(start>=0&&last-start>=4)runs.push([start,last]);
  if(!runs.length)continue;
  rows[y]=runs;top=Math.min(y,top);base=y
 }
 const {data:q,width:tw,height:th}=cloth;
 const bounds=[];
 for(let v=0;v<th;v++){
  let l=0,r=tw-1;
  while(l<r&&q[4*(v*tw+l)+3]<120)l++;
  while(r>l&&q[4*(v*tw+r)+3]<120)r--;
  bounds.push([l,r])
 }
 const count=base-top+1;
 // Fit one continuous panel across the back, even where embroidery breaks the mask.
 const spine=[];
 if(side>=2)for(let y=top;y<=base;y++){
  let l=0,r=0,total=0;
  const radius=Math.max(8,Math.round(count*.14));
  for(let z=-radius;z<=radius;z++){
   const line=rows[y+z];if(!line)continue;
   const weight=radius+1-Math.abs(z);
   l+=line[0][0]*weight;r+=line[line.length-1][1]*weight;total+=weight
  }
  if(total)spine[y]=[l/total,r/total]
 }
 for(let y=top;y<=base;y++){
  if(!rows[y])continue;
  const t=(y-top)/count,v=Math.floor((.025+.93*t)*th);
  const [l,r]=bounds[v];
  if(side>=2&&t>.32&&t<.84){
   const [left,right]=spine[y];
   const a=Math.round(left+(right-left)*.13),b=Math.round(right-(right-left)*.13);
   if(rows[y][0][0]<a&&rows[y].at(-1)[1]>b)rows[y].push([a,b])
  }
  for(const [a,b] of rows[y]){
   // Front panels show the corresponding half of the catalogue artwork.
   const split=side<2&&b-a<w*.42&&t>.19;
   const right=(a+b)>w;
   let left=0,end=0,sum=0;
   for(let z=-9;z<=9;z++){
    const neighbor=rows[y+z]?.find(([m,n])=>m<b&&n>a&&Math.abs(m-a)+Math.abs(n-b)<w*.28);
    if(!neighbor)continue;
    const weight=10-Math.abs(z);
    left+=neighbor[0]*weight;end+=neighbor[1]*weight;sum+=weight
   }
   left/=sum;end/=sum;
   if(side>=2)[left,end]=spine[y];
   for(let x=a;x<=b;x++){
    const i=y*w+x,j=i*4;
    if(mask[i]===2||(!mask[i]&&(p[j+3]<60||p[j+2]>p[j+1]*1.1||p[j]>p[j+1]*1.7)))continue;
    mask[i]=2;
    const u=Math.min(1,Math.max(0,(x-left)/(end-left))),s=split?(right?.55+.42*u:.03+.42*u):.025+.95*u;
    const k=4*(v*tw+Math.round(l+(r-l)*s));
    const shade=Math.min(1.09,.63+p[j+1]/162),mix=q[k+3]/255;
    for(let c=0;c<3;c++)p[j+c]=Math.min(255,p[j+c]*(1-mix)+q[k+c]*shade*mix)
   }
  }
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
