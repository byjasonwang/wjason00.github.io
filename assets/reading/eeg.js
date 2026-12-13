(()=>{
'use strict';
const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s));
const plot=$('#original');
let opener;
for (const link of all('#plot,#plot-wide'))link.addEventListener('click',e=>{
 if(!plot.showModal||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return;
 if(plot.querySelector('img').complete&&!plot.querySelector('img').naturalWidth)return;
 e.preventDefault();opener=link;plot.showModal();
});
const viewport=$('#plot-viewport'),zoom=$('#zoom-plot');
function framePoints(){
 if(!plot.open||!viewport.classList.contains('enlarged'))return;
 // The labels in the original 1720 × 980 team figure straddle these coordinates.
 viewport.scrollLeft=viewport.scrollWidth*.525-viewport.clientWidth/2;
 viewport.scrollTop=viewport.scrollHeight*.41-viewport.clientHeight/2;
}
function zoomFigure(enlarged){
 viewport.classList.toggle('enlarged',enlarged);
 zoom.querySelector('span').textContent=enlarged?'Show whole plot':'Enlarge scores';
 if(enlarged){
  viewport.tabIndex=0;framePoints();
  viewport.focus({preventScroll:true});
 }else{
  viewport.removeAttribute('tabindex');viewport.scrollLeft=viewport.scrollTop=0;
 }
}
zoom.addEventListener('click',()=>zoomFigure(!viewport.classList.contains('enlarged')));
window.addEventListener('resize',framePoints);
plot.addEventListener('close',()=>{zoomFigure(false);if(opener&&!opener.closest('[hidden]'))opener.focus({preventScroll:true})});
const range=$('#window'),early=$('#early'),late=$('#late'),rail=$('#rail');
const seconds=v=>(v/100).toFixed(2).replace(/0+$/,'').replace(/\.$/,'');
function time(t){
 t=Math.max(350,Math.min(425,Math.round(t)));
 const first=t===350,last=t===425,known=first||last;
 range.value=t;
 rail.style.setProperty('--shift',((t-350)/250*100)+'%');
 early.setAttribute('aria-pressed',String(first));late.setAttribute('aria-pressed',String(last));
 $('#score').textContent=known?(first?early:late).closest('.measured').querySelector('strong').textContent:'—';
 $('.denom').hidden=!known;
 $('#score-note').textContent=known?'correct':'No score shown';
 $('#times').textContent=seconds(t-100)+' to '+seconds(t)+' s';
 $('#overlap').textContent=first?'The window ends at the assumed start of feedback.':'It could include up to '+seconds(t-350)+' s of feedback.';
 range.setAttribute('aria-valuetext',seconds(t-100)+' to '+seconds(t)+' seconds. '+(known?$('#score').textContent+' correct decisions out of 120.':'No score shown.')+' '+$('#overlap').textContent);
}
early.addEventListener('click',()=>time(350));late.addEventListener('click',()=>time(425));
range.addEventListener('input',()=>time(+range.value));
early.hidden=late.hidden=$('.time-guide').hidden=$('.result').hidden=false;
time(350);
let drag=null;
const railTime=x=>{const r=rail.getBoundingClientRect();return (x-r.left)/r.width*250+200};
range.addEventListener('pointerdown',e=>{
 if(e.button!==0||e.isPrimary===false||drag)return;
 e.preventDefault();range.focus({preventScroll:true});
 const t=railTime(e.clientX),end=+range.value;
 const inside=t>=end-100&&t<=end;
 drag={id:e.pointerId,offset:inside?end-t:50};
 if(!inside)time(t+50);
 try{range.setPointerCapture(e.pointerId)}catch{}
});
range.addEventListener('pointermove',e=>{if(drag&&e.pointerId===drag.id)time(railTime(e.clientX)+drag.offset)});
for(const k of ['pointerup','pointercancel','lostpointercapture'])range.addEventListener(k,e=>{if(drag?.id===e.pointerId)drag=null});
})();
