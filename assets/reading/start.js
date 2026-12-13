// Both choices apply before first paint. The older gallery shares the light setting.
(()=>{
  const root=document.documentElement;
  const system=window.matchMedia?.('(prefers-color-scheme: dark)');
  const view=new URLSearchParams(location.search).get('view')?.match(/^(paper|sky)-(device|day|night)$/);
  let air='paper',preference='device',store;
  function read(){
    try{
      store=window.localStorage;
      air=store.getItem('portfolio-background')==='sky'?'sky':'paper';
      const theme=store.getItem('portfolio-theme');
      preference=theme==='dark'?'night':theme==='light'?'day':'device';
    }catch{store=null}
  }
  function apply(remember=false){
    const light=preference==='device'?(system?.matches?'night':'day'):preference;
    Object.assign(root.dataset,{air,light,preference});
    if(remember&&store){
      try{
        store.setItem('portfolio-background',air);
        if(preference==='device')store.removeItem('portfolio-theme');
        else store.setItem('portfolio-theme',preference==='night'?'dark':'light');
      }catch{store=null}
    }
    root.dataset.carry=!store||view?'yes':'no';
    document.dispatchEvent(new CustomEvent('appearance',{detail:{air,light,preference}}));
  }
  system?.addEventListener?.('change',()=>{if(preference==='device')apply()});
  document.addEventListener('choose-light',e=>{
    const v=e.detail;
    if(v==='paper'||v==='sky')air=v;
    else if(['device','day','night'].includes(v))preference=v;
    else return;
    apply(true);
  });
  window.addEventListener('pageshow',e=>{
    if(e.persisted&&store){read();apply()}
  });
  read();
  if(view){air=view[1];preference=view[2]}
  apply(!!view);
})();
