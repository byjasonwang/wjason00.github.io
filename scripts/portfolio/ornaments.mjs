// Decorative prints only. No photographic material or scientific labels.
const rng=seed=>()=>{seed=Math.imul(1664525,seed)+1013904223|0;return(seed>>>0)/4294967296};
const n=v=>(+v.toFixed(2)).toString();
export function moon(){
 const r=rng(19);
 let d='';
 // Hatching bends with the outer limb. The lunar seas are decorative washes.
 for(let k=-49;k<50;k++){
   const y=k*2,x=Math.sqrt(10000-y*y);
   d+='<path d="M'+n(-x)+' '+y+'q'+n(x)+' '+n(y*.13)+' '+n(2*x)+' 0"/>';
 }
 let m='';
 for(let k=0;k<137;k++){
  const x=197*r()-98.5,y=197*r()-98.5;
  if(x*x+y*y>9350)continue;
  const a=r()**5*5+.32;
  m+='<circle cx="'+n(x)+'" cy="'+n(y)+'" r="'+n(a)+'" opacity="'+n(.11+.24*r())+'"/>';
 }
 return '<svg class="moon" viewBox="-100 -100 200 200" aria-hidden="true"><defs><radialGradient id="limb" cx="72%" cy="27%" r="77%"><stop stop-color="#fff8d9"/><stop offset=".58" stop-color="#f8e7be"/><stop offset="1" stop-color="#d49a64"/></radialGradient></defs><circle r="100" fill="url(#limb)"/><g fill="#9f764e">'+m+'<path opacity=".15" d="M-75-31Q-79-53-64-58T-48-69Q-33-78-28-59T-3-47Q19-57 19-42T46-34Q63-13 18-17T-24 1Q-35 28-59-1T-75-31M46-67Q59-79 70-57T52-48Q35-52 46-67"/></g><g stroke="#8a6247" stroke-width=".47" fill="none" opacity=".29" transform="rotate(-21)">'+d+'</g></svg>';
}

export function idlines(){
 function bundle(name,start,end){
  let s='<g class="'+name+'">';
  for(let i=-6;i<=6;i++){
    const a=+(i*1.2).toFixed(1);
    s+='<path d="M72 '+(start+a)+' C176 '+(start+a*2.7)+' 220 '+(end-a*2.7)+' 331 '+(end+a)+'"/>';
  }
  return s+'</g>';
 }
 return bundle('first',23,23)+bundle('double',23,75)+bundle('second',75,75);
}
