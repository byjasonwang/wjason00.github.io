import {expect,test} from '@playwright/test';

const url='/work/morphliner/';
test('posters, the three stills and the comparison remain useful when the film fails',async({page})=>{
  await page.goto(url);
  // Native media stacks may bypass request interception. Exercise a real 404.
  await page.locator('#reel').evaluate(v=>{v.src='/missing-movie.mp4';v.load()});
  await expect(page.locator('#film-status')).toContainText('three stills');
  const frames=page.locator('.strip img');
  await expect(frames).toHaveCount(3);
  for(const img of await frames.all())await expect(img).toHaveJSProperty('naturalWidth',320);
  await expect(page.locator('#reel')).toHaveAttribute('poster',/morphliner-poster.jpg$/);
  await expect(page.locator('#wipe')).toBeVisible();
  await expect(page.locator('[data-seek]:disabled')).toHaveCount(3);
});
test('a delayed movie still honours the last selected frame without starting playback',async({page})=>{
  // Attach the real movie after both choices, independently of native preloading.
  await page.route('**/work/morphliner/',async r=>{
    const response=await r.fetch();
    const body=(await response.text()).replace('src="/assets/portfolio/morphliner-demo.mp4"','data-delayed="/assets/portfolio/morphliner-demo.mp4"');
    await r.fulfill({response,body});
  });
  await page.goto(url);
  await expect(page.locator('#reel')).toHaveJSProperty('readyState',0);
  await page.locator('[data-seek="0.50"]').click();
  await page.locator('[data-seek="3.25"]').click();
  await expect(page.locator('#reel')).toHaveJSProperty('paused',true);
  await expect(page.locator('.strip img').first()).toBeVisible();
  await page.locator('#reel').evaluate(v=>{v.src=v.dataset.delayed;v.load()});
  await expect.poll(()=>page.locator('#reel').evaluate(v=>v.seeking?Infinity:Math.abs(v.currentTime-3.25))).toBeLessThan(.04);
  await expect(page.locator('[data-seek="3.25"]')).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('#reel')).toHaveJSProperty('paused',true);
});
for(const [name,path] of [['camera film',url],['mesh recording','/blog/morphing-brain-meshes/']]){
  test(name+' does not autoplay and pauses when it leaves the viewport',async({page})=>{
    await page.goto(path);
    const video=page.locator('video');
    await expect(video).toHaveAttribute('preload','none');
    await expect(video).toHaveJSProperty('autoplay',false);
    await expect(video).toHaveJSProperty('paused',true);
    await video.scrollIntoViewIfNeeded();await video.evaluate(v=>v.play());
    await expect.poll(()=>video.evaluate(v=>v.currentTime)).toBeGreaterThan(0);
    await page.evaluate(()=>window.scrollTo(0,scrollY>1000?0:document.documentElement.scrollHeight));
    await expect(video).not.toBeInViewport();
    await expect(video).toHaveJSProperty('paused',true);
    await video.scrollIntoViewIfNeeded();await expect(video).toHaveJSProperty('paused',true);
  });
}
