import {expect,test} from '@playwright/test';

for(const width of [320,360,768,1280]){
  test('the six studies are ordinary keyboard links at '+width,async({page})=>{
    await page.setViewportSize({width,height:800});await page.goto('/work/');
    const items=page.locator('.directory a');
    await expect(page.locator('.work-summary [href="/about/#ucl"]')).toBeVisible();
    await expect(page.locator('.work-summary [href="/research/naacl-mentorship/"]')).toBeVisible();
    await expect(items).toHaveCount(6);
    for(const [i,path] of ['g27','fly-circuit','morphbrain','brainfmbench','rsatoolbox','morphliner'].entries()){
      const a=items.nth(i);await expect(a).toHaveAttribute('href','/work/'+path+'/');
      await a.focus();await expect(a).toBeFocused();
      const box=await a.boundingBox();
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x+box.width).toBeLessThanOrEqual(width+.5);
      expect(box.height).toBeGreaterThanOrEqual(44);
    }
    await items.first().press('Enter');
    await expect(page).toHaveURL('/work/g27/');
    await expect(page.locator('#score')).toHaveText('82');
  });
}
test('only the two measured EEG windows show results, with the original team figure',async({page})=>{
  await page.goto('/work/g27/');
  const range=page.locator('#window'),score=page.locator('#score');
  await expect(range).toHaveAttribute('aria-valuetext',/82 correct decisions out of 120/);
  await range.press('ArrowRight');
  await expect(score).toHaveText('—');
  await expect(page.locator('#score-note')).toContainText('No score shown');
  await page.locator('#late').click();
  await expect(score).toHaveText('99');await expect(page.locator('#overlap')).toContainText('0.75 s');
  await page.locator('#early').click();await expect(score).toHaveText('82');
  await expect(page.locator('#g27')).toContainText('inspected these training trials');
  await page.locator('#plot').press('Enter');
  const fig=page.locator('#original img');
  await expect(fig).toHaveAttribute('src','/assets/portfolio/g27/timing-original.png');
  await expect(fig).toHaveJSProperty('naturalWidth',1720);
  await page.locator('#zoom-plot').click();
  await expect(page.locator('#plot-viewport')).toHaveClass(/enlarged/);
  await page.keyboard.press('Escape');await expect(page.locator('#plot')).toBeFocused();
});
test('the synthetic validator distinguishes row count, identity and finite values',async({page})=>{
  await page.goto('/work/brainfmbench/');
  const msg=page.locator('#row-errors');
  await expect(msg).toContainText('SUB02 is missing');
  await page.locator('#fix').click();await expect(msg).toContainText('Pass');
  await page.locator('#invalid').click();
  await expect(page.locator('#val')).toHaveAttribute('aria-invalid','true');
  await expect(msg).toContainText('finite');
  for(const value of ['1e400','Infinity','0x10',' ']){
    await page.locator('#val').fill(value);
    await expect(msg).toContainText('Reject');
  }
  await page.locator('#val').fill('1.23e-2');await expect(msg).toContainText('Pass');
  await page.locator('#sid').fill('SUB03');await expect(msg).toContainText('unexpected');
  await page.locator('#restore').click();
  await expect(page.locator('#sid')).toHaveValue('SUB01');
  await expect(page.locator('#val')).toHaveValue('0.6');
  await expect(msg).toContainText('SUB01 appears twice');
  await expect(page.locator('#val')).toHaveAttribute('aria-invalid','false');
});
test('resampling keeps duplicate identity and respects supplied identifiers',async({page})=>{
  await page.goto('/work/rsatoolbox/');
  const ids=page.locator('.outcome b');
  await expect(ids).toHaveText('Missing');
  await page.locator('[data-pattern=default]').click();await expect(ids).toHaveText('2, 0, 2');
  await page.locator('[data-pattern=custom]').click();await expect(ids).toHaveText('61, 40, 61');
  await page.locator('#redraw').click();await expect(ids).toHaveText('53, 53, 40');
  await page.locator('#first-draw').click();await expect(page.locator('#draw-text')).toHaveText('Square, circle, square');
  await expect(page.locator('a[href$="/pull/518"]')).toBeVisible();
});
test('a cell readout always comes from the same saved condition as both images',async({page})=>{
  await page.goto('/work/morphbrain/');
  const name=page.locator('#area-name');
  for(const [row,label] of [[24,'Dorsal'],[81,'Intermediate'],[125,'Ventral']]){
    await page.locator('[data-row="'+row+'"]').click();
    await expect(name).toHaveText(label);await expect(page.locator('#cell-signals')).toContainText('model units');
  }
  await page.locator('#cell-x').press('Home');await page.locator('#cell-y').press('Home');
  await expect(name).toHaveText('Outside tissue');
  await expect(page.locator('#cell-signals')).toContainText('omitted');
  await expect(page.locator('.pick-point')).toHaveCount(2);
});
test('changing fly gain exposes five paired seeds and the table retains all fifteen',async({page})=>{
  await page.goto('/work/fly-circuit/');
  const rows=page.locator('.full-pairs tbody tr');
  await expect(rows).toHaveCount(15);
  for(const gain of [0,1,2]){
    await page.locator('[data-gain="'+gain+'"]').click();
    const group=page.locator('[data-pairs="'+gain+'"]');
    await expect(group).toBeVisible();
    await expect(page.locator('[data-pairs]:visible')).toHaveCount(1);
    const pairs=group.locator('.link-pair');await expect(pairs).toHaveCount(5);
    for(let i=0;i<5;i++){
      const [,seed,intact,cut]=await rows.nth(5*gain+i).locator('td').allTextContents();
      expect(+seed).toBe(i);expect(+cut).toBeLessThan(+intact);
      await expect(pairs.nth(i).locator('b')).toHaveText(cut);
      await expect(pairs.nth(i).locator('strong')).toHaveText(intact);
    }
  }
  await expect(page.locator('.fly-cover')).toContainText(/whether a fly would eat less/i);
});
