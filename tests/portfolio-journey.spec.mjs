import {expect,test} from '@playwright/test';

test('the skip link works and the first study opens using only the keyboard',async({page})=>{
  await page.goto('/');await page.keyboard.press('Tab');
  await expect(page.locator('.skip')).toBeFocused();
  await page.keyboard.press('Enter');await expect(page.locator('main')).toBeFocused();
  await page.locator('#work-g27').press('Enter');
  await expect(page).toHaveURL('/work/g27/');
  await page.goBack();await expect(page.locator('#projects')).toBeVisible();
});
test('the toy models agree on training examples and split on a novel combination',async({page})=>{
  await page.goto('/writing/what-colour-is-day/');
  const answer=()=>page.locator('.forecast span').allTextContents();
  expect(await answer()).toEqual(['Day','Night','Day','Night']);
  await page.locator('#swap').click();
  expect(await answer()).toEqual(['Day','Night','Night','Day']);
  await expect(page.locator('#lesson')).toHaveText('They disagree.');
  for(const label of [1,-1]){
    await page.locator('[data-label="'+label+'"]').click();
    const result=await answer();
    expect(result[0]).toBe(label===1?'Day':'Night');
    expect(result.slice(0,2)).toEqual(result.slice(2));
  }
  await page.locator('#again').press('Enter');
  await expect(page.locator('#swap')).toBeFocused();
  expect(await answer()).toEqual(['Day','Night','Day','Night']);
});
for(const width of [360,1280]){
  test('essay contents lead to the current London account at '+width,async({page})=>{
    await page.setViewportSize({width,height:800});await page.goto('/blog/anthropic-in-london-ai-and-science/');
    if(width===360){
      const toggle=page.locator('.chapter-toggle');
      await toggle.press('Enter');await expect(toggle).toHaveAttribute('aria-expanded','true');
      await page.keyboard.press('Escape');await expect(toggle).toBeFocused();
      await toggle.press('Enter');
    }
    await page.locator('aside a[href="#population-health"]').press('Enter');
    await expect(page).toHaveURL(/#population-health$/);
    await expect(page.locator('#population-health h2')).toBeInViewport();
    await expect(page.locator('.long-read a[href^="https://www.resultsense.com/"]')).toHaveCount(1);
    await expect(page.locator('.long-read a[href^="https://www.cityam.com/"]')).toHaveCount(1);
  });
  test('each study presents the scope of the claim alongside the interaction at '+width,async({page})=>{
    await page.setViewportSize({width,height:800});
    for(const [path,limit] of [
      ['g27',/120 training trials we’d already inspected/],['brainfmbench',/test what the model learned/],
      ['rsatoolbox',/pull request is open/],['morphbrain',/illustrative model units/],
      ['fly-circuit',/Whether a fly would eat less/],['morphliner',/same Blender camera/i]
    ]){
      await page.goto('/work/'+path+'/');
      await expect(page.locator('main')).toContainText(limit);
      expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
      await expect(page.locator('.previous')).toHaveAttribute('href','/work/');
    }
  });
}
