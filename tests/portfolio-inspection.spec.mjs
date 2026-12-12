import {expect,test} from '@playwright/test';

const path='/writing/how-the-atlas-works/';
test('the nine outlines and the rendered cut use the same plane',async({page})=>{
  await page.goto(path);
  const input=page.locator('#part');
  await expect(page.locator('[data-plane]')).toHaveCount(9);
  await page.locator('[data-proof=single]').click();
  await input.press('Home');
  await expect(page.locator('[data-plane].chosen')).toHaveAttribute('data-plane','10');
  await page.locator('[data-proof=cut]').click();
  await expect(page.locator('#impression')).toHaveAttribute('data-depth','10');
  await input.press('End');await input.press('ArrowLeft');
  await expect(page.locator('#impression')).toHaveAttribute('data-depth','80');
  await expect(page.locator('#press-bed')).not.toHaveAttribute('aria-busy','true');
  const ink=await page.locator('#impression').evaluate(el=>el.getContext('2d').getImageData(0,0,el.width,el.height).data.some((x,i)=>i%4===3&&x>0));
  expect(ink).toBe(true);
});
test('switching back to the outlines cancels a pending cutaway',async({page})=>{
  let release;
  const pending=new Promise(r=>{release=r});
  await page.route('**/press-worker.js',async r=>{await pending;await r.continue()});
  await page.goto(path);await page.locator('[data-proof=cut]').click();
  await expect(page.locator('#press-bed')).toHaveAttribute('aria-busy','true');
  await page.locator('[data-proof=stack]').click();release();
  await expect(page.locator('#press-bed')).not.toHaveAttribute('aria-busy','true');
  await expect(page.locator('.stack')).toBeVisible();
  await expect(page.locator('#impression')).toBeHidden();
});
test('an unavailable worker leaves nine useful outlines and a keyboard control',async({page})=>{
  await page.route('**/press-worker.js',r=>r.abort());
  await page.goto(path);await page.locator('[data-proof=cut]').click();
  await expect(page.locator('[data-proof=single]')).toBeFocused();
  await expect(page.locator('[data-proof=cut]')).toBeHidden();
  await expect(page.locator('.stack')).toBeVisible();
  await page.locator('#part').press('End');
  await expect(page.locator('[data-plane].chosen')).toHaveAttribute('data-plane','90');
});
