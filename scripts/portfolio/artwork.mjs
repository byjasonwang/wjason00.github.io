import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {readFileSync} from 'node:fs';
import {sections} from './sections.mjs';

export const read=f=>readFileSync(new URL('../../'+f,import.meta.url));
export const source=f=>read('content/portfolio/'+f).toString('utf8').replace(/\r\n?/g,'\n');
export const digest=b=>createHash('sha256').update(b).digest('hex');

export function atlas() {
  const meta=JSON.parse(source('atlas/source.json'));
  const kernel=read('content/portfolio/atlas/press.wasm');
  const packed=read('content/portfolio/atlas/surface.gz');
  const geometry=gunzipSync(packed);
  assert.equal(digest(read(meta.source)),meta.sha256,'Source atlas changed');
  assert.equal(digest(kernel),meta.rendererSha256,'Renderer changed');
  assert.equal(digest(geometry),meta.geometrySha256,'Surface changed');
  assert.equal(geometry.byteLength,meta.count*8+meta.faceCount*6);
  const transforms=Array.from({length:9},(_,i)=>{
    const step=i-4;
    return '.stack [data-plane="'+(i+1)*10+'"]{--matrix:matrix(.58,.21,0,.85,'+
      (350+50*step)+','+(245-16*step)+')}';
  }).join('\n');
  const worker=source('atlas/worker.js')+
    "\nconst atlasKernel='"+kernel.toString('base64')+"';\nconst atlasSurface='"+packed.toString('base64')+"';\n";
  return {...sections(geometry,meta),transforms,worker};
}

export function styles(transforms,flyStyles) {
  const base='/assets/reading/';
  const faces=[['DM','dm-sans','normal'],['News','newsreader','normal'],['News','newsreader','italic']]
    .map(([family,file,style])=>'@font-face{font-family:'+family+';font-weight:100 1000;font-style:'+style+
        ';src:url("'+base+file+'-'+style+'.woff2") format("woff2");font-display:swap}');
  const sheets=['cover','reading','daylight','motion','appearance','pages','studies','shelf','notes',
    'research','plates','reader','finish','public'];
  return [':root{--cloud-image:url("clouds.webp");--star-image:url("stars.svg")}',...faces,
    ...sheets.map(name=>source('styles/'+name+'.css')),transforms,flyStyles,''].join('\n');
}
