(()=>{
const all=s=>Array.from(document.querySelectorAll(s));
for(const d of all('dialog')){
 d.querySelector('.close').addEventListener('click',()=>d.close());
 d.addEventListener('click',e=>{
  if(e.target!==d||d.id==='studio')return;
  const r=d.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();
 });
}
})();
