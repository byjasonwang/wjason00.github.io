// This worker and its input are static files. Only an atlas interaction loads them.
// The assembly kernel is the compiled version of content/portfolio/atlas/press.ts.
'use strict';
const decode=text=>Uint8Array.from(atob(text),c=>c.charCodeAt(0));

// The space between hemispheres can pass under the marker when the atlas turns.
// Sample the centre, interior and rim of nearby patches in increasing distance.
function inspectPoint(buffer,width,height){
  const rgba=new Uint8Array(buffer),span=.086,cx=.526*width,cy=.694*height;
  const opaque=(x,y)=>rgba[4*(Math.round(y)*width+Math.round(x))+3]>0;
  const radius=width*span/2;
  const samples=[];
  for(const r of [.5*radius,radius])for(let i=0;i<20;i++){
    samples.push([r*Math.cos(i*Math.PI/10),r*Math.sin(i*Math.PI/10)]);
  }
  for(let ring=0;ring<=32;ring++){
    for(let i=0;i<16;i++){
      const x=cx+ring*width*.009*Math.cos(i*Math.PI/8),y=cy+ring*width*.009*Math.sin(i*Math.PI/8);
      if(y+radius>=height||!opaque(x,y))continue;
      if(samples.every(([a,b])=>opaque(x+a,y+b)))return {x:x/width,y:y/height,span};
    }
  }
  return {x:.526,y:.694,span};
}

async function loadRenderer(){
  const packed=new Blob([decode(atlasSurface)]).stream().pipeThrough(new DecompressionStream('gzip'));
  const [geometry,{instance}]=await Promise.all([
    new Response(packed).arrayBuffer(), WebAssembly.instantiate(decode(atlasKernel))
  ]);
  const {compose,memory}=instance.exports;
  const vertices=64984*8, indices=129960*6;
  if(geometry.byteLength!==vertices+indices)throw new Error('Incomplete surface');
  new Uint8Array(memory.buffer,2<<16,vertices).set(new Uint8Array(geometry,0,vertices));
  new Uint8Array(memory.buffer,10<<16,indices).set(new Uint8Array(geometry,vertices,indices));
  return ({id,width,yaw,tilt,depth,style,quick,layers})=>{
    const start=performance.now(),height=Math.round(width*.835);
    let focus;
    const draw=(w,h,layer,full=0)=>{
      const {x=0,y=0,span=1}=focus||{};
      const ptr=compose(w,h,yaw*Math.PI/180,tilt*Math.PI/180,
        layer===2?depth:0,style,quick?1:0,layer===1?1:0,full,x,y,span);
      if(!ptr)throw new Error('Unsupported render size');
      return memory.buffer.slice(ptr,ptr+4*w*h);
    };
    const pixels=layers.map(layer=>draw(width,height,layer));
    const inset=quick?144:424;
    if(layers.includes(1)){
      focus=inspectPoint(pixels[layers.indexOf(1)],width,height);
      pixels.push(draw(inset,inset,1,width));
    }
    return {id,width,height,pixels,focus,inset,ms:performance.now()-start};
  };
}
let renderer;
self.onmessage=async({data})=>{
  try{
    const draw=await (renderer??=loadRenderer());
    const result=draw(data);
    self.postMessage(result,result.pixels);
  }catch{
    self.postMessage(null);
  }
};
