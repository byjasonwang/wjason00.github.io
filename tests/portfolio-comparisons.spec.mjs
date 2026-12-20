import {test,expect} from '@playwright/test';

async function atlasReady(page){
  await expect(page.locator('#turn')).not.toHaveAttribute('aria-busy','true');
  await expect(page.locator('#turn canvas')).toBeVisible();
  await expect.poll(()=>page.locator('#turn canvas').evaluate(c=>c.width)).toBeGreaterThanOrEqual(570);
}

// Sample above the inset and away from the moving edge, on either side of the wipe.
async function samples(page){
  return page.locator('#turn canvas').evaluate(c=>[.35,.65].map(x=>{
    const pixels=c.getContext('2d').getImageData(c.width*x,c.height*.36,36,36).data;
    return pixels.reduce((hash,byte)=>Math.imul(31,hash)+byte|0,1);
  }));
}

test('the atlas reveals the same rotated surface from engraving to mesh to section',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/');
  await page.locator('#inspect').click();
  const slider=page.locator('#progression');
  const reveal=async value=>{
    await slider.evaluate((el,n)=>{el.value=n;el.dispatchEvent(new Event('input'))},value);
    await atlasReady(page);
    await expect(page.locator('#turn')).toHaveAttribute('aria-valuenow','30');
  };
  await page.locator('#spin').click();
  await atlasReady(page);
  const print=await samples(page);
  await page.locator('#wire').press('Enter');
  await atlasReady(page);
  const mesh=await samples(page);
  await expect(slider).toHaveAttribute('aria-valuetext','Wireframe');
  expect(mesh[0]).not.toBe(print[0]);expect(mesh[1]).not.toBe(print[1]);
  await reveal(25);
  expect(await samples(page)).toEqual([mesh[0],print[1]]);
  await slider.press('End');await atlasReady(page);
  const cut=await samples(page);
  await expect(page.locator('#depth')).toBeVisible();
  await reveal(75);
  expect(await samples(page)).toEqual([cut[0],mesh[1]]);
  await slider.press('Home');await atlasReady(page);
  expect(await samples(page)).toEqual(print);
  await expect(page.locator('#depth')).toBeHidden();
});

test('reversing an animated sweep and resetting cannot restore a stale frame',async({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/');
  await page.locator('#inspect').click();
  await page.locator('#wire').click();await atlasReady(page);
  await page.locator('#section').click();
  await expect.poll(()=>page.locator('#progression').evaluate(el=>el.valueAsNumber)).toBeGreaterThan(50);
  await page.locator('#wire').click();
  await page.locator('#turn').press('Home');
  await expect(page.locator('#progression')).toHaveValue('0');
  await expect(page.locator('.still')).toBeVisible();
  await expect(page.locator('#turn canvas')).toBeHidden();
  await expect(page.locator('.atlas-modes')).toBeVisible();
  await expect(page.locator('#depth')).toBeHidden();
});

for(const width of [360,1280]){
  test('only the sun changes, then the original answers return at '+width,async({page})=>{
    await page.setViewportSize({width,height:800});
    await page.goto('/');
    const button=page.locator('#blue-sun'),symbols=page.locator('.marks [role=columnheader] span');
    const answers=()=>page.locator('.forecast [role=cell]').allTextContents();
    const position=()=>page.locator('.day-sun svg,.day-star svg').evaluateAll(nodes=>
      nodes.map(n=>{const r=n.getBoundingClientRect();return [r.x,r.y+scrollY,r.width]}));
    await page.evaluate(()=>document.fonts.ready);
    const start=await position();
    expect(await answers()).toEqual(['Day','Night','Day','Night']);
    await button.press('Enter');
    expect(await symbols.allTextContents()).toEqual(['Blue sun','Blue star']);
    expect(await answers()).toEqual(['Day','Night','Night','Night']);
    expect(await position()).toEqual(start);
    await button.press('Space');
    expect(await symbols.allTextContents()).toEqual(['Red sun','Blue star']);
    expect(await answers()).toEqual(['Day','Night','Day','Night']);
    await page.locator('.front-story a').press('Enter');
    await expect(page).toHaveURL('/writing/what-colour-is-day/');
  });

  test('the reported EEG windows stay registered while the guide moves at '+width,async({page})=>{
    await page.setViewportSize({width,height:800});await page.goto('/work/g27/');
    const rows=page.locator('.measured'),bars=page.locator('.interval');
    const bounds=()=>bars.evaluateAll(nodes=>nodes.map(node=>{
      const bar=node.getBoundingClientRect(),track=node.parentElement.getBoundingClientRect();
      return [bar.left,bar.right].map(x=>Math.round(200+250*(x-track.left)/track.width));
    }));
    await expect(rows.locator('strong')).toHaveText(['82','99']);
    await expect(page.locator('.extent')).toContainText('0.75 s');
    for(const id of ['late','early']){
      await page.locator('#'+id).press('Enter');
      expect(await bounds()).toEqual([[250,350],[325,425]]);
      await expect(page.locator('#'+id)).toHaveAttribute('aria-pressed','true');
    }
    await page.locator('#window').press('ArrowRight');
    await expect(page.locator('#score')).toHaveText('—');
    await expect(page.locator('#overlap')).toContainText('0.01 s');
    await expect(rows.locator('strong')).toHaveText(['82','99']);
    expect(await bounds()).toEqual([[250,350],[325,425]]);
    await expect(page.locator('#window-help')).toContainText('Feedback onset wasn’t recorded');
  });
}

test('the static pages retain the two comparisons and atlas source',async({browser,baseURL})=>{
  const page=await browser.newPage({baseURL,javaScriptEnabled:false,viewport:{width:360,height:800}});
  try{
    await page.goto('/');
    await expect(page.locator('.atlas-modes')).toBeHidden();
    await expect(page.locator('#atlas-source a')).toBeVisible();
    await expect(page.locator('#blue-sun')).toBeHidden();
    await expect(page.locator('.front-story .forecast')).toHaveCount(2);
    await page.locator('.front-story a').click();
    await expect(page.locator('.paper-fallback')).toContainText('Model B does the reverse');
    await page.goto('/work/g27/');
    await expect(page.locator('.measured strong')).toHaveText(['82','99']);
    await expect(page.locator('.bands')).toContainText('Correct on training trials');
    await expect(page.locator('#window-help')).toContainText('same 120 training trials we’d already inspected');
    await expect(page.locator('.time-guide')).toBeHidden();
    await expect(page.locator('#window-help')).toBeVisible();
  }finally{await page.close()}
});
