// Build the portfolio without network access or an installed dependency tree.
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {buildWriting} from './build-writing.mjs';
import {posts} from '../content/writing.mjs';
import {pages} from './portfolio/routes.mjs';
import {locations,metadata,escape,favicon,bookmarks,origin} from './portfolio/documents.mjs';
import {read,source,atlas,styles} from './portfolio/artwork.mjs';
import {mark,units,radialPattern,icon} from './portfolio/symbols.mjs';
import {solar,stellar} from './portfolio/daylight.mjs';
import {moon,idlines} from './portfolio/ornaments.mjs';
import {panorama} from './portfolio/london.mjs';
import {marks} from './portfolio/marks.mjs';
import {probePayload,eegContent,flyContent} from './portfolio/research.mjs';
import {article} from './portfolio/article.mjs';

const asset=JSON.parse(source('assets.json'));
const links=JSON.parse(source('links.json'));
const route=slug=>locations[slug].slice(1)+(slug==='missing'?'':'index.html');
const bySlug=new Map(pages.map(page=>[page.slug,page]));
const scripts={
  home:['atlas','close','essay'],g27:['eeg','close'],brainfm:['file'],rsa:['sample'],
  daylight:['essay'],fly:['fly'],morphbrain:['field'],morphliner:['film'],
  london:['chapters'],morpher:['mesh','chapters'],engraving:['proof']
};
const dialog={home:'studio',g27:'original'};
const overlays=new Map(Array.from(source('dialogs.html').matchAll(/<dialog id="([^"]+)"[\s\S]*?<\/dialog>/g),
  ([html,id])=>[id,html]));
const styleFile='assets/reading/site.css';

function licences(){
  return [
    ['Newsreader · SIL Open Font License','newsreader'],
    ['DM Sans · SIL Open Font License','dm-sans'],
    ['AssemblyScript · Apache 2.0','assemblyscript'],
    ['FlyBody · Apache 2.0','FlyBody-APACHE-2.0']
  ].map(([name,file])=>'<details class="fold"><summary>'+name+'</summary>'+
    '<pre class="legal" tabindex="0" role="region" aria-label="'+name+' licence">'+
    escape(read('licenses/'+file+'.txt').toString('utf8').replaceAll('\r\n','\n'))+'</pre></details>').join('\n');
}

function renderTemplate(s,values,depth=0){
  assert(depth<8,'Recursive template');
  return s.replace(/\{\{([a-z]+)(?::([-\w.]+))?\}\}/g,(_,name,key)=>{
    if(name==='next'){
      const next=bySlug.get(key);
      assert(next,'Unknown next page '+key);
      return '<nav class="continue page" aria-label="Continue"><a href="#'+key+'"><span class="lab">Read next</span><span>'+
        escape(next.label)+'</span><span class="round">'+icon('right')+'</span></a></nav>';
    }
    if(name==='icon')return icon(key).replace('ico sun"','ico sun-icon"').replace('ico moon"','ico moon-icon"');
    if(name==='pattern')return radialPattern(key).replaceAll('#425b60','var(--accent)');
    const value=name==='asset'?asset[key]:name==='url'?links[key]:values[name];
    assert.equal(typeof value,'string','Missing template input '+name+' '+(key||''));
    return value.includes('{{')?renderTemplate(value,values,depth+1):value;
  });
}

function contents({panels},fly){
  const london=posts.find(p=>'/blog/'+p.slug+'/'===locations.london);
  const meshes=posts.find(p=>'/blog/'+p.slug+'/'===locations.morpher);
  assert(london&&meshes,'Check the essay routes before changing their slugs');
  // Preserve discovery of later posts, including when their filenames sort differently.
  const additional=posts.filter(p=>p!==london&&p!==meshes).sort((a,b)=>b.date.localeCompare(a.date))
    .map(p=>'<a class="volume" href="/blog/'+p.slug+'/"><time datetime="'+p.date+'">'+p.date+
      '</time><div><h2>'+escape(p.title)+'</h2><p>'+escape(p.description)+'</p></div>'+icon('right')+'</a>').join('\n');
  return {
    mark,units,solar,stellar,moon:moon(),instrument:source('atlas.html'),bookmarks,
    byline:source('byline.html'),
    licences:licences(),predictions:source('predictions.html'),eeg:source('eeg.html'),filedemo:source('filedemo.html'),rsademo:source('rsademo.html'),
    panels,panorama:panorama(),...marks(),...eegContent(),...fly,idlines:idlines(),additional,
    dispatch:'<p class="overture">'+escape(london.intro)+'</p>'+london.body,
    ...article(meshes,source('crossing.html'))
  };
}

