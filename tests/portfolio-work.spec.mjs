import {readFileSync} from 'node:fs';
import {expect,test} from '@playwright/test';

const source=readFileSync(new URL('../assets/portfolio/fly-paired-comparison.svg',import.meta.url),'utf8');
const pairs=[...source.matchAll(/data-intact="(\d+)"\s+data-cut="(\d+)"/g)]
  .map(([,intact,cut])=>[+cut,+intact]);

test.describe('Work as a static index',()=>{
  test.use({javaScriptEnabled:false});
  for(const width of [360,1280]){
    test('the three studies retain their evidence at '+width,async({page})=>{
      await page.setViewportSize({width,height:800});
      await page.goto('/work/');
      await page.evaluate(()=>document.fonts.ready);
      const figures=page.locator('[aria-labelledby="studies"] figure');
      await expect(figures.locator('figcaption')).toHaveCount(3);
      await expect(page.locator('.directory video,.directory button')).toHaveCount(0);
      await expect(page.locator('.index-timing .count')).toHaveText(['82 / 120','99 / 120']);
      await expect(page.locator('.index-timing figcaption')).toContainText('training trials');
      await expect(page.locator('.index-timing .extent')).toContainText('0.75 s');
      await expect(page.locator('.index-tissue img')).toHaveCount(2);
      for(const image of await page.locator('.directory img').all()){
        await image.scrollIntoViewIfNeeded();
        await image.evaluate(i=>i.decode());
        expect(await image.getAttribute('alt')).toBeTruthy();
      }
      await page.evaluate(()=>window.scrollTo(0,0));
      const positions=await page.locator('.index-pairs .link-pair').evaluateAll(lines=>lines.map(line=>{
        const b=line.getBoundingClientRect(),axis=line.parentElement;
        const origin=axis.getBoundingClientRect().left;
        return [b.left,b.right].map(x=>Math.round(80*(x-origin)/axis.clientWidth));
      }));
      expect(positions).toHaveLength(15);
      expect(positions).toEqual(pairs);
      for(const figure of (await figures.all()).slice(0,width===360?1:3)){
        const box=await figure.boundingBox();
        expect(box.y+box.height).toBeLessThanOrEqual(800);
      }
      if(width===360){
        for(const id of ['studies','software','questions']){
          await page.locator('.work-jumps [href="#'+id+'"]').press('Enter');
          await expect(page.locator('#'+id)).toBeInViewport();
        }
      }
    });
  }
});

test('follow-up questions lead straight to the relevant study',async({page})=>{
  for(const [path,id,scope] of [
    ['g27','decoder-selection','75 of 120'],
    ['fly-circuit','input-timing','one fixed model'],
    ['morphbrain','diffusion-clearance','synthetic study']
  ]){
    await page.goto('/work/?view=sky-night');
    const url='/work/'+path+'/?view=sky-night#'+id;
    await page.locator('.further-work [href="'+url+'"]').press('Enter');
    await expect(page).toHaveURL(url);
    await expect(page.locator('#'+id+' h2')).toBeInViewport();
    await expect(page.locator('#'+id)).toContainText(scope);
  }
});

test('the site header stays in place when opening a project',async({page})=>{
  for(const width of [360,1280,1920]){
    await page.setViewportSize({width,height:800});
    await page.goto('/work/');
    await page.evaluate(()=>document.fonts.ready);
    const destinations=await page.locator('.directory a').evaluateAll(links=>links.map(a=>a.href));
    const mast=page.locator('.mast');
    const bounds=await mast.boundingBox();
    for(const url of destinations){
      await page.goto(url);
      await page.evaluate(()=>document.fonts.ready);
      expect(await mast.boundingBox(),url).toEqual(bounds);
      const breadcrumb=await page.locator('.way').boundingBox();
      expect(breadcrumb.x,url).toEqual(bounds.x);
      expect(breadcrumb.width,url).toEqual(bounds.width);
      const title=page.locator('main h1');
      expect(await title.evaluate(h=>h.scrollWidth-h.clientWidth),url).toBeLessThanOrEqual(3);
    }
  }
});

for(const study of ['brainfmbench','rsatoolbox','fly-circuit','morphbrain']){
  test(study+' has separate keyboard and touch controls at 320px',async({page})=>{
    await page.setViewportSize({width:320,height:800});
    await page.goto('/work/'+study+'/');
    const buttons=page.locator('.experiment .ends button');
    await expect(buttons).toHaveCount(study==='brainfmbench'?2:3);
    for(const button of await buttons.all()){
      await button.press('Enter');
      await expect(button).toBeFocused();
      const box=await button.boundingBox();
      expect(box.height).toBeGreaterThanOrEqual(44);
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x+box.width).toBeLessThanOrEqual(320);
      if(study!=='brainfmbench'){
        await expect(button).toHaveAttribute('aria-pressed','true');
        await expect(buttons.and(page.locator('[aria-pressed="true"]'))).toHaveCount(1);
      }
    }
  });
}
