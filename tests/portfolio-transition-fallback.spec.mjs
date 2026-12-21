import {expect,test} from '@playwright/test';

test('paper or sky and light or dark persist independently through navigation',async({page})=>{
  await page.emulateMedia({colorScheme:'light',reducedMotion:'reduce'});
  await page.goto('/');
  const html=page.locator('html');
  await expect(html).toHaveAttribute('data-air','paper');
  await page.locator('#air').click();await page.locator('#light').click();
  await page.locator('nav [data-section-link=work]').click();
  await expect(html).toHaveAttribute('data-air','sky');await expect(html).toHaveAttribute('data-light','night');
  await page.locator('[data-section-link=writing]').click();
  await expect(html).toHaveAttribute('data-light','night');
  await page.goto('/work.html');await expect(html).toHaveAttribute('data-theme','dark');
  await page.locator('.theme-toggle').click();await page.goto('/about/');
  await expect(html).toHaveAttribute('data-light','day');await expect(html).toHaveAttribute('data-air','sky');
  await page.locator('#device').click();await page.emulateMedia({colorScheme:'dark'});
  await expect(html).toHaveAttribute('data-light','night');await expect(page.locator('#device')).toBeHidden();
});
test('blocked storage carries only the two validated choices onto local pages',async({page})=>{
  await page.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Blocked','SecurityError')}}));
  await page.goto('/?view=untrusted');
  await expect(page.locator('html')).toHaveAttribute('data-air','paper');
  await page.locator('#air').click();await page.locator('#light').click();
  await expect(page.locator('#work-g27')).toHaveAttribute('href','/work/g27/?view=sky-night');
  await expect(page.locator('#atlas-source a')).toHaveAttribute('href','https://doi.org/10.12751/g-node.qj5hs7');
  await page.locator('#work-g27').click();await expect(page.locator('html')).toHaveAttribute('data-air','sky');
  await expect(page.locator('#plot')).toHaveAttribute('href','/assets/portfolio/g27/timing-original.png');
});
test('a missing render API retains a print and all three primary work links',async({page})=>{
  await page.addInitScript(()=>Object.defineProperty(window,'Worker',{value:undefined}));
  await page.goto('/');await expect(page.locator('.handling')).toBeHidden();
  await expect(page.locator('.still img:visible')).toHaveCount(1);
  await expect(page.locator('#projects .bridge')).toHaveCount(3);
  await expect(page.locator('#projects .evidence')).toHaveCount(3);
  await page.locator('#work-g27').click();await expect(page.locator('#plot')).toBeVisible();
});
test('the static home still exposes each previous bookmark when scripts are off',async({browser,baseURL})=>{
  const p=await browser.newPage({javaScriptEnabled:false,baseURL});
  try{
    for(const id of ['work-model-morpher','work-g27','work-morphbrain','work-fly','work-morphliner']){
      await p.goto('/#'+id);
      const a=p.locator('#'+id);await expect(a).toBeVisible();
      await a.press('Enter');await expect(p.locator('main h1')).toBeVisible();
    }
  }finally{await p.close()}
});
test('navigation respects native history and modified links',async({page})=>{
  await page.goto('/');
  await page.locator('.front-more [href="/work/"]').click();
  await expect(page.locator('[data-section-link=work]')).toHaveAttribute('aria-current','page');
  await page.locator('.directory a').first().click();
  await expect(page.locator('[data-section-link=work]')).toHaveAttribute('aria-current','location');
  await page.goBack();await expect(page).toHaveURL('/work/');
  await page.goForward();await expect(page).toHaveURL('/work/g27/');
});
