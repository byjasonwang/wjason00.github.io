import fs from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const dir='../../assets/portfolio/';
const hash=x=>createHash('sha256').update(x).digest('hex');
const read=f=>fs.readFileSync(new URL(f,import.meta.url),'utf8').replaceAll('\r\n','\n');
const obj=f=>JSON.parse(read(f));
export function probePayload(){
 const reference=read(dir+'morphbrain-reference.json');
 const manifest=obj(dir+'morphbrain-feature.json');
 assert.equal(hash(reference),manifest.source.sha256);
 const {state}=JSON.parse(reference);
 const {width,height,tissueMask,shh,bmp,fates}=state;
 assert.deepEqual([width,height],[96,144]);
 for(const name of ['morphbrain-field.svg','morphbrain-regions.svg']){
   assert.equal(hash(read(dir+name).replaceAll('\r\n','\n')),manifest.standalone_panels[name].sha256);
 }
 // Preserve original float32 values for the tissue readouts. No interpolation.
 const raw=Buffer.alloc(width*height*9);
 for(let i=0;i<width*height;i++){
   assert.equal(!!tissueMask[i],fates[i]!==0);
   raw[i*9]=fates[i];
   if(!tissueMask[i])continue;
   for(const [offset,value] of [[1,shh[i]],[5,bmp[i]]]){
    assert(value>=0&&Number.isFinite(value));
    raw.writeFloatLE(value,i*9+offset);
    assert.equal(raw.readFloatLE(i*9+offset),value);
   }
 }
 return raw.toString('base64');
}
// G27 team presentation, slide 6. Only these two separately fitted windows
// appear in the comparison. The case study adds controls around the same rows.
export function eegContent(){
 const fit=(score,window,extent='')=>
   '<div class="measure-label"><div class="count"><strong>'+score+'</strong><span> / 120</span></div>'+window+' s</div>\n'+
   '<div class="track"><span class="interval">'+extent+'</span></div>';
 return {
   earlyfit:fit(82,'2.5–3.5'),
   latefit:fit(99,'3.25–4.25','<span class="extent">0.75 s<span class="sr"> of possible feedback</span></span>')
 };
}
export function flyContent(){
 const svg=read(dir+'fly-paired-comparison.svg');
 const data=[...svg.matchAll(/data-gain="([.\d]+)"\s+data-seed="(\d+)"\s+data-intact="(\d+)"\s+data-cut="(\d+)"/g)].map(m=>({gain:+m[1],seed:+m[2],intact:+m[3],cut:+m[4]}));

 assert.equal(data.length,15);
 const gains=[.8,1,1.2];
 const styles=[],preview=[];
 const body=data.map(({gain,seed,intact,cut})=>'<tr><td>'+gain.toFixed(1)+'</td><td>'+seed+'</td><td>'+intact+'</td><td>'+cut+'</td></tr>').join('');
 const charts=gains.map((gain,i)=>{
  const rows=data.filter(p=>p.gain===gain);
  assert.deepEqual(rows.map(p=>p.seed),[0,1,2,3,4]);
  let lines='',stack='';
  for(const {seed,intact,cut} of rows){
    assert(cut<intact&&cut>0&&intact<=80);
    styles.push('.link-pair[data-pair="'+i+'-'+seed+'"]{--a:'+cut*1.25+'%;--b:'+intact*1.25+'%}');
    const pair='<span class="link-pair" data-pair="'+i+'-'+seed+'">';
    lines+='<div class="pair-row"><span>'+seed+'</span><div class="pair-line">'+pair+'<b>'+cut+'</b><strong>'+intact+'</strong></span></div></div>';
    stack+='<div class="pair-line">'+pair+'</span></div>';
  }
  preview.push('<div class="gain-group"><span>'+gain.toFixed(1)+'×</span><div>'+stack+'</div></div>');
  return '<div class="spikes" data-pairs="'+i+'"><h3>Recurrent gain '+gain.toFixed(1)+'</h3><div aria-hidden="true"><div class="pair-axis"><span>Seed</span><div><span>0</span><span>20</span><span>40</span><span>60</span><span>80</span></div></div>'+lines+'</div><p class="sr">'+rows.map(p=>'Seed '+p.seed+', intact '+p.intact+', cut '+p.cut+'.').join(' ')+'</p></div>';
 }).join('');
 return {flyrows:body,flyplots:charts,flypreview:preview.join(''),flyStyles:styles.join('\n')};
}
