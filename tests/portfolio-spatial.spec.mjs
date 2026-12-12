import {expect,test} from '@playwright/test';
for(const width of [320,360,1280]){
  test('Morphliner stills, camera export and distinct flexed comparison at '+width,async({page})=>{
    await page.setViewportSize({width,height:800});await page.goto('/work/morphliner/');
    await expect(page.locator('.strip button')).toHaveCount(3);
    for(const el of await page.locator('#reel,.strip button,.shoe-prints,.editor-shot img').all()){
      const b=await el.boundingBox();expect(b.width).toBeGreaterThan(44);
      expect(b.x).toBeGreaterThanOrEqual(-.5);expect(b.x+b.width).toBeLessThanOrEqual(width+.5);
    }
    const range=page.locator('#wipe');
    for(const [value,label] of [[100,'Original only'],[0,'Flexed copy only']]){
      await page.locator('[data-wipe="'+value+'"]').click();
      await expect(range).toHaveValue(String(value));await expect(range).toHaveAttribute('aria-valuetext',label);
    }
    await page.locator('[data-wipe="35"]').click();await range.press('ArrowRight');
    await expect(range).toHaveValue('36');
    await expect(page.locator('#two-shapes .prose')).toContainText('keeps its shape throughout the film');
  });
}
test('the three saved moments seek the film and leave it paused',async({page})=>{
  await page.goto('/work/morphliner/');
  const film=page.locator('#reel');
  for(const t of ['0.50','3.25','5.75']){
    const control=page.locator('[data-seek="'+t+'"]');
    await control.press('Enter');
    await expect.poll(()=>film.evaluate((v,target)=>v.seeking?Infinity:Math.abs(v.currentTime-target),+t)).toBeLessThan(.04);
    await expect(film).toHaveJSProperty('paused',true);
    await expect(control).toHaveAttribute('aria-pressed','true');
  }
  await expect.poll(()=>film.evaluate(v=>v.duration)).toBeCloseTo(6.5,1);
});
