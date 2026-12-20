// The engraved portrait on the About page.
const n=x=>String(Math.round(100*x)/100);
const ring=(r,a)=>[n(r*Math.sin(a)),n(-r*Math.cos(a))].join(' ');
const series=(count,draw)=>Array.from({length:count},(_,i)=>draw(i,i/count*Math.PI*2)).join('');
const circle=(r,color='currentColor',w='1')=>'<circle r="'+r+'" fill="none" stroke="'+color+'" stroke-width="'+w+'"/>';
const shape=g=>'<svg aria-hidden="true" viewBox="-161 -158 322 316" fill="none">'+g+'</svg>';
const polar=(r1,r2,a,w=1,c='currentColor')=>'<path d="M'+ring(r1,a)+'L'+ring(r2,a)+'" stroke-width="'+w+'" stroke="'+c+'"/>';
export function marks(){
 return {portrait:'<div class="field-sun"></div><img class="ink-only" src="{{asset:rose.png}}" width="688" height="577" alt="dHCP week-36 white matter in a second engraved view."><img class="sky-only" src="{{asset:profile.png}}" width="960" height="802" alt="Oblique engraving of week-36 white matter from the dHCP atlas.">'+shape(circle(156)+circle(122,'currentColor','.66')+series(120,(i,a)=>polar(i%5?149:143,155,a,i%5?.7:1.6)))};
}
