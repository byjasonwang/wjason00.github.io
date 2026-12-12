import {expect,test} from '@playwright/test';

for(const width of [320,360,768,1280]){
  test('the opening reads before fonts or script complete at '+width,async({page})=>{
    await page.setViewportSize({width,height:800});
    await page.route('**/*.woff2',r=>r.abort());
    await page.route('**/reading/*.js',r=>r.abort());
    await page.goto('/');
    for(const selector of ['h1','.intro p','.still .ink-only','#projects a:first-child']){
      await expect(page.locator(selector)).toBeVisible();
    }
    await expect(page.locator('h1')).toBeInViewport();
    await expect(page.locator('.handling')).toBeHidden();
    await expect(page.locator('.lighting')).toBeHidden();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  });
}
