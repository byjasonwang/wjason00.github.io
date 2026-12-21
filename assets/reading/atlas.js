(() => {
'use strict';
const $=s=>document.querySelector(s);
const site=document.documentElement,fig=$('#instrument'),turn=$('#turn'),surface=turn.querySelector('canvas'),still=turn.querySelector('.still');
const view=$('#studio'),tools=$('.handling'),modes=$('.atlas-modes'),depth=$('#percent');
const progress=$('#progression'),stops=Array.from(modes.querySelectorAll('button'));
const names=stops.map(button=>button.textContent);
const intro=$('.figure-anchor'),elevation=$('#elevation'),status=$('#pose'),origin=$('.origin');
const angle=t=>((t%360)+360)%360,clamp=(x,lo,hi)=>Math.max(lo,Math.min(x,hi));
const motion=window.matchMedia?.('(prefers-reduced-motion:no-preference)')||{matches:false};
let yaw=0,tilt=0,mode=0,revision=0,send=null,started=false,broken=false,worker,guard;
let down=null,moved=false,moveId=0,spinId=0,fullTimer=0;
let active=null,waiting=null,nextId=0,fastSize=430;
let plates=null,displayed=0,sweep=null,sweepId=0;
const hasMoved=()=>Math.abs(yaw)>.0001||Math.abs(tilt)>.0001||mode>0;
const air=()=>site.dataset.air==='sky'||site.dataset.light==='night'?1:0;
const ctx=surface.getContext('2d',{alpha:true});
const canUseAtlas=!!(ctx&&window.WebAssembly&&window.Worker&&window.DecompressionStream);
document.addEventListener('appearance',()=>{
 stopMove();revision++;
 if(hasMoved()&&!broken&&canUseAtlas){request(true);settle()}else if(canUseAtlas)usePrint();
});
for(const image of document.querySelectorAll('.still img')){
 const lost=()=>{
  image.hidden=true;
  if(canUseAtlas&&!broken&&image.matches(air()?'.sky-only':'.ink-only'))request(false,true);
  else if(!canUseAtlas||broken)showSource();
 };
 image.addEventListener('error',lost,{once:true});
 if(image.complete&&!image.naturalWidth)lost();
}
function showSource(){
 const fallback=fig.querySelector('.fallback');fallback.hidden=false;
 fallback.textContent='Week-36 atlas illustration unavailable. The original surface is linked above.';
}
if(!canUseAtlas)return;
tools.hidden=modes.hidden=false;
turn.tabIndex=0;
turn.setAttribute('role','slider');
turn.setAttribute('aria-valuemin','0');
turn.setAttribute('aria-valuemax','360');
turn.setAttribute('aria-describedby','key-tip');
function releaseWorker(){
 if(worker){worker.terminate();worker=undefined}
 clearTimeout(guard);
}
function fail(){
 const hadFocus=fig.contains(document.activeElement);
 releaseWorker();broken=true;active=waiting=null;
 stopMove();releaseDrag();tools.hidden=modes.hidden=true;plates=null;turn.removeAttribute('tabindex');
 for(const a of ['role','aria-valuemin','aria-valuemax','aria-valuetext','aria-valuenow','aria-describedby'])turn.removeAttribute(a);
 yaw=tilt=mode=0;revision++;setLabels();usePrint();
 if(view.open)view.close();
 else if(hadFocus)$('#atlas-source a').focus({preventScroll:true});
 const note=fig.querySelector('.fallback');note.hidden=false;
 if(still.querySelector(air()?'.sky-only':'.ink-only').hidden)showSource();
}
// Keep at most one in-flight render and one newer pose. A quick drag cannot queue stale frames.
function flush(){
 if(!send||active||!waiting||broken)return;
 active=waiting;waiting=null;
 send(active);
}
function bitmap(buffer,width,height){
 const c=document.createElement('canvas');
 c.width=width;c.height=height;
 c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(buffer),width,height),0,0);
 return c;
}
// A second projection of the marked region shows the actual triangles even at phone size.
function magnify({detail,focus},opacity){
 const w=surface.width,h=surface.height,small=turn.clientWidth<400;
 const x=w*(small?.17:.15),y=h*.79,r=w*(small?.146:.126);
 const u=w*focus.x,v=h*focus.y,pen=w*(small?.0038:.0019);
 const circle=(cx,cy,radius)=>{ctx.beginPath();ctx.arc(cx,cy,radius,0,2*Math.PI)};
 ctx.save();ctx.globalAlpha=opacity;
 ctx.beginPath();ctx.moveTo(u,v);ctx.lineTo(x,y);
 ctx.strokeStyle='#f8f3e7';ctx.lineWidth=3*pen;ctx.stroke();
 ctx.strokeStyle='#ac3c24';ctx.lineWidth=pen;ctx.stroke();
 circle(u,v,pen*3.9);ctx.fillStyle='#ac3c24';ctx.fill();
 ctx.strokeStyle='#f8f3e7';ctx.lineWidth=1.55*pen;ctx.stroke();
 circle(x,y,r);ctx.lineWidth=6*pen;ctx.stroke();
 ctx.fillStyle='#f8f3e7';ctx.fill();
 ctx.strokeStyle='#15374d';ctx.lineWidth=pen;ctx.stroke();
 ctx.clip();ctx.drawImage(detail,x-r,y-r,2*r,2*r);
 ctx.restore();
}
// Adjacent plates use the same camera. Clip the two sides, so a hole in a
// section shows the page behind it, never a fragment of the previous surface.
function paint(frames,value){
 value=clamp(value,0,100);
 const i=Math.floor(value/50),base=frames[i],{width,height}=base;
 const w=frames.output,h=Math.round(w*.835),split=Math.round((value/50-i)*w);
 if(surface.width!==w||surface.height!==h){surface.width=w;surface.height=h}
 ctx.imageSmoothingQuality='high';
 ctx.clearRect(0,0,w,h);
 const edge=split*width/w;
 if(split)ctx.drawImage(frames[i+1],0,0,edge,height,0,0,split,h);
 if(split<w)ctx.drawImage(base,edge,0,width-edge,height,split,0,w-split,h);
 const close=clamp((13-Math.abs(value-50))/9,0,1);
 if(close)magnify(frames,close);
 surface.hidden=false;still.hidden=true;displayed=value;
 fig.style.setProperty('--backdrop',String(clamp(2-value/50,0,1)));
}
function show(frames){
 cancelAnimationFrame(sweepId);
 if(!sweep){paint(frames,mode);turn.removeAttribute('aria-busy');return}
 const {from,to}=sweep,started=performance.now(),duration=310+Math.abs(to-from)*5;
 const advance=now=>{
  const x=clamp((now-started)/duration,0,1);
  paint(frames,x===1?to:from+(to-from)*x*x*(3-2*x));
  setProgress(Math.round(displayed));
  if(x<1)sweepId=requestAnimationFrame(advance);
  else{
   sweep=null;sweepId=0;turn.removeAttribute('aria-busy');
   if(!hasMoved())usePrint();
  }
 };
 sweepId=requestAnimationFrame(advance);
}
function receive(r){
 if(!active||active.id!==r.id||broken)return;
 const job=active;
 active=null;
 if(job.quick){
  const wanted=clamp(Math.round(r.width*Math.sqrt(20/Math.max(4,r.ms))),270,564);
  fastSize=Math.round(.67*fastSize+.33*wanted);
 }
 if(job.revision===revision&&job.style===air()&&(job.quick?job.mode===mode&&!sweep:!waiting)){
  const frames={output:job.output,focus:r.focus};
  job.layers.forEach((layer,i)=>{frames[layer]=bitmap(r.pixels[i],r.width,r.height)});
  if(frames[1])frames.detail=bitmap(r.pixels.at(-1),r.inset,r.inset);
  if(!job.quick)plates={key:job.key,frames};
  show(frames);
 }
 flush();
}
function start(){
 if(started||broken)return;
 started=true;
 try{
  const bg=worker=new Worker('/assets/reading/press-worker.js');
  bg.onerror=e=>{e.preventDefault();if(bg===worker)fail()};
  bg.onmessageerror=()=>{if(bg===worker)fail()};
  bg.onmessage=({data})=>{
   if(bg!==worker)return;
   clearTimeout(guard);
   if(!data){fail();return}
   try{receive(data)}catch{fail()}
  };
  send=job=>{
   clearTimeout(guard);
   guard=setTimeout(fail,12000);
   try{bg.postMessage(job)}catch{fail()}
  };
 }catch{fail()}
}
function usePrint(){
 // An in-flight image must never repaint the still after a drag returns to zero.
 revision++;waiting=null;displayed=0;still.hidden=false;surface.hidden=true;
 fig.style.removeProperty('--backdrop');turn.removeAttribute('aria-busy');
 if(!broken&&still.querySelector(air()?'.sky-only':'.ink-only').hidden)request(false,true);
}
function visibleLayers(value){
 const first=Math.floor(value/50);
 return value%50?[first,first+1]:[first];
}
function request(quick,force=false,compare=false){
 if(broken||!canUseAtlas)return;
 if(!force&&!hasMoved()&&!sweep){usePrint();return}
 start();
 if(broken)return;
 const pixels=turn.getBoundingClientRect().width*clamp(devicePixelRatio||1,1.75,2.4);
 const width=quick?fastSize:clamp(Math.round(pixels),1320,1584);
 // Prefilter dense lines before a small canvas is reduced again by CSS.
 const output=quick||pixels>940?width:clamp(Math.round(pixels),620,940);
 const style=air(),key=[width,output,yaw,tilt,style,depth.value].join(':');
 // Only compute the extra views for a transition or a scrub. A turn at
 // a named stop just needs that view (and its inset for the mesh).
 const layers=compare||sweep?[0,1,2]:visibleLayers(mode);
 if(!quick&&plates?.key===key&&layers.every(n=>plates.frames[n])){
  waiting=null;revision++;show(plates.frames);return;
 }
 if(active?.key===key&&active.revision===revision&&layers.every(n=>active.layers.includes(n))&&(!quick||active.mode===mode)){
  waiting=null;return;
 }
 waiting={id:++nextId,key,width,output,quick,style,yaw,tilt,revision,mode,layers,depth:+depth.value/100};
 flush();
}
function settle(){
 clearTimeout(fullTimer);fullTimer=setTimeout(()=>request(false),150);
}
function setProgress(value){
 const layer=Math.floor(value/50),portion=(value%50)*2;
 const label=portion?names[layer]+' with '+portion+'% '+names[layer+1].toLowerCase()+' revealed':names[layer];
 if(progress.valueAsNumber!==value)progress.value=value;
 if(progress.getAttribute('aria-valuetext')!==label)progress.setAttribute('aria-valuetext',label);
}
function setLabels(){
 const value=yaw===360?360:Math.round(angle(yaw)),cutting=mode>50;
 fig.classList.toggle('changed',hasMoved());fig.classList.toggle('cutting',cutting);
 $('.after-turn').hidden=!hasMoved();
 setProgress(sweep?Math.round(displayed):mode);
 stops.forEach((button,i)=>button.setAttribute('aria-pressed',String(mode===i*50)));
 $('#slice-tools').hidden=$('#depth').hidden=$('#plane-note').hidden=!cutting;
 $('#depth output').value=depth.value+'%';
 elevation.value=Math.round(tilt);
 $('.pitch output').value=Math.round(tilt)+'°';
 if(!broken){
  turn.setAttribute('aria-valuenow',String(value));
  turn.setAttribute('aria-valuetext',value+' degrees of rotation');
 }
 const dial=fig.querySelector('.turn-label');
 const angleText=value?value+'°':'';
 if(dial.textContent!==angleText)dial.textContent=angleText;
 const label=value||Math.round(tilt)?value+'° turn'+(Math.round(tilt)?' · '+Math.round(tilt)+'° tilt':''):'';
 if(status.textContent!==label)status.textContent=label;
}
function releaseDrag(){
 const pointer=down;down=null;turn.classList.remove('held');
 if(pointer){try{if(turn.hasPointerCapture(pointer.id))turn.releasePointerCapture(pointer.id)}catch{}}
}
function stopMove(){
 cancelAnimationFrame(moveId);moveId=0;cancelAnimationFrame(spinId);spinId=0;
 clearTimeout(fullTimer);
 cancelAnimationFrame(sweepId);sweepId=0;sweep=null;
}
function drawSoon(){
 if(moveId)return;
 moveId=requestAnimationFrame(()=>{moveId=0;setLabels();request(true)});
}
function reset(){
 stopMove();releaseDrag();revision++;yaw=tilt=mode=0;depth.value=42;
 setLabels();usePrint();
 if(!broken)turn.focus({preventScroll:true});
}
function jog(step){
 stopMove();
 const from=yaw,to=yaw+step;
 if(!motion.matches){
  yaw=angle(to);setLabels();request(true);settle();return;
 }
 const t=performance.now();
 const advance=now=>{
  const x=clamp((now-t)/340,0,1);
  yaw=angle(from+step*(1-(1-x)**3));setLabels();request(true);
  if(x<1)spinId=requestAnimationFrame(advance);
  else{spinId=0;settle()}
 };
 spinId=requestAnimationFrame(advance);
}
$('#spin').addEventListener('click',()=>jog(30));
origin.addEventListener('click',reset);
function reveal(value,animate){
 stopMove();releaseDrag();mode=value;turn.setAttribute('aria-busy','true');
 if(animate&&motion.matches&&displayed!==mode)sweep={from:displayed,to:mode};
 setLabels();request(false,false,!animate);
}
stops.forEach((button,i)=>button.addEventListener('click',()=>reveal(i*50,true)));
progress.addEventListener('input',()=>reveal(+progress.value,false));
modes.addEventListener('pointerenter',start,{once:true});
modes.addEventListener('focusin',start,{once:true});
depth.addEventListener('input',()=>{stopMove();drawSoon();settle()});
elevation.addEventListener('input',()=>{stopMove();tilt=+elevation.value;drawSoon();settle()});
turn.addEventListener('keydown',e=>{
 if(e.altKey||e.metaKey||e.ctrlKey)return;
 const delta=e.shiftKey?30:10;
 if(e.key==='Home'){e.preventDefault();reset();return}
 if(e.key==='End'){e.preventDefault();stopMove();yaw=360;setLabels();request(true);settle();return}
 const degrees={ArrowRight:delta,ArrowLeft:-delta,ArrowUp:delta,ArrowDown:-delta,PageUp:45,PageDown:-45};
 if(!(e.key in degrees))return;
 e.preventDefault();stopMove();yaw=angle(yaw+degrees[e.key]);setLabels();request(true);settle();
});
turn.addEventListener('pointerenter',event=>{if(event.pointerType==='mouse')start()},{once:true});
turn.addEventListener('focus',start,{once:true});
turn.addEventListener('pointerdown',e=>{
 if(down||e.button!==0||e.isPrimary===false||broken)return;
 stopMove();start();if(broken)return;moved=false;
 down={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,tilt,width:Math.max(150,turn.clientWidth)};
 try{turn.setPointerCapture(e.pointerId)}catch{}
 turn.classList.add('held');
});
turn.addEventListener('pointermove',e=>{
 if(!down||e.pointerId!==down.id)return;
 const x=e.clientX-down.x,y=e.clientY-down.y;
 if(!moved&&Math.hypot(x,y)<3)return;
 if(!moved&&e.pointerType==='touch'&&!view.open&&Math.abs(x)<Math.abs(y))return;
 moved=true;
 yaw=angle(down.yaw+x*210/down.width);
 if(view.open||e.pointerType!=='touch')tilt=clamp(down.tilt-y*108/down.width,-75,75);
 drawSoon();
});
function finish(e){
 if(!down||e.pointerId!==down.id)return;
 releaseDrag();
 if(!moved&&e.type==='pointerup')jog(30);else settle();
}
for(const type of ['pointerup','pointercancel','lostpointercapture'])turn.addEventListener(type,finish);
const inspect=$('#inspect');
if(typeof view.showModal!=='function')inspect.hidden=true;
inspect.addEventListener('click',()=>{
 releaseDrag();$('#holder').append(fig);$('#studio-slice').append($('#slice-tools'));inspect.hidden=true;
 view.showModal();turn.focus({preventScroll:true});
 if(hasMoved())settle();
});
view.addEventListener('close',()=>{
 releaseDrag();intro.append(fig);$('.adjustments').append($('#slice-tools'));inspect.hidden=broken;
 if(!fig.closest('[hidden]')){
  const returnTo=broken?$('#atlas-source a'):inspect;
  returnTo.focus({preventScroll:true});
 }
 if(hasMoved())settle();
});
window.addEventListener('resize',()=>{if(hasMoved()&&!down)settle()});
window.addEventListener('pagehide',()=>{releaseDrag();releaseWorker();started=false;send=null;plates=active=waiting=null;stopMove()});
window.addEventListener('pageshow',e=>{
 if(e.persisted){setLabels();if(hasMoved())settle();else usePrint()}
});
setLabels();
})();
