import assert from 'node:assert/strict';
// The signed 16-bit coordinates and triangle indices are identical to the ones used by the worker.
export function sections(bytes,meta){
const vertices=new Int16Array(bytes.buffer,bytes.byteOffset,meta.count*4);
const index=new Uint16Array(bytes.buffer,bytes.byteOffset+meta.count*8,meta.faceCount*3);
const coord=(i,k)=>vertices[4*i+k],depth=i=>coord(i,2);
let front=-Infinity,back=Infinity;
for(let i=0;i<meta.count;i++){front=Math.max(front,depth(i));back=Math.min(back,depth(i))}
const unit=480/55060,n=x=>+x.toFixed(2);
function slice(percent){
 const z=front-(front-back)*percent/100;
 const plane=Number.isInteger(z)?z+.0000001:z;
 const graph=new Map(),points=new Map();
 function crossing(a,b){
  if(a>b)return crossing(b,a);
  const id=a*65536+b;
  if(!points.has(id)){
   const t=(plane-depth(a))/(depth(b)-depth(a));
   assert(t>=0&&t<=1);
   points.set(id,[0,1].map(k=>n(unit*(coord(a,k)*(1-t)+coord(b,k)*t))));
   graph.set(id,[]);
  }
  return id;
 }
 for(let i=0;i<index.length;i+=3){
  const a=index[i],b=index[i+1],c=index[i+2];
  const x=depth(a)>plane,y=depth(b)>plane,w=depth(c)>plane;
  if(x===y&&y===w)continue;
  const pair=[];
  if(x!==y)pair.push(crossing(a,b));
  if(y!==w)pair.push(crossing(b,c));
  if(w!==x)pair.push(crossing(c,a));
  assert.equal(pair.length,2);
  const [u,v]=pair;
  graph.get(u).push(v);graph.get(v).push(u);
 }
 const seen=new Set(),loops=[];
 for(const [id,neighbours] of graph){
  assert.equal(neighbours.length,2,'Open section');
  if(seen.has(id))continue;
  const loop=[];
  let cur=id,prev=-1;
  do{
   assert(!seen.has(cur));
   seen.add(cur);loop.push(points.get(cur));
   const [p,q]=graph.get(cur);
   prev===p?[prev,cur]=[cur,q]:[prev,cur]=[cur,p];
  }while(cur!==id);
  assert(loop.length>2);
  loops.push(loop);
 }
 assert.equal(seen.size,graph.size);assert(loops.length);
 const d=loops.map(path=>'M'+path.map(pt=>pt.join(',')).join(' ')+'Z').join('');
 return {percent,loops,d,count:seen.size};
}

 const panels=Array.from({length:9},(_,i)=>slice((i+1)*10));
 const paths=panels.reverse().map(({percent,d})=>{
  return '<path data-plane="'+percent+'" '+(percent===50?'class="chosen" ':'')+'d="'+d+'"/>';
 }).join('');
 return {panels:paths};
}
