(()=>{
 const buttons=[...document.querySelectorAll('[data-pattern]')];
 const out=document.querySelector('.pattern-study .outcome');
 const shapes=['circle','triangle','square'];
 const samples=[[2,0,2],[1,1,0],[0,2,1],[0,1,0],[2,2,2],[1,2,1]];
 const ids={missing:['—','—','—'],default:['0','1','2'],custom:['40','53','61']};
 const reset=document.querySelector('#first-draw');
 let mode='missing',step=0;
 function render(){
  const draw=samples[step],values=ids[mode],counts=shapes.map((_,i)=>draw.filter(v=>v===i).length);
  const caption=draw.map(i=>shapes[i]).join(', ');
  document.querySelector('#draw-text').textContent=caption[0].toUpperCase()+caption.slice(1);
  buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.pattern===mode)));
  document.querySelectorAll('.patterns b').forEach((b,i)=>{
    b.textContent=values[i];b.parentElement.dataset.picks=counts[i];
  });
  out.querySelector('b').textContent=mode==='missing'?'Missing':draw.map(i=>values[i]).join(', ');
  const which=counts.findIndex(n=>n>1);
  let message=which===-1?'Each pattern appears once in this draw.':'The '+shapes[which]+' keeps index '+values[which]+'. It appears '+(counts[which]===2?'twice.':'three times.');
  if(mode==='missing')message='The default index is gone. Resampling can fail without it.';
  if(mode==='custom')message='Supplied IDs take precedence. '+message;
  out.querySelector('span').textContent=message;
  out.classList.toggle('valid',mode!=='missing');
  reset.hidden=step===0;
 }
 buttons.forEach(b=>b.addEventListener('click',()=>{mode=b.dataset.pattern;render()}));
 document.querySelector('#redraw').addEventListener('click',()=>{step=(step+1)%samples.length;render()});
 reset.addEventListener('click',()=>{step=0;render();document.querySelector('#redraw').focus({preventScroll:true})});
 document.querySelector('#draws').hidden=false;
 document.querySelector('#rsa .ends').hidden=false;
 render();
})();
