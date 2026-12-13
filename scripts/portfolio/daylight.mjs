// Two ink illustrations. Identity is carried by the silhouette, independent of ink.
const group=(index,max,art)=>'<g transform="rotate('+(index*360/max)+')">'+art+'</g>';
const loop=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const svg=art=>'<svg viewBox="-128 -128 256 256" aria-hidden="true" focusable="false" fill="currentColor">'+art+'</svg>';
export const solar=svg(
 loop(24,i=>group(i,24,'<path d="M-5 70Q0 103 0 124Q1.2 95 5 70Z"/><path transform="rotate(7.5)" d="M-2 70L0 104 2 70Z"/>'))+
 '<circle r="65.6"/><circle r="61.5" fill="none" stroke="var(--paper)" stroke-width="1.2"/>'+
 loop(13,i=>{
  const y=-20+i*6,dx=Math.sqrt(59**2-y**2).toFixed(1),t=(.7+i*.29).toFixed(1);
  return '<path d="M-'+dx+' '+y+'H'+dx+'" fill="none" stroke="var(--paper)" stroke-width="'+t+'"/>';
 })
);
export const stellar=svg(
 loop(8,i=>group(i,8,
  '<path d="M0 0L-21 46C-9 50 -5 74 0 '+(i%2?'100':'124')+'C4 78 8 54 21 46Z"/>'+
  '<path d="M0 25V'+(i%2?85:105)+'L6 42Z" fill="var(--paper)"/>'+
  '<path d="M0 0L-21 46Q-3 53 0 36Q5 52 21 46Z"/>'+
  '<path transform="rotate(22.5)" d="M-1.5 57L0 86 1.5 57Z"/><circle transform="rotate(22.5)" cx="0" cy="96" r="2.5"/>'))+
 '<circle r="45"/>'+loop(8,i=>group(i,8,'<path d="M0 18V'+(i%2?75:92)+'L4.4 40Z" fill="var(--paper)"/>'))+
 '<circle r="15" fill="var(--paper)"/><circle r="11"/>'
);
