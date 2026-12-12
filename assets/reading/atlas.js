(() => {
'use strict';
const $=s=>document.querySelector(s);
const site=document.documentElement,fig=$('#instrument'),turn=$('#turn'),surface=turn.querySelector('canvas'),still=turn.querySelector('.still');
const view=$('#studio'),tools=$('.handling'),section=$('#section'),depth=$('#percent');
const intro=$('.figure-anchor'),elevation=$('#elevation'),status=$('#pose'),origin=$('.origin');
const angle=t=>((t%360)+360)%360,clamp=(x,lo,hi)=>Math.max(lo,Math.min(x,hi));
const motion=window.matchMedia?.('(prefers-reduced-motion:no-preference)')||{matches:false};
let yaw=0,tilt=0,cutting=false,revision=0,send=null,started=false,broken=false,worker,guard;
let down=null,moved=false,moveId=0,spinId=0,fullTimer=0;
let active=null,waiting=null,nextId=0,fastSize=430;
const hasMoved=()=>Math.abs(yaw)>.0001||Math.abs(tilt)>.0001||cutting;
const air=()=>site.dataset.air==='sky'||site.dataset.light==='night'?1:0;
const ctx=surface.getContext('2d',{alpha:true});
const canUseAtlas=!!(ctx&&window.WebAssembly&&window.Worker&&window.DecompressionStream);
document.addEventListener('appearance',()=>{
 revision++;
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
tools.hidden=false;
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
 releaseWorker();broken=true;active=waiting=null;
 stopMove();releaseDrag();tools.hidden=true;turn.removeAttribute('tabindex');
 for(const a of ['role','aria-valuemin','aria-valuemax','aria-valuetext','aria-valuenow','aria-describedby'])turn.removeAttribute(a);
 yaw=tilt=0;cutting=false;revision++;setLabels();usePrint();
 if(view.open)view.close();
 const note=fig.querySelector('.fallback');note.hidden=false;
 if(still.querySelector(air()?'.sky-only':'.ink-only').hidden)showSource();
}
// Keep at most one in-flight render and one newer pose. A quick drag cannot queue stale frames.
function flush(){
 if(!send||active||!waiting||broken)return;
 active=waiting;waiting=null;
 send(active);
}
function receive(r){
 if(!active||active.id!==r.id||broken)return;
 active=null;
 if(r.quick){
  const wanted=clamp(Math.round(r.width*Math.sqrt(20/Math.max(4,r.ms))),270,564);
  fastSize=Math.round(.67*fastSize+.33*wanted);
 }
 if(r.revision===revision&&r.style===air()&&(r.quick||!waiting)){
   const image=new ImageData(new Uint8ClampedArray(r.pixels),r.width,r.height);
   if(surface.width!==r.width||surface.height!==r.height){surface.width=r.width;surface.height=r.height}
   ctx.putImageData(image,0,0);
   surface.hidden=false;still.hidden=true;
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
 revision++;waiting=null;still.hidden=false;surface.hidden=true;
 if(!broken&&still.querySelector(air()?'.sky-only':'.ink-only').hidden)request(false,true);
}
function request(quick,force=false){
 if(broken||!canUseAtlas)return;
 if(!force&&!hasMoved()){usePrint();return}
 start();
 if(broken)return;
 const pixels=turn.getBoundingClientRect().width*clamp(devicePixelRatio||1,1.75,2.4);
 const width=quick?fastSize:clamp(Math.round(pixels),570,1440);
 waiting={id:++nextId,width,quick,style:air(),yaw,tilt,revision,cut:cutting?+depth.value/100:0};
 flush();
}
function settle(){
 clearTimeout(fullTimer);fullTimer=setTimeout(()=>request(false),150);
}
function setLabels(){
 const value=yaw===360?360:Math.round(angle(yaw));
 fig.classList.toggle('changed',hasMoved());fig.classList.toggle('cutting',cutting);
 $('.after-turn').hidden=!hasMoved();
 section.setAttribute('aria-pressed',String(cutting));
 $('#slice-tools').hidden=$('#depth').hidden=$('#plane-note').hidden=!cutting;
 $('#depth output').value=depth.value+'%';
 elevation.value=Math.round(tilt);
 $('.pitch output').value=Math.round(tilt)+'°';
 if(!broken){
  turn.setAttribute('aria-valuenow',String(value));
  turn.setAttribute('aria-valuetext',value+' degrees of rotation');
 }
 const dial=fig.querySelector('.turn-label');
 if(dial.textContent!==value+'°')dial.textContent=value+'°';
 const label=value+'° turn'+(Math.round(tilt)?' · '+Math.round(tilt)+'° tilt':'');
 if(status.textContent!==label)status.textContent=label;
}
function releaseDrag(){
 const pointer=down;down=null;turn.classList.remove('held');
 if(pointer){try{if(turn.hasPointerCapture(pointer.id))turn.releasePointerCapture(pointer.id)}catch{}}
}
function stopMove(){
 cancelAnimationFrame(moveId);moveId=0;cancelAnimationFrame(spinId);spinId=0;
 clearTimeout(fullTimer);
}
function drawSoon(){
 if(moveId)return;
 moveId=requestAnimationFrame(()=>{moveId=0;setLabels();request(true)});
}
function reset(){
 stopMove();releaseDrag();revision++;yaw=tilt=0;cutting=false;depth.value=42;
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
section.addEventListener('click',()=>{
 stopMove();cutting=!cutting;revision++;
 setLabels();request(true);settle();
});
depth.addEventListener('input',()=>{drawSoon();settle()});
elevation.addEventListener('input',()=>{tilt=+elevation.value;drawSoon();settle()});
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
 if(!broken&&!fig.closest('[hidden]'))inspect.focus({preventScroll:true});
 if(hasMoved())settle();
});
window.addEventListener('resize',()=>{if(hasMoved()&&!down)settle()});
window.addEventListener('pagehide',()=>{releaseDrag();releaseWorker();started=false;send=null;active=waiting=null;stopMove()});
window.addEventListener('pageshow',e=>{if(e.persisted&&hasMoved())settle()});
setLabels();
})();
