(() => {
  const reel=document.querySelector('#reel'), notes=document.querySelector('#film-status');
  const points=[...document.querySelectorAll('[data-seek]')];
  // At 30 fps a completed seek can resolve to the adjacent frame boundary.
  const closeTo=stamp=>Math.abs(reel.currentTime-stamp)<.04;
  let target=null,attempts=0;
  function reflect(){
    for(const button of points)button.setAttribute('aria-pressed',String(!button.disabled&&reel.paused&&!reel.seeking&&closeTo(Number(button.dataset.seek))));
  }
  function unavailable(){
    target=null;
    document.querySelector('#seek-help').hidden=true;
    notes.textContent='Playback is unavailable here. The three stills show the exported shot.';
    for(const button of points){button.disabled=true;button.removeAttribute('aria-pressed')}
  }
  function seek(){
    if(target===null||reel.seeking||reel.readyState<reel.HAVE_CURRENT_DATA)return;
    if(closeTo(target)){
      target=null;notes.textContent='';reflect();return;
    }
    // Some decoders first seek to the opening keyframe. Recheck after seeked,
    // bound the retries and never override a subsequent manual play action.
    if(attempts++>=3){
      target=null;notes.textContent='This player couldn’t reach that frame. Use the film controls or the stills below.';return;
    }
    try{reel.currentTime=target}catch{unavailable()}
  }
  if(reel.canPlayType?.('video/mp4')&&!reel.error){
    document.querySelector('#seek-help').hidden=false;
    for(const type of ['pause','play','seeking','seeked','timeupdate'])reel.addEventListener(type,reflect);
    for(const type of ['loadeddata','canplay','seeked'])reel.addEventListener(type,seek);
    reel.addEventListener('play',()=>{target=null;notes.textContent=''});
    reel.addEventListener('error',unavailable,{once:true});
    points.forEach(button=>{
      button.disabled=false;
      button.addEventListener('click',()=>{
        target=Number(button.dataset.seek);attempts=0;notes.textContent='';
        reel.pause();
        if(reel.readyState<reel.HAVE_CURRENT_DATA&&reel.networkState!==reel.NETWORK_LOADING){
          reel.preload='auto';reel.load();
        }
        seek();reflect();
      });
    });
    reflect();
  }else unavailable();
  const input=document.querySelector('#wipe'),plate=document.querySelector('.shoe-prints');
  const ends=document.querySelectorAll('[data-wipe]');
  const update=()=>{
    const n=Number(input.value);
    plate.style.setProperty('--divide',n+'%');
    input.setAttribute('aria-valuetext',n===100?'Original only':n===0?'Flexed copy only':n+'% original on the left, '+(100-n)+'% flexed on the right');
    for(const b of ends)b.setAttribute('aria-pressed',String(b.dataset.wipe===input.value));
    plate.querySelector('i').hidden=n===0||n===100;
  };
  if(!window.CSS?.supports('clip-path','inset(0)'))return;
  plate.classList.add('comparing');
  input.hidden=false;
  document.querySelector('#shoe-help span').hidden=false;
  let active=null;
  function slide(e){
    const b=plate.getBoundingClientRect();
    input.value=Math.round(Math.max(0,Math.min(1,(e.clientX-b.left)/b.width))*100);update();
  }
  input.addEventListener('pointerdown',e=>{
    if(active!==null||e.isPrimary===false||e.button!==0){e.preventDefault();return}
    e.preventDefault();active=e.pointerId;input.focus({preventScroll:true});
    try{input.setPointerCapture(active)}catch{}
    slide(e);
  });
  input.addEventListener('pointermove',e=>{if(active===e.pointerId)slide(e)});
  for(const type of ['pointerup','pointercancel','lostpointercapture'])input.addEventListener(type,e=>{if(e.pointerId===active)active=null});
  window.addEventListener('blur',()=>{active=null});
  document.querySelector('.shoe-controls').hidden=false;
  input.addEventListener('input',update);
  for(const b of ends)b.addEventListener('click',()=>{input.value=b.dataset.wipe;update()});
  update();
})();
