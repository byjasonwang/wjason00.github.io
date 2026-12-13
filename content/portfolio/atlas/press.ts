// Orthographic rasteriser for a closed, indexed surface. No heap allocations within a frame.
// WebAssembly pages 0-1 belong to the compiler. Vertices start on page 2, indices on 10.
// The z buffer has a guard band. The auxiliary byte holds ray parity in section mode
// or edge coverage for the nearest visible face in wireframe mode.
const V:usize=2<<16, I:usize=10<<16, P:usize=22<<16, D:usize=36<<16;
const NUM:i32=64984, NF:i32=129960;
const EMPTY:f32=-5000.0;
@inline function sat(a:f32):f32{return min<f32>(1,max<f32>(0,a))}
@inline function f(x:i32):f32{return <f32>x}
@inline function z(i:i32):f32{return load<f32>(D+(<usize>i<<2))}
@inline function ink(a:f32,t:f32,w:f32):f32{return sat(.5+(t-abs(a-nearest<f32>(a)))*w)}
@inline function horizon(a:f32,b:f32,d:f32):f32{const q=max<f32>(0,a-b);return q/(d+q)}
@inline function color(r:f32,g:f32,b:f32,a:f32):u32{
 return u32(r)|(u32(g)<<8)|(u32(b)<<16)|(u32(min<f32>(255,a*255+.5))<<24);
}
@inline function sampleLine(i:i32,h:f32,step:i32,d1:i32,d2:i32,d3:i32):f32{
 const near=horizon(z(i+step*d1),h,f(d1));
 const mid=horizon(z(i+step*d2),h,f(d2));
 const far=horizon(z(i+step*d3),h,f(d3));
 return max<f32>(near,max<f32>(mid,far));
}
@inline function edge(i:i32,h:f32,off:i32,t:f32):f32{return sat((h-z(i+off)-t)*.125)}
@inline function spread(k:u32):f32{
 k=(k ^ (k>>16))*0x7feb352d;
 k=(k ^ (k>>15))*0x846ca68b;
 return f(<i32>((k^(k>>16))&65535))/65536.0;
}
// Build with AssemblyScript 0.28.8: asc press.ts -O3 --runtime stub --noAssert --initialMemory 40 -o press.wasm
export function compose(w:i32,h:i32,yaw:f32,pitch:f32,slice:f32,style:i32,fast:i32,wire:i32,full:i32,focusX:f32,focusY:f32,span:f32):usize{
 if(w<128||h<128||w>2048||h>2048)return 0;
 // All distances in this function use square display pixels.
 const pad=max<i32>(10,w/20+3),stride=w+2*pad,area=stride*(h+2*pad);
 const mask:usize=D+4*area;
 const image:usize=(mask+area+15)&~15;
 const size= <i32>((image+4*w*h+65535)>>16);
 if(size>memory.size()){if(memory.grow(size-memory.size())<0)return 0}
 memory.fill(mask,0,area);
 memory.fill(image,0,4*w*h);
 for(let a=0;a<area;a++)store<f32>(D+(a<<2),EMPTY);
 const sn=Mathf.sin(yaw),cs=Mathf.cos(yaw),st=Mathf.sin(pitch),ct=Mathf.cos(pitch);
 let x0:f32=1e8,x1:f32=-1e8,y0:f32=1e8,y1:f32=-1e8,back:f32=1e8,front:f32=-1e8;
 for(let a=0;a<NUM;a++){
  const i=V+(a<<3),j=P+a*12;
  const u=<f32>load<i16>(i),v=<f32>load<i16>(i+2),d=<f32>load<i16>(i+4);
  const x=u*cs+d*sn,r=d*cs-u*sn,y=v*ct-r*st,t=r*ct+v*st;
  store<f32>(j,x);store<f32>(j+4,y);store<f32>(j+8,t);
  x0=min<f32>(x0,x);x1=max<f32>(x1,x);y0=min<f32>(y0,y);y1=max<f32>(y1,y);
  back=min<f32>(back,t);front=max<f32>(front,t);
 }
 // Orbit about the same point. Never zoom into a smaller silhouette.
 const safeX=max<f32>(27530,max<f32>(-x0,x1));
 const safeY=max<f32>(-y0,y1);
 // A detail uses the full view's projection, then crops in display space.
 const detail=full>0;
 const refW=detail?full:w,refH=detail?<i32>Mathf.round(.835*f(full)):h;
 const zoom:f32=detail?f(w)/(span*f(refW)):1;
 const scale=min<f32>(f(refW-12)/(2*safeX),f(refH-12)/(2*safeY))*zoom;
 const midx:f32=f(w)*.5+(detail?(.5-focusX)*f(refW)*zoom:0);
 const midy:f32=f(h)*.5+(detail?(.5-focusY)*f(refH)*zoom:0);
 const plane=(front-back)*scale*(1-slice);
 for(let a=0;a<NUM;a++){
  const i=P+12*a;
  store<f32>(i,midx+load<f32>(i)*scale);
  store<f32>(i+4,midy+load<f32>(i+4)*scale);
  store<f32>(i+8,(load<f32>(i+8)-back)*scale);
 }
 const cut=slice>0,mesh=wire!=0&&!cut;
 const halfWidth=detail?f(w)/320:max<f32>(.24,f(w)/2750);
 // Use pixel centres with a tiny nonsymmetric bias for an unambiguous shared edge.
 for(let a=0;a<NF;a++){
  const k=I+6*a, i=P+12*load<u16>(k),j=P+12*load<u16>(k+2),l=P+12*load<u16>(k+4);
  const x=load<f32>(i),y=load<f32>(i+4),h0=load<f32>(i+8);
  const xb=load<f32>(j),yb=load<f32>(j+4),xc=load<f32>(l),yc=load<f32>(l+4);
  const dx=xb-x,dy=yb-y,ex=xc-x,ey=yc-y;
  const den=dx*ey-dy*ex;
  if(abs(den)<.000001)continue;
  const ax=max<i32>(0,<i32>Mathf.ceil(min<f32>(x,min<f32>(xb,xc))-.5017));
  const ay=max<i32>(0,<i32>Mathf.ceil(min<f32>(y,min<f32>(yb,yc))-.4983));
  const bx=min<i32>(w-1,<i32>Mathf.floor(max<f32>(x,max<f32>(xb,xc))-.5017));
  const by=min<i32>(h-1,<i32>Mathf.floor(max<f32>(y,max<f32>(yb,yc))-.4983));
  if(ax>bx||ay>by)continue;
  const dz=load<f32>(j+8)-h0,ez=load<f32>(l+8)-h0;
  const du=ey/den,dv=-dy/den,ux=ex/den,vx=dx/den,sx=f(ax)+.5017-x;
  // A barycentric coordinate times its altitude is the distance to that edge
  // in screen pixels. Compute the three altitudes just once per visible triangle.
  let hu:f32=0,hv:f32=0,hw:f32=0;
  if(mesh){
   const area2=abs(den),fx=ex-dx,fy=ey-dy;
   hu=area2/Mathf.sqrt(ex*ex+ey*ey);
   hv=area2/Mathf.sqrt(dx*dx+dy*dy);
   hw=area2/Mathf.sqrt(fx*fx+fy*fy);
  }
  for(let b=ay;b<=by;b++){
   const sy=f(b)+.4983-y;
   let u:f32=sx*du-sy*ux,v:f32=sx*dv+sy*vx;
   let id=(pad+b)*stride+pad+ax;
   for(let c=ax;c<=bx;c++){
    if(u>=0&&v>=0&&u+v<1){
     const t=h0+u*dz+v*ez;
     if(cut&&t>plane)store<u8>(mask+id,load<u8>(mask+id)^1);
     else if(t>z(id)){
      store<f32>(D+(id<<2),t);
      if(mesh){
       const distance=min<f32>(u*hu,min<f32>(v*hv,(1-u-v)*hw));
       store<u8>(mask+id,<u8>(255*sat(halfWidth+.5-distance)+.5));
      }
     }
    }
    u+=du;v+=dv;id++;
   }
  }
 }
 // A hatch follows the object. Fold lighting, silhouettes and crevice shadows follow the camera.
 const factor:f32=f(w)/1400,period:f32=1/(scale*55060)*1400;
 const a1=max<i32>(1,<i32>(<f32>9*factor)),a2=max<i32>(3,<i32>(<f32>26*factor)),a3=max<i32>(6,<i32>(<f32>57*factor));
 const quality=fast==0;
 const delta=quality?2:1,lightK:f32=quality?.25:.5,edgeK:f32=quality?5:3;
 const radiusK:f32=1.0; // Same object-space ink frequency at both resolutions.
 const diff:f32=radiusK*7.6;
 for(let b=0;b<h;b++){
  for(let a=0;a<w;a++){
   const id=(b+pad)*stride+(a+pad),t=z(id);
   const pos=image+4*(b*w+a);
   if(cut&&load<u8>(mask+id)!=0){
    const isEdge=!(load<u8>(mask+id+1)&&load<u8>(mask+id-1)&&load<u8>(mask+id+stride)&&load<u8>(mask+id-stride));
    const hatch=ink((f(a)+f(b)*.64)/max<f32>(3.5,8*factor),.154,max<f32>(3.5,7*factor));
    const s:f32=isEdge?1:.77*hatch;
    store<u32>(pos,style==1?color(250-16*s,191-88*s,108-60*s,1):color(238-92*s,133-85*s,83-50*s,1));
    continue;
   }
   if(t<0)continue;
   const sharp=max<f32>(max<f32>(edge(id,t,1,edgeK),edge(id,t,-1,edgeK)),max<f32>(edge(id,t,stride,edgeK),edge(id,t,-stride,edgeK)));
   const groove=(max<f32>(max<f32>(z(id+1),z(id-1)),max<f32>(z(id+stride),z(id-stride)))-t>2*edgeK);
   const dx=(z(id+delta)-z(id-delta))*lightK;
   const dy=(z(id+stride*delta)-z(id-stride*delta))*lightK;
   const norm:f32=1/Mathf.sqrt(1+dx*dx+dy*dy);
   const light=sat((dx*.38+dy*.58+.72)*norm);
   let block=sampleLine(id,t,1,a1,a2,a3)+sampleLine(id,t,-1,a1,a2,a3)+sampleLine(id,t,stride,a1,a2,a3)+sampleLine(id,t,-stride,a1,a2,a3);
   if(quality){
    block+=sampleLine(id,t,stride+1,a1,a2,a3)+sampleLine(id,t,-stride+1,a1,a2,a3)+sampleLine(id,t,stride-1,a1,a2,a3)+sampleLine(id,t,-stride-1,a1,a2,a3);
   }
   const shade=sat(.037+.483*(1-light)+.14*(1-norm)+.68*block*(quality?.125:.25)+(groove?.4:0.0));
   if(mesh){
    // The same horizon and silhouette as the engraving give depth to the linework.
    const stroke=f(load<u8>(mask+id))/255;
    const k=sat(max<f32>(sharp,stroke*.87+shade*(.19+.5*shade)+(groove?.42:0)));
    store<u32>(pos,style==1?color(251-240*k,240-207*k,210-154*k,1):color(21,55,77,k));
    continue;
   }
   const px=(f(a)-midx)*period,py=(f(b)-midy)*period,pz=(t+back*scale)*period;
   const rz=pz*ct-py*st;
   const u=px*cs-rz*sn+700,v=py*ct+pz*st+580,r=rz*cs+px*sn+752;
   const c1=(v-.29*u+.38*r+11*Mathf.sin(u*.009+v*.004)+2.3*Mathf.sin(.014*r))/diff;
   const c2=(u+.5*v-.29*r+13*Mathf.sin(v*.011-u*.003))/(radiusK*8.6);
   let stroke=ink(c1,max<f32>(.037,shade*.53-.014),6.5*factor*radiusK);
   if(shade>.24)stroke=max<f32>(stroke,ink(c2,max<f32>(-.11,shade*.72-.266),7.1*factor*radiusK));
   const speck=spread(u32(<i32>u)*73856093 ^ u32(<i32>v)*19349663 ^ u32(<i32>r)*83492791);
   let amount=max<f32>(stroke,max<f32>(shade*.11,speck<max<f32>(0,shade-.18)*.21?.5:0));
   if(!quality)amount=.7*amount+.3*shade;
   let alpha=sat(max<f32>(max<f32>(sharp*.98,groove?.88:0),amount)*(.909+.091*speck)+shade*.07);
   if(style==1){
    // Navy linework on warm, opaque ivory. Preserve the contour against sky and cloud.
    const k=alpha*.95;
    store<u32>(pos,color(251-240*k,240-207*k,210-154*k,1));
   }else if(style==2){
    store<u32>(pos,color(255,244,218,sat(.13+.87*(1-alpha))));
   }else{
    store<u32>(pos,color(43,32,23,alpha));
   }
  }
 }
 return image;
}