function renderPages(common){
  const shell=source('shell.html');
  const destinations=new Map();
  const entries=pages.map(page=>{
    const html=renderTemplate(source(page.slug+'.html'),common);
    for(const [,id] of html.matchAll(/\sid="([^"]+)"/g)){
      assert(!destinations.has(id),'Duplicate content anchor '+id);
      destinations.set(id,page.slug);
    }
    return {...page,html};
  });
  return entries.map(page=>{
    const {slug,section}=page;
    const modules=[...(scripts[slug]||[]),'appearance','reading'];
    const html=renderTemplate(shell,{
      ...common,...metadata(page),slug,section,title:escape(page.title),summary:escape(page.summary),
      leaves:'<article class="leaf" id="'+slug+'" data-group="'+section+'">\n'+page.html+'</article>',
      dialogs:dialog[slug]?overlays.get(dialog[slug]):'',
      scripts:modules.map(n=>'<script '+(n==='mesh'?'type="module" ':'')+'src="/assets/reading/'+n+'.js"></script>').join('\n')
    }).replace(/href="#([^"]+)"/g,(match,id)=>{
      if(Object.hasOwn(locations,id))return 'href="'+locations[id]+'"';
      const owner=destinations.get(id);
      if(owner && owner!==slug)return 'href="'+locations[owner]+'#'+id+'"';
      return match;
    }).replace(/data-section-link="([^"]+)"/g,(match,id)=>section===id
      ? match+' aria-current="'+(id===slug?'page':'location')+'"':match)
      // WebKit on Windows can skip links entirely. Zero keeps the source order.
      .replace(/<a\b(?=[^>]*\shref=)(?![^>]*\stabindex=)([^>]*)>/g,'<a$1 tabindex="0">');
    assert(!/\{\{|\sstyle=|\son\w+=/i.test(html),'Unexpanded template or inline style/event on '+slug);
    return [slug,html];
  });
}

export function buildPortfolio(sitemap,{sync=false}={}){
  const art=atlas(),fly=flyContent(),shell=new Set(['home','missing']);
  const files=buildWriting(sitemap);
  const additional=[];
  for(const [slug,html] of renderPages(contents(art,fly))){
    const file=route(slug);
    if(shell.has(slug)){
      const entry=new URL('../'+file,import.meta.url);
      if(sync)writeFileSync(entry,html);
      assert(read(file).toString('utf8').replace(/\r\n?/g,'\n')===html,
        'Refresh '+file+' with node scripts/build-portfolio.mjs --sync');
      continue;
    }
    const writing=['writing','london','morpher','mentorship'].includes(slug);
    assert.equal(files.has(file),writing,'Missing or conflicting route '+file);
    if(!writing)additional.push(locations[slug]);
    files.set(file,html);
  }
  const locationsXML=additional.map(p=>'  <url><loc>'+origin+p+'</loc></url>').join('\n');
  files.set('sitemap.xml',files.get('sitemap.xml').replace('</urlset>',locationsXML+'\n</urlset>'));
  files.set('assets/reading/atlas-source.json',source('atlas/source.json'));
  files.set(styleFile,styles(art.transforms,fly.flyStyles));
  files.set('assets/reading/press-worker.js',art.worker);
  files.set('assets/reading/field.js',source('field.js').replace('__GRID__',probePayload()));
  return files;
}

if(import.meta.main&&process.argv.includes('--sync')){
  buildPortfolio(read('sitemap.xml').toString('utf8'),{sync:true});
  writeFileSync(new URL('../favicon.svg',import.meta.url),favicon);
}
