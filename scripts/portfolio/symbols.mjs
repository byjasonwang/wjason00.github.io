import assert from 'node:assert/strict';
const paths={
 exchange:'M2 7h20l-4-4M22 17H2l4 4',
 out:'M4 20L20 4M5 4H20V19',down:'M12 3V21M4 13L12 21 20 13',right:'M3 12H21M13 4L21 12 13 20',up:'M12 21V3M4 11L12 3 20 11',
 turn:'M7.5 5.5C3.8 6.5 1.6 8.1 1.6 10.6c0 3.6 5.5 5.7 11.2 5.7 5.5 0 9.6-2.1 9.6-5.3 0-2.7-2.7-4.7-7.5-5.5M8.5 12l4.5 4.3-4.5 4',
 cut:'M6.4 17.7c-2.1-.8-3.8-2.3-4.5-3.9C.25 9.5 4.1 4.6 10 4c3-.3 5.2.1 7.7 1.2M18.7 7.5c2.5 1.5 3.6 3.7 3.5 5.9-.25 3.1-3.15 5.9-7.9 6.5-2.7.3-4.5-.1-6-.6M17.2 1.5 5.9 22.5M17.4 11.3l-4.7 5.5m6.6-3.8-3 3.5',
 expand:'M3.5 9V3.5H9M15 3.5h5.5V9M20.5 15v5.5H15M9 20.5H3.5V15',close:'M4.6 4.6 19.4 19.4M19.4 4.6 4.6 19.4',back:'M3 4v6h6M3 10a9.1 9.1 0 1 1 1.4 7.2',
 horizon:'M1 15h22M4.3 18.5h15.4M8 22h8M5.6 12a6.4 6.4 0 1 1 12.8 0M1 7.4l1.9.95M5.4 2l1.25 1.8M12 .89v2M18.6 2l-1.25 1.8M23 7.4l-1.9.95',
 paper:'M4.5 1.7h10.1l5.1 5.2v15.4H4.5ZM14.5 2v5.1h4.7M8 11h8M8 14.5h8M8 18h5.2',
 file:'M3 3h18v18H3ZM3 8h18M8 8v13M3 14.5h18',tick:'M4 12.5l5.3 5.3L20 6.6',
 source:'M8 6l-6 6 6 6m8-12 6 6-6 6M13 4l-2 16',
 plot:'M4 3v17h17M7 15l4-5 3 3 7-8',chev:'M5 8l7 7 7-7'
};
const icon=n=>{assert.ok(paths[n],n);return '<svg viewBox="0 0 24 24" class="ico '+(["turn","close"].includes(n)?n+"-icon":n)+'" aria-hidden="true"><path d="'+paths[n]+'"/></svg>'};
const mark='<svg aria-hidden="true" viewBox="0 0 50 50" fill="none" stroke="currentColor" stroke-width="1.25"><g transform="translate(25 25)">'+Array.from({length:9},(_,i)=>'<ellipse rx="8.2" ry="22.4" transform="rotate('+20*i+')"/>').join('')+'<circle r="3.2" fill="currentColor"/></g></svg>';
const ticks=Array.from({length:63},(_,i)=>{const a=(i*2.1+78)*Math.PI/180,delta=(i%5?5:10);const pt=r=>[(325+(319+r)*Math.cos(a)).toFixed(2),(267+(218+r)*Math.sin(a)).toFixed(2)].join(' ');return '<path class="'+(i%10?'stops':'marked')+'" d="M'+pt(3)+'L'+pt(delta+2)+'"/>'}).join('');
const units=Array.from({length:51},(_,i)=>'<path d="M'+(i*10)+' 0v'+(i%10===0?100:i%5===0?22:11)+'M'+(i*10)+' 100v-'+(i%5===0?22:11)+'"/>').join('');
function radialPattern(key){
 const kind=['a','b','c'].indexOf(key);assert(kind>=0);
 let lines='';
 for(let j=0;j<9;j++){
  const u=j/9;
  const colour=kind===0?'currentColor':kind===1?'var(--clay)':'#425b60';
  lines+='<ellipse cx="0" cy="0" rx="'+(11+kind*3.5)+'" ry="'+(35-1.3*kind)+'" stroke="'+colour+'" transform="rotate('+(u*180)+')"/>';
 }
 const shape=['<circle r="6"/>','<path d="M-8 6 0-8 8 6Z"/>','<rect x="-6" y="-6" width="12" height="12"/>'][kind];
 return '<svg viewBox="0 0 84 84" aria-hidden="true"><g transform="translate(42 42)" stroke-width="1.2" fill="none">'+lines+'<g fill="currentColor">'+shape+'</g></g></svg>';
}
export {mark,ticks,units,radialPattern,icon,paths};

Object.assign(paths,{
  moon:'M20.6 15.3A9.6 9.6 0 0 1 8.7 3.4a9.5 9.5 0 1 0 11.9 11.9ZM17 2v6m-3-3h6',
  sun:'M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2M17.4 12a5.4 5.4 0 1 1-10.8 0 5.4 5.4 0 1 1 10.8 0',
  horizon:'M6.4 17.4h11.5a4.65 4.65 0 1 0-.7-9.23A6.5 6.5 0 0 0 4.75 10.5a3.55 3.55 0 0 0 1.65 6.9ZM7 20.8h9.6',
  left:'M21 12H3M11 4L3 12l8 8', play:'M6 3v18l14-9Z',pause:'M7 3v18M17 3v18',
  plus:'M3 12h18M12 3v18', check:'M3 13l6 6L21 5', next:'M7 4l9 8-9 8'
});
