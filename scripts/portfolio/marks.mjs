// Three original marginal prints for the index. The clock points at 3.50 and
// 4.25 in an eight-second trial. It carries no signal or estimated scores.
const n=x=>String(Math.round(100*x)/100);
const ring=(r,a)=>[n(r*Math.sin(a)),n(-r*Math.cos(a))].join(' ');
const series=(count,draw)=>Array.from({length:count},(_,i)=>draw(i,i/count*Math.PI*2)).join('');
const circle=(r,color='currentColor',w='1')=>'<circle r="'+r+'" fill="none" stroke="'+color+'" stroke-width="'+w+'"/>';
const shape=g=>'<svg aria-hidden="true" viewBox="-161 -158 322 316" fill="none">'+g+'</svg>';
const polar=(r1,r2,a,w=1,c='currentColor')=>'<path d="M'+ring(r1,a)+'L'+ring(r2,a)+'" stroke-width="'+w+'" stroke="'+c+'"/>';
const turn=(t)=>Math.PI*t/4;
function clock(){
 const accent='var(--clay)';
 let s=circle(151)+circle(148)+circle(130)+circle(116,accent,'.8');
 s+='<g transform="translate(-31 -32)">'+series(62,(i,a)=>'<ellipse rx="15" ry="35" transform="rotate('+n(180*i/62)+')" stroke="'+accent+'" stroke-width=".56"/>')+'</g>';
 s+=series(176,(i,a)=>polar(i%22===0?126:i%11===0?132:138,148,a,i%11===0?1.8:.85));
 s+='<g fill="currentColor" font-size="19" text-anchor="middle" class="clock-ticks">'+series(8,(i,a)=>'<text transform="translate('+ring(103,a)+')" y="6">'+i+'</text>')+'</g>';
 s+='<path fill="'+accent+'" fill-opacity=".18" d="M0 0 L'+ring(90,turn(2.5))+' A90 90 0 0 1 '+ring(90,turn(3.5))+' Z"/>';
 s+=series(47,(i)=>polar(53,87,turn(3.25+i/46),1,accent));
 s+=polar(-33,130,turn(3.50),1.85)+polar(-33,133,turn(4.25),2.2,accent);
 s+='<circle r="8" fill="var(--paper)" stroke="currentColor" stroke-width="1.5"/><circle r="3" fill="'+accent+'"/>';
 s+='<text x="-14" y="36" font-size="14" text-anchor="end" fill="currentColor" class="clock-unit">seconds</text>';
 return shape(s);
}
function twin(){
 return shape('<g transform="rotate(-28)">'+[-1,1].map(sign=>'<g transform="translate('+sign*52+' 0)" stroke="'+(sign===1?'var(--clay)':'currentColor')+'" stroke-width=".92">'+series(39,(i,a)=>'<ellipse rx="'+n(64+17*Math.cos(a))+'" ry="'+n(116+12*Math.sin(a))+'" transform="rotate('+n(24*Math.sin(a))+')"/>')+'</g>').join('')+'</g>');
}
function rose(){
 return shape(series(42,(i,a)=>'<ellipse transform="rotate('+n(360*i/42)+')" cx="'+n(74+14*Math.cos(3*a))+'" cy="0" rx="66" ry="37" stroke-width="1.05" stroke="'+(i%3?'currentColor':'var(--clay)')+'"/>')+'<rect x="-12" y="-12" width="24" height="24" fill="var(--clay)"/>');
}
export function marks(){
 return {dial:clock(),twins:twin(),rosette:rose(),
 portrait:'<div class="field-sun"></div><img class="ink-only" src="{{asset:rose.png}}" width="688" height="577" alt="dHCP week-36 white matter in a second engraved view."><img class="sky-only" src="{{asset:profile.png}}" width="960" height="802" alt="Oblique engraving of week-36 white matter from the dHCP atlas.">'+shape(circle(156)+circle(122,'currentColor','.66')+series(120,(i,a)=>polar(i%5?149:143,155,a,i%5?.7:1.6)))};
}
