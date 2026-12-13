import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildPortfolio} from '../scripts/build-portfolio.mjs';
import {locations,origin} from '../scripts/portfolio/documents.mjs';
import {read,digest} from '../scripts/portfolio/artwork.mjs';
import {posts} from '../content/writing.mjs';

const text=f=>read(f).toString('utf8').replace(/\r\n?/g,'\n');
const files=buildPortfolio(text('sitemap.xml'));
const filename=slug=>locations[slug].slice(1)+(slug==='missing'?'':'index.html');
const html=slug=>files.get(filename(slug))??text(filename(slug));
const names=Object.keys(locations);

test('every candidate route has a unique address, title, semantic main and crawl policy',()=>{
  assert.equal(new Set(Object.values(locations)).size,names.length);
  const titles=new Set();
  const sitemap=files.get('sitemap.xml');
  const urls=Array.from(sitemap.matchAll(/<loc>([^<]+)<\/loc>/g),m=>m[1]);
  assert.equal(new Set(urls).size,urls.length);
  for(const slug of names){
    const page=html(slug),url=origin+locations[slug];
    assert.equal(page.match(/<h1(?:\s|>)/g)?.length,1,slug);
    assert.equal(page.match(/<main\b/g)?.length,1,slug);
    const title=page.match(/<title>([^<]+)<\/title>/)[1];
    assert(!titles.has(title),title);
    titles.add(title);
    assert.match(page,/href="#main" tabindex="0"/);
    assert.match(page,/rel="alternate" type="application\/rss\+xml"/);
    if(slug==='missing'){
      assert(!urls.includes(url));
      assert.match(page,/noindex,follow/);
      assert.doesNotMatch(page,/rel="canonical"/);
    }else{
      assert(urls.includes(url),url);
      assert(page.includes('rel="canonical" href="'+url+'"'),slug);
      assert(!page.includes('noindex'));
      assert(page.includes('property="og:url" content="'+url+'"'));
      assert(page.includes('property="og:image" content="'+origin+'/assets/reading/share.png"'));
    }
  }
  const card=read('assets/reading/share.png');
  assert.deepEqual([card.readUInt32BE(16),card.readUInt32BE(20)],[1200,630]);
});

test('styles, scripts, typefaces, video and the atlas stay within the document policy',()=>{
  for(const slug of names){
    const page=html(slug);
    assert(!/\s(?:style|on\w+)=|<style\b|unsafe-inline|unsafe-eval|\bautoplay\b/i.test(page),slug);
    assert(page.includes("script-src 'self'")&&page.includes("connect-src 'none'"));
    assert(page.includes("style-src 'self'")&&page.includes("font-src 'self'"));
    for(const [,src] of page.matchAll(/\s(?:src|poster)="([^"]+)"/g)){
      assert(src.startsWith('/')&&!src.startsWith('//'),slug+' '+src);
    }
    const ids=Array.from(page.matchAll(/\sid="([^"]+)"/g),m=>m[1]);
    assert.equal(new Set(ids).size,ids.length,'Duplicate IDs on '+slug);
    for(const [,values] of page.matchAll(/\s(?:aria-labelledby|aria-describedby|aria-controls|for)="([^"]+)"/g)){
      for(const id of values.split(/\s+/))assert(ids.includes(id),slug+' #'+id);
    }
  }
  for(const name of ['newsreader','dm-sans']){
    assert.match(text('licenses/'+name+'.txt'),/SIL OPEN FONT LICENSE/i);
  }
  assert.doesNotMatch(files.get('assets/reading/site.css'),/url\(["']?https?:/);
  assert.doesNotMatch(text('assets/reading/atlas.js'),/createObjectURL|eval\(/);
  assert.match(files.get('assets/reading/press-worker.js'),/WebAssembly\.instantiate/);
  assert.equal(html('engraving').match(/data-plane="\d+"/g).length,9);
});

test('the timing plot is byte-exact and every fly number comes from its source row',()=>{
  assert.equal(digest(read('assets/portfolio/g27/timing-original.png')),
    '2bee7a6b7542d9d2cdb5624760525d33b72c8bea849e288ef0e25bc4c8625e35');
  const svg=text('assets/portfolio/fly-paired-comparison.svg');
  const original=Array.from(svg.matchAll(/data-gain="([\d.]+)"\s+data-seed="(\d+)"\s+data-intact="(\d+)"\s+data-cut="(\d+)"/g),
    m=>m.slice(1).map(Number));
  const table=Array.from(html('fly').matchAll(/<tr><td>([\d.]+)<\/td><td>(\d+)<\/td><td>(\d+)<\/td><td>(\d+)<\/td><\/tr>/g),
    m=>m.slice(1).map(Number));
  assert.equal(original.length,15);
  assert.deepEqual(table,original);
  assert.match(html('g27'),/inspected these training trials/);
  assert.match(html('g27'),/Feedback onset wasn’t recorded/);
});

test('the byline belongs to the four essays and the film, outside the page title',()=>{
  const byline=/<span class="byline">(.+?)<\/span>/g;
  const credits=slug=>Array.from(html(slug).matchAll(byline),m=>m[1].replace(/<[^>]+>/g,''));
  for(const slug of ['daylight','engraving','london','morpher']){
    assert.deepEqual(credits(slug),['by Jason Wang'],slug);
    assert.match(html(slug),/<\/h1>\s*<span class="byline">/);
  }
  assert.deepEqual(credits('morphliner'),['by Jason Wang']);
  assert.match(html('morphliner'),/<cite>The Trainer<\/cite>\s*<span class="byline">/);
  for(const slug of ['home','writing','g27'])assert.deepEqual(credits(slug),[],slug);
});

test('the blog preserves the original article bodies, current sources and RSS identities',()=>{
  const feed=files.get('blog/feed.xml');
  for(const post of posts){
    const route='/blog/'+post.slug+'/';
    assert(html('writing').includes('href="'+route+'"'),post.slug);
    assert(feed.includes('<guid>'+(post.rssGuid??origin+route)+'</guid>'));
    const page=files.get(route.slice(1)+'index.html');
    for(const [,link] of post.body.matchAll(/href="(https:[^"]+)"/g))assert(page.includes('href="'+link+'"'),link);
    if(route===locations.london){
      const visible=s=>s.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
      assert(visible(page).includes(visible(post.body)));
    }
    if(route===locations.morpher){
      assert.equal(page.match(/<math /g).length,post.body.match(/<math /g).length);
      assert.equal(page.match(/<section id=/g).length,7);
    }
  }
});

test('all previously forwarded research bookmarks have real destinations',()=>{
  const anchors=f=>new Set(Array.from(text(f).match(/const LEGACY_IDS = new Set\(\[([\s\S]*?)\]\)/)[1].matchAll(/'([^']+)'/g),m=>m[1]));
  const old=anchors('assets/portfolio/experience-home.js');
  assert.deepEqual(anchors('assets/reading/reading.js'),old);
  const archive=text('work.html');
  for(const id of old)assert(archive.includes('id="'+id+'"'),id);
});
