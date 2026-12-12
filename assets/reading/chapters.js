// Ordinary anchors stay accessible without scripts. On compact pages the
// index remains at hand without pushing seven links in front of the article.
(() => {
 const compact=window.matchMedia?.('(max-width:960px)');
 if(!compact)return;
 for(const room of document.querySelectorAll('.reading-room')){
  const page=room.closest('article'),bar=room.querySelector('aside'),nav=bar.querySelector('nav');
  const links=Array.from(nav.querySelectorAll('a[href^="#"]'));
  const chapters=links.map(link=>document.getElementById(link.hash.slice(1)));
  if(!links.length||chapters.some(c=>!c))continue;
  const button=document.createElement('button');
  button.className='chapter-toggle';button.type='button';
  nav.id=page.id+'-chapters';
  button.setAttribute('aria-controls',nav.id);
  button.innerHTML='<span>Contents</span><span></span>';
  const position=button.lastElementChild;
  bar.prepend(button);bar.classList.add('indexed');
  let open=false,queued=false,current=-2;
  function toggle(value){
    open=value&&compact.matches;
    button.hidden=!compact.matches;
    button.setAttribute('aria-expanded',String(open));
    nav.hidden=compact.matches&&!open;
  }
  function update(){
    queued=false;if(page.hidden)return;
    let found=-1;
    const line=Math.min(170,window.innerHeight*.27);
    for(let i=0;i<chapters.length;i++)if(chapters[i].getBoundingClientRect().top<=line)found=i;
    if(found===current)return;
    current=found;
    links.forEach((link,i)=>{
      if(i===current)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');
    });
    position.textContent=current<0?links.length+' sections':current+1+' of '+links.length;
  }
  function queue(){
    if(!queued&&!page.hidden){queued=true;requestAnimationFrame(update)}
  }
  button.addEventListener('click',()=>toggle(!open));
  nav.addEventListener('click',e=>{
    const anchor=e.target.closest('a');
    if(!anchor||!open||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    toggle(false);
    // Route handlers focus the chapter. For a direct file the browser
    // also needs a programmatic focus destination when the index closes.
    const section=chapters[links.indexOf(anchor)];
    if(section)section.tabIndex=-1;
  });
  bar.addEventListener('keydown',e=>{
    if(open&&e.key==='Escape'){e.preventDefault();toggle(false);button.focus({preventScroll:true})}
  });
  const closeOutside=e=>{if(open&&!bar.contains(e.target))toggle(false)};
  document.addEventListener('pointerdown',closeOutside);
  document.addEventListener('focusin',closeOutside);
  document.addEventListener('leafchange',()=>{toggle(false);queue()});
  compact.addEventListener?.('change',()=>{toggle(false);queue()});
  window.addEventListener('scroll',queue,{passive:true});
  window.addEventListener('resize',queue);
  document.fonts?.ready.then(queue);
  toggle(false);queue();
 }
})();
