// An imaginary view across the Thames. Paths and architectural details are
// drawn here, independently of the event, the venue or any photograph.
const n=v=>Math.round(v*10)/10;
const range=(size,fn)=>Array.from({length:size},(_,i)=>fn(i)).join('');
const path=(d,fill='currentColor',extras='')=>'<path d="'+d+'" fill="'+fill+'" '+extras+'/>';
const lines=(d,width,stroke,opacity=1)=>'<path d="'+d+'" fill="none" stroke="'+stroke+'" stroke-width="'+width+'" opacity="'+opacity+'"/>';
const fill=(d,colour,opacity)=>path(d,colour,opacity?'opacity="'+opacity+'"':'');
const group=(s,body)=>'<g '+s+'>'+body+'</g>';
const at=(x,y,body,scale=1)=>group('transform="translate('+x+' '+y+') scale('+scale+')"',body);
const circle=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>';
const rectangle=(x,y,w,h)=>'M'+n(x)+' '+n(y)+'h'+n(w)+'v'+n(h)+'h-'+n(w)+'Z';
const light='var(--water)',near='var(--pier)',far='var(--distance)',gold='var(--lamps)',mid='var(--dome)';
function church(){
 const arch='M-6 0V-19Q0-31 6-19V0Z';
 const tower=fill('M-18 125V54H-20V50H-15V33H-18V30L-10 25Q-10 11-3 9V4H-1V-7H1V4H3V9Q10 11 10 25L18 30V33H15V50H20V54H18V125Z',mid)
 +lines('M-15 53H15M-16 56H16M-13 32H13M-15 92H16M-9 24H9M0 35V47M-10 35V47M10 35V47',1.4,light,.68)
 +at(0,87,fill(arch,light,.7))+lines('M-13 60V88M12 60V88M-10 60V88M9 60V88',1.6,light,.76);
 let ribs='',cornice='',pillars='',windows='';
 for(let i=-9;i<=9;i++){
   const x=Math.sin(i*Math.PI/19);
   ribs+='M'+n(10*x)+' 41C'+n(30*x)+' 49 '+n(65*x)+' 70 '+n(64*x)+' 112';
   const a=n(68*x);
   cornice+='M'+a+' 116v6';
   pillars+='M'+a+' 135v41';
   if(i%2===0)windows+='M'+a+' 148v22';
 }
 return fill('M-190 264V200H-125L-121 191H-95V184H-76V180H-71V131H-76V126H-68V113H-67C-66 76-43 50-12 39V33H-10V17H-12V13H-7Q-7 7-3 7V2H3V7Q7 7 7 13H12V17H10V33H12V39C43 50 66 76 67 113H68V126H76V131H71V180H76V184H95V191H127V200H180V264Z',mid)
 +fill('M-66 112C-66 75-38 48-11 41C-35 57-45 82-44 112Z',light,.37)
 +lines(ribs,1.65,light,.62)+lines(cornice,1.2,light,.87)+lines(pillars,2.1,light,.65)
 +lines(windows,2.5,near,.75)+lines('M-8 16H8M-10 34H10M-11 39H11M-5 20v11M0 20v11M5 20v11M-65 111H65M-66 114H66M-68 124H68M-75 130H75M-70 133H70M-70 177H70M-75 181H75M-95 188H95M-108 194H110',1.2,light,.83)
 +lines('M0 5V-15M-6-9H6',2.2,mid)+circle(0,0,3,gold)
 +at(-128,97,tower,.92)+at(-174,104,tower,.85)
 +fill('M-207 233V205H-210V202L-153 181L-98 202V205H-101V238M77 242V203L108 184L139 203V242',mid)
 +lines('M-206 202H-100M-195 199L-153 184L-111 199M-201 206H-106M86 203H130',1.4,light,.6)
 +lines(range(10,i=>'M'+(-198+i*10)+' 208v28'),3,light,.53)
 +lines(range(16,i=>'M'+(-82+i*10)+' 202v23'),2.4,light,.39);
}
function blocks(rand,y,bounds,base,colour,density){
 let shape='',windows='',sills='',bright='',x=-40;
 while(x<1450){
  const w=12+Math.floor(rand()*bounds),z=Math.floor(y-rand()*density);
  shape+=rectangle(x,z,w,base-z);
  if(rand()<.58){
   const chimney=x+Math.floor(rand()*(w-7));
   shape+=rectangle(chimney,z-7,5,8)+rectangle(chimney-1,z-8,7,2);
   if(rand()<.48)shape+=rectangle(chimney+8,z-14,3,16);
  }
  if(rand()<.29)shape+='M'+x+' '+z+'l'+Math.floor(w/2)+' -8L'+(x+w)+' '+z+'Z';
  if(rand()<.39)sills+='M'+x+' '+(z+3)+'h'+w;
  for(let u=x+4;u<x+w-2;u+=7){
   for(let v=z+7;v<base-5;v+=9) {
    const q=rand();if(q<.34)continue;
    if(q>.95)bright+=rectangle(u,v,2.3,4);else windows+='M'+u+' '+v+'v4';
   }
  }
  x+=w-(rand()<.2?4:0);
 }
 return fill(shape,colour)+lines(sills,1.1,light,.53)+lines(windows,2,light,.27)+fill(bright,gold);
}
function bridge(){
 let shadow='',ribs='',deck='',piers='',lights='';
 for(let i=0;i<6;i++){
  const x=-75+i*285;
  shadow+='M'+x+' 430v-49h285v49h-10Q'+(x+260)+' 391 '+(x+142)+' 391Q'+(x+28)+' 391 '+(x+10)+' 430Z';
  ribs+='M'+(x+12)+' 418Q'+(x+70)+' 376 '+(x+218)+' 392Q'+(x+267)+' 399 '+(x+275)+' 416';
  for(let j=0;j<3;j++){
    const xx=x+95*j;
    lights+='M'+xx+' 380v-18m-3 0h6l-1-5h-4Z';
    deck+=rectangle(xx-1,355,2,4);
  }
  piers+='M'+(x-25)+' 391h50v7h-6l4 39h-46l4-39h-6Z';
 }
 return fill(shadow+piers,near)+lines(ribs,1.1,light,.72)+lines('M0 386H1440M0 389H1440',1,light,.73)
 +lines('M0 382H1440M0 376H1440',1.25,near)+lines(range(289,i=>'M'+(i*5)+' 376v6'),.9,near,.96)
 +lines(lights,1.45,near)+fill(deck,gold)+lines(range(6,i=>'M'+(-95+i*285)+' 397h40m-35 5-3 30'),1.1,light,.69);
}
export function panorama(){
 let seed=33887;const r=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296;
 let ripples='',glints='',stacks='',solarLines='',birds='';
 for(let i=0;i<520;i++){
  const x=r()*1440,y=397+108*r(),a=n(2+r()**2*51);
  ripples+='M'+n(x)+' '+n(y)+'l'+a+' '+n(r()-.5);
 }
 for(let i=0;i<75;i++){
  const y=r()*98,x=930+(r()-.5)*(110+y*1.3);
  glints+='M'+n(x)+' '+n(y+402)+'h'+n(r()*36+3);
 }
 for(let i=0;i<6;i++)for(let k=0;k<36;k++){
  const x=-75+i*285;
  stacks+='M'+n(x-28+r()*38)+' '+n(435+r()*53)+'h'+n(2+r()*38);
 }
 for(let i=0;i<44;i++){
  const y=1+i*2.95,x=Math.sqrt(132**2-y*y);
  solarLines+='M'+n(946-x)+' '+n(221+y)+'h'+n(x*2);
 }
 for(const [x,y,k] of [[740,109,.84],[772,123,.67],[801,91,1],[838,107,.48],[782,151,.43]]){
  birds+=at(x,y,fill('M-15-3Q-4-5 0 2Q5-6 13-8Q4-4 0 6Q-4 0-15-3Z',mid),k);
 }
 const spire='M-12 125V67H-14V62H-10L-9 48H-6L0 3L6 48H9L10 62H14V67H12V125Z';
 const skyline=blocks(r,347,42,380,far,33)
 +at(298,294,fill(spire,far),.56)+at(750,246,fill(spire,far),1.21)
 +at(1385,156,fill(spire,mid)+lines('M-10 65H10M0 5V-2M-3 0H3M-6 73V91M0 73V91M6 73V91',1.25,light,.65),1.56)
 +at(1095,105,church(),1.12)
 +blocks(r,370,56,402,mid,40);
 const boat=fill('M0 0H139L125 12H14ZM21 0V-14H108L118-8V0M50-13V-20H79L82-13M58-18V-26H65V-18',near)
 +lines('M67-14V-38M66-35L99-15M6 3H131',1,near)+lines(range(10,i=>'M'+(25+i*8)+' -9h5'),3.5,gold);
 return '<svg class="river" viewBox="0 0 1440 504" preserveAspectRatio="none" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">'
 +circle(946,221,132,'var(--orb)')+lines(solarLines,1.12,'var(--water)',.53)+birds+skyline
 +fill(rectangle(0,399,1440,105),light)+lines(ripples,1.1,mid,.43)+lines(stacks,1.4,near,.46)+lines(glints,1.8,'var(--orb)',.94)+bridge()
 +at(419,458,boat,1.15)+lines('M414 478h159M444 481h119M452 486h55',1.2,near,.6)+'</svg>';
}
