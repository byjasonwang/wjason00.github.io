(() => {
  const $=s=>document.querySelector(s);
  const atlas=$('#engraving'),bed=$('#press-bed'),canvas=$('#impression');
  const parts=Array.from(bed.querySelectorAll('[data-plane]'));
  const controls=Array.from(atlas.querySelectorAll('[data-proof]'));
  const flat=$('.stack'),input=$('#part'),out=$('[for=part]:is(output)'),note=$('#print-explainer');
  const ctx=canvas.getContext?.('2d');
  const cut=$('[data-proof=cut]');
  const allowed=ctx&&window.WebAssembly&&window.Worker&&window.DecompressionStream;
  let worker,current,pending;
  function stopWorker(){
    worker?.terminate();worker=null;
    if(current){clearTimeout(current.timer);current.reject()}
    current=null;
    if(pending){pending.reject();pending=null}
  }
  function flush(){
    if(current||!pending)return;
    current=pending;pending=null;
    try{
      if(!worker){
        worker=new Worker('/assets/reading/press-worker.js');
        worker.onerror=e=>{e.preventDefault();stopWorker()};
        worker.onmessageerror=stopWorker;
        worker.onmessage=({data})=>{
          if(!data||!current||data.id!==current.job.id){stopWorker();return}
          clearTimeout(current.timer);current.resolve(data);current=null;flush();
        };
      }
      current.timer=setTimeout(stopWorker,12000);
      worker.postMessage(current.job);
    }catch{stopWorker()}
  }
  function draw(job){
    return new Promise((resolve,reject)=>{
      if(pending)pending.reject();
      pending={job,resolve,reject};flush();
    });
  }
  window.addEventListener('pagehide',()=>{generation++;stopWorker()});
  window.addEventListener('pageshow',e=>{if(e.persisted)update()});
  let stage='stack',generation=0,lastStamp='';
  cut.hidden=!allowed;
  function update(){
    const number=Number(input.value);
    const key=++generation;
    out.value=number+'%';
    input.setAttribute('aria-valuetext',number+' percent from the front');
    for(const button of controls)button.setAttribute('aria-pressed',String(button.dataset.proof===stage));
    for(const part of parts)part.classList.toggle('chosen',Number(part.dataset.plane)===number);
    bed.dataset.display=stage;
    flat.setAttribute('aria-label',(stage==='stack'?'Nine parallel sections. Highlighted section':'Outline of the section')+' at '+number+' percent of the depth.');
    note.textContent=stage==='stack'?'Nine parallel cuts through the same surface, spread apart. The nearest section is on the left.':stage==='single'?'The lines trace the edges of the cut. The plane is parallel to the screen in the opening view.':'Hatching marks where the plane meets the model. The folds behind it are still visible.';
    if(stage!=='cut'){
      bed.removeAttribute('aria-busy');flat.removeAttribute('hidden');canvas.hidden=true;
      return;
    }
    const style=document.documentElement.dataset.light==='night'?1:0;
    const size=Math.max(450,Math.min(1380,Math.round(bed.clientWidth*Math.max(1.55,devicePixelRatio||1))));
    const stamp=[number,style,size].join(':');
    function show(){
      canvas.setAttribute('aria-label','Cutaway of the engraved surface at '+number+' percent depth, with the intersection hatched.');
      flat.setAttribute('hidden','');canvas.hidden=false;bed.removeAttribute('aria-busy');
    }
    if(stamp===lastStamp){show();return}
    bed.setAttribute('aria-busy','true');
    requestAnimationFrame(async()=>{
      if(generation!==key)return;
      try{
        const r=await draw({id:key,width:size,yaw:0,tilt:0,style,depth:number/100,layers:[2],quick:false});
        if(generation!==key)return;
        canvas.width=r.width;canvas.height=r.height;
        ctx.putImageData(new ImageData(new Uint8ClampedArray(r.pixels[0]),r.width,r.height),0,0);
        lastStamp=stamp;canvas.dataset.depth=String(number);show();
      }catch{
        if(generation!==key)return;
        cut.hidden=true;stage='single';bed.removeAttribute('aria-busy');update();
        note.textContent='The cutaway needs WebAssembly. The original section outlines are available here.';
        if(!atlas.hidden)$('[data-proof=single]').focus({preventScroll:true});
      }
    });
  }
  $('.press-controls').hidden=false;
  input.addEventListener('input',update);
  for(const control of controls)control.addEventListener('click',()=>{stage=control.dataset.proof;update()});
  const refresh=()=>{if(!atlas.hidden&&stage==='cut')update()};
  document.addEventListener('appearance',refresh);
  document.addEventListener('leafchange',refresh);
  window.addEventListener('resize',refresh);
  update();
})();
