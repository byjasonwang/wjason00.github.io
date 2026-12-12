(async () => {
  const $=s=>document.querySelector(s);
  const edge=$('#edge-t');
  function cross(){
    const t=Number(edge.value)/100,x=42+128*t;
    $('#edge-line').setAttribute('transform','translate(0 '+54*t+')');
    $('#edge-zero').setAttribute('cx',String(x));
    $('#edge-guide').setAttribute('transform','translate('+x+' 0)');
    $('#edge-weight').value=t.toFixed(2);
    const state='Distances '+Number((-2*t).toFixed(2))+' and +'+Number((4-2*t).toFixed(2))+'. Zero at position '+Number((1+2*t).toFixed(2))+'.';
    $('#edge-value').value=state.replace('-','−');
    edge.setAttribute('aria-valuetext','Blend weight '+t.toFixed(2));
    for(const b of document.querySelectorAll('[data-edge]'))b.setAttribute('aria-pressed',String(edge.value===b.dataset.edge));
  }
  edge.addEventListener('input',cross);
  for(const b of document.querySelectorAll('[data-edge]'))b.addEventListener('click',()=>{edge.value=b.dataset.edge;cross()});
  cross();$('.edge-figure').hidden=false;
  // Give only equations that need their own scroll area a keyboard stop.
  const article=$('#morpher');
  const formulas=()=>{
    if(article.hidden)return;
    for(const box of article.querySelectorAll('.formula')){
      if(box.scrollWidth>box.clientWidth+1){
        box.tabIndex=0;box.setAttribute('role','region');box.setAttribute('aria-label','Formula, scroll horizontally');
      }else for(const k of ['tabindex','role','aria-label'])box.removeAttribute(k);
    }
  };
  document.addEventListener('leafchange',formulas);
  document.fonts?.ready?.then(formulas);
  window.addEventListener('resize',formulas);
  formulas();
  const canvas=$('#mesh'),ctx=canvas.getContext?.('2d');
  let data;
  try{data=await import('/assets/model-morpher/morph-cloud-data.js')}catch{return}
  if(!ctx||!data?.frames||data.frames.length!==30)return;
  const {frames,metadata}=data,range=$('#mesh-weight'),places=[...document.querySelectorAll('[data-frame]')];
  const controls=$('.mesh-controls'),fallback=$('#cloud-print');
  const size=metadata.pointsPerFrame,limit=metadata.maxSampleRadius;
  if(!Number.isFinite(limit)||frames.some(frame=>frame.length!==3*size))return;
  const rad=Math.PI/180,clamp=x=>Math.max(-90,Math.min(90,x));
  let yaw=0,pitch=0,drag=null,scheduled=false;
  const samples=Array.from({length:size},()=>({x:0,y:0,depth:0}));
  function paint(){
    scheduled=false;
    if(article.hidden)return;
    const rect=$('.cloud-window').getBoundingClientRect();
    if(!rect.width||!rect.height)return;
    const ratio=Math.min(2.5,window.devicePixelRatio||1);
    const w=Math.round(rect.width*ratio),h=Math.round(rect.height*ratio);
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    const cs=getComputedStyle(document.documentElement);
    const ink=cs.getPropertyValue('--ink').trim();
    const pts=frames[Number(range.value)-1];
    const cy=Math.cos(yaw*rad),sy=Math.sin(yaw*rad),cp=Math.cos(pitch*rad),sp=Math.sin(pitch*rad);
    const unit=.473*Math.min(w,h)/limit;
    let i=0;
    for(const point of samples){
      const x=pts[i++],y=pts[i++],z=pts[i++],zz=z*cy-x*sy;
      point.x=w/2+(x*cy+z*sy)*unit;
      point.y=h/2-(y*cp-zz*sp)*unit;
      point.depth=(1+(y*sp+zz*cp)/limit)*.5;
    }
    samples.sort((a,b)=>a.depth-b.depth);
    ctx.clearRect(0,0,w,h);
    const radius=Math.max(.98*ratio,h/254);
    for(const p of samples){
      ctx.fillStyle=ink;
      ctx.globalAlpha=.16+.84*p.depth;
      ctx.beginPath();ctx.arc(p.x,p.y,radius*(.54+.76*p.depth),0,2*Math.PI);ctx.fill();
    }
    ctx.globalAlpha=1;
    canvas.dataset.angle=[yaw,pitch].join(',');
    canvas.dataset.frame=range.value;
    canvas.hidden=false;fallback.hidden=true;controls.hidden=false;
  }
  function redraw(){
    if(!scheduled){scheduled=true;requestAnimationFrame(paint)}
  }
  function select(){
    const f=Number(range.value),weight=Number(metadata.frames[f-1].t.toFixed(3));
    $('#mesh-value').value=f+' of '+frames.length+' · t = '+weight;
    range.setAttribute('aria-valuetext','Surface '+f+' of 30, blend weight '+weight);
    for(const b of places)b.setAttribute('aria-pressed',String(range.value===b.dataset.frame));
    redraw();
  }
  function view(y,p){
    yaw=(y%360+360)%360;pitch=clamp(p);
    canvas.setAttribute('aria-label','Rotate point cloud, '+Math.round(yaw)+' degrees, tilt '+Math.round(pitch)+' degrees');
    redraw();
  }
  range.addEventListener('input',select);
  places.forEach(b=>b.addEventListener('click',()=>{range.value=b.dataset.frame;select()}));
  $('[data-orbit=turn]').addEventListener('click',()=>view(yaw+30,pitch));
  $('[data-orbit=tilt]').addEventListener('click',()=>view(yaw,pitch>=89?-90:pitch+30));
  $('[data-orbit=start]').addEventListener('click',()=>view(0,0));
  canvas.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey)return;
    const d=e.shiftKey?2:10;
    const actions={Home:[0,0],ArrowLeft:[yaw-d,pitch],ArrowRight:[yaw+d,pitch],ArrowUp:[yaw,pitch+d],ArrowDown:[yaw,pitch-d]};
    if(Object.hasOwn(actions,e.key)){e.preventDefault();view(...actions[e.key])}
  });
  canvas.addEventListener('pointerdown',e=>{
    if(drag!==null||e.isPrimary===false||e.button!==0)return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,pitch};
    try{canvas.setPointerCapture(e.pointerId)}catch{}
  });
  canvas.addEventListener('pointermove',e=>{
    if(drag?.id!==e.pointerId)return;
    const scale=225/Math.max(1,canvas.clientWidth);
    view(drag.yaw+(e.clientX-drag.x)*scale,drag.pitch+(drag.y-e.clientY)*scale);
  });
  for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,e=>{if(drag?.id===e.pointerId)drag=null});
  window.addEventListener('blur',()=>{drag=null});
  document.addEventListener('appearance',redraw);
  document.addEventListener('leafchange',()=>{drag=null;if(!article.hidden)redraw()});
  if(window.ResizeObserver)new ResizeObserver(redraw).observe($('.cloud-window'));
  window.addEventListener('resize',redraw);
  select();
})();
