(() => {
  const $=s=>document.querySelector(s);
  const set=value=>{
    if(value==='night'||value==='day'){
      document.documentElement.classList.add('changing-light');
      clearTimeout(release);
      release=setTimeout(()=>document.documentElement.classList.remove('changing-light'),630);
    }
    document.dispatchEvent(new CustomEvent('choose-light',{detail:value}));
  };
  let release;
  const {dataset}=document.documentElement;
  function reflect(announce){
    const sky=dataset.air==='sky', night=dataset.light==='night';
    const device=dataset.preference==='device';
    const labels=[
      ['#air',sky?'Paper':'Sky',sky?'switch to paper':'switch to the clouded sky'],
      ['#light',night?'Day':'Night',night?'switch to day colours':'switch to night colours']
    ];
    for(const [target,label,explain] of labels){
      const node=$(target);
      node.setAttribute('aria-label',label+', '+explain);
      node.title=label+' · '+explain;
    }
    $('#device').hidden=device;
    const colour=getComputedStyle(document.documentElement).getPropertyValue('--paper').trim();
    if(colour) $('meta[name=theme-color]').content=colour;
    if(announce)$('#light-status').textContent=(sky?'Sky':'Paper')+', '+dataset.light+' mode.'+(device?' Follows your device.':'');
  }
  $('#air').addEventListener('click',()=>set(dataset.air==='sky'?'paper':'sky'));
  $('#light').addEventListener('click',()=>set(dataset.light==='night'?'day':'night'));
  $('#device').addEventListener('click',()=>{
    set('device');
    $('.last-line a:last-of-type').focus({preventScroll:true});
  });
  document.addEventListener('appearance',()=>reflect(true));
  $('.lighting').hidden=false;
  reflect(false);
})();
