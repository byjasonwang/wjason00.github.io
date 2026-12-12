// This worker and its input are static files. Only a turn or a section loads them.
// The assembly kernel is the compiled version of content/portfolio/atlas/press.ts.
'use strict';
const decode=text=>Uint8Array.from(atob(text),c=>c.charCodeAt(0));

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
  return ({id,width,yaw,tilt,cut,style,quick,revision})=>{
    const start=performance.now(),height=Math.round(width*.835);
    const ptr=compose(width,height,yaw*Math.PI/180,tilt*Math.PI/180,cut,style,quick?1:0);
    if(!ptr)throw new Error('Unsupported render size');
    const pixels=memory.buffer.slice(ptr,ptr+4*width*height);
    return {pixels,width,height,id,quick,style,revision,ms:performance.now()-start};
  };
}
let renderer;
self.onmessage=async({data})=>{
  try{
    const draw=await (renderer??=loadRenderer());
    const result=draw(data);
    self.postMessage(result,[result.pixels]);
  }catch{
    self.postMessage(null);
  }
};
