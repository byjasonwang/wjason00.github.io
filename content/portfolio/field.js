(()=>{
 const bytes=Uint8Array.from(atob('__GRID__'),c=>c.charCodeAt(0));
 const grid=new DataView(bytes.buffer);
 const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s));
 const x=$('#cell-x'),y=$('#cell-y');
 const format=n=>n!==0&&n<.001?'<0.001':Number(n.toPrecision(3)).toString();
 function point(cx,cy){
  x.value=Math.max(1,Math.min(96,Math.round(cx)));
  y.value=Math.max(1,Math.min(144,Math.round(cy)));
  const a=+x.value,b=+y.value;
  $('output[for=cell-x]').value=a;$('output[for=cell-y]').value=b;
  for(const mark of all('.pick-point')){
   mark.style.left=(a-.5)/96*100+'%';mark.style.top=(b-.5)/144*100+'%';mark.hidden=false;
  }
  const i=((b-1)*96+a-1)*9;
  const fate=grid.getUint8(i),shh=grid.getFloat32(i+1,true),bmp=grid.getFloat32(i+5,true);
  const name=['Outside tissue','Dorsal','Dorsal','Intermediate','Ventral','Ventral'][fate];
  $('#area-name').textContent=name;
  $('#cell-signals').textContent=fate?'BMP '+format(bmp)+' · SHH '+format(shh)+'  (model units)':'No region assigned. Signal values omitted.';
  for(const button of all('[data-row]'))button.setAttribute('aria-pressed',String(a===19&&b===+button.dataset.row));
 }
 for(const input of [x,y])input.addEventListener('input',()=>point(+x.value,+y.value));
 for(const button of all('[data-row]'))button.addEventListener('click',()=>point(19,+button.dataset.row));
 let owner=null;
 for(const plate of all('.tissue-map')){
  function sample(e){
   const p=plate.getBoundingClientRect();
   point(1+Math.floor((e.clientX-p.left)*96/p.width),1+Math.floor((e.clientY-p.top)*144/p.height));
  }
  plate.addEventListener('pointerdown',e=>{
   if(e.button!==0||owner!==null||e.isPrimary===false)return;
   owner=e.pointerId;
   try{plate.setPointerCapture(owner)}catch{}
   sample(e);
  });
  plate.addEventListener('pointermove',e=>{if(e.pointerId===owner)sample(e)});
  for(const name of ['pointerup','pointercancel','lostpointercapture'])plate.addEventListener(name,e=>{if(e.pointerId===owner)owner=null});
 }
 $('.probe').hidden=false;point(+x.value,+y.value);
})();
