// Ordinary links keep navigation, native scroll restoration and deep links intact.
(() => {
  const root=document.documentElement;
  const links=[...document.querySelectorAll('a[href^="/"]')].map(a=>[a,new URL(a.href)])
    .filter(([,url])=>url.origin===location.origin&&/^\/(?:(?:work|about|sources|blog|research|writing)\/(?:[\w-]+\/)?)?$/.test(url.pathname));
  function carry(){
    const {air,preference,carry}=root.dataset;
    for(const [a,url] of links){
      if(carry==='yes')url.searchParams.set('view',air+'-'+preference);
      else url.searchParams.delete('view');
      a.href=url.pathname+url.search+url.hash;
    }
    const current=new URL(location.href);
    if(current.searchParams.has('view')){
      current.searchParams.set('view',air+'-'+preference);
      try{history.replaceState(history.state,'',current)}catch{}
    }
  }
  document.addEventListener('appearance',carry);
  carry();

  // Earlier single-page links still refer to the detailed research account.
  const LEGACY_IDS = new Set([
    'compare-input', 'contact-title', 'demo-dialog-title',
    'experience', 'experience-title', 'fly-circuit', 'fly-network-caption',
    'fly-preview', 'fly-replay-caption', 'fly-replay-title', 'fly-strength-study',
    'fly-study-details', 'fly-timing-title', 'fly-title', 'fly-visuals', 'g27',
    'g27-account', 'g27-marked-title', 'g27-montage', 'g27-selector-title',
    'g27-timing', 'gallery-signals-title', 'intro-title', 'model-morpher',
    'model-morpher-title', 'morphbrain', 'morphbrain-demo', 'morphbrain-notes',
    'morphbrain-synthetic-study', 'morphbrain-title', 'morpher-project-limit',
    'morphliner', 'morphliner-project-limit', 'morphliner-title', 'opening-morpher',
    'opening-morpher-limit', 'preview-fly', 'preview-model-morpher',
    'preview-morphbrain', 'preview-morphliner', 'projects-title', 'select-fly',
    'select-model-morpher', 'select-morphbrain', 'select-morphliner',
    'selected-work', 'selected-work-title',
    'supervised-title', 'supervised-work',
  ]);
  const goToBookmark=()=>{
    if(root.dataset.leaf!=='home')return;
    let id;
    try{id=decodeURIComponent(location.hash.slice(1))}catch{return}
    if(LEGACY_IDS.has(id)){location.replace('/work.html#'+encodeURIComponent(id));return}
    const link=document.getElementById(id);
    if(link?.matches('a.bookmark,#work-g27,#work-model-morpher'))location.replace(link.href);
  };
  goToBookmark();
  window.addEventListener('hashchange',goToBookmark);
  document.querySelector('.up').addEventListener('click',event=>{
    if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    event.preventDefault();
    window.scrollTo({top:0,behavior:'instant'});
    document.querySelector('.signature').focus({preventScroll:true});
  });

  const videos=Array.from(document.querySelectorAll('video'));
  if(videos.length){
    const pauseAll=()=>videos.forEach(v=>v.pause());
    window.addEventListener('pagehide',pauseAll);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseAll()});
    const observer=window.IntersectionObserver&&new IntersectionObserver(entries=>{
      for(const entry of entries)if(!entry.isIntersecting)entry.target.pause();
    });
    for(const v of videos){
      observer?.observe(v);
      v.addEventListener('play',()=>{
        for(const other of videos)if(other!==v)other.pause();
        const box=v.getBoundingClientRect();
        if(document.hidden||box.bottom<=0||box.top>=innerHeight)v.pause();
      });
    }
  }
  root.classList.add('ready');
  document.dispatchEvent(new CustomEvent('leafchange',{detail:root.dataset.leaf}));
})();
