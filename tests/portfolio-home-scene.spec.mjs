import { expect, test } from '@playwright/test';

async function ink(page) {
  return page.locator('#turn canvas').evaluate(canvas=>{
    const {width,height}=canvas;
    const data=canvas.getContext('2d').getImageData(0,0,width,height).data;
    let visible=0,hash=1;
    for(let i=3;i<data.length;i+=4){
      if(data[i])visible++;
      hash=Math.imul(31,hash)+data[i]|0;
    }
    return {width,visible,hash};
  });
}
async function ready(page) {
  await expect(page.locator('#turn canvas')).toBeVisible();
  await expect.poll(async()=> (await ink(page)).width).toBeGreaterThanOrEqual(570);
  const result=await ink(page);
  expect(result.visible).toBeGreaterThan(10000);
  return result;
}
test('the opening has an immediate print, no animation or eager worker and native routes',async({page})=>{
  const workers=[];
  page.on('worker',w=>workers.push(w.url()));
  await page.setViewportSize({width:1280,height:860});
  await page.goto('/');
  await expect(page.getByRole('heading',{level:1})).toHaveText('Jason Wang');
  await expect(page.locator('.still .ink-only')).toHaveJSProperty('naturalWidth',1320);
  const illustration=await page.locator('#turn').boundingBox();
  const profile=await page.locator('.intro').boundingBox();
  expect(illustration.width).toBeGreaterThan(280);
  expect(illustration.width).toBeLessThan(profile.width);
  await expect(page.locator('#inspect')).toHaveAccessibleName('Explore atlas');
  await expect(page.locator('.atlas-modes')).toBeHidden();
  await expect(page.locator('#spin')).toBeHidden();
  await expect(page.locator('#turn canvas')).toBeHidden();
  expect(workers).toEqual([]);
  await expect(page.locator('main .front-more a[href="/work/"]')).toBeVisible();
  await expect(page.locator('#projects .bridge')).toHaveCount(3);
});
test('drag and keyboard manipulate the same surface and Home cancels late draws',async({page})=>{
  await page.goto('/');
  const turn=page.locator('#turn');
  await turn.press('ArrowRight');
  const before=await ready(page);
  const box=await turn.boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2;
  await page.mouse.move(x,y);await page.mouse.down();
  await page.mouse.move(x+100,y,{steps:5});await page.mouse.up();
  await expect.poll(async()=> (await ink(page)).hash).not.toBe(before.hash);
  await expect(turn).not.toHaveAttribute('aria-valuenow','10');
  await turn.press('End');await turn.press('Home');
  await expect(turn).toHaveAttribute('aria-valuenow','0');
  await expect(page.locator('.still')).toBeVisible();
  await expect(page.locator('#turn canvas')).toBeHidden();
});
test('reduced motion keeps the direct controls and uses discrete steps',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/');
  await page.locator('#inspect').press('Enter');
  await page.locator('#spin').click();
  await expect(page.locator('#turn')).toHaveAttribute('aria-valuenow','30');
  await ready(page);
  await page.locator('#turn').press('Shift+ArrowRight');
  await expect(page.locator('#turn')).toHaveAttribute('aria-valuenow','60');
  await page.locator('.origin').click();
  await expect(page.locator('#turn')).toBeFocused();
});
test('the first touch stays in control and vertical swipes remain available to scrolling',async({page})=>{
  await page.setViewportSize({width:360,height:740});
  await page.goto('/');
  const surface=page.locator('#turn');
  expect(await surface.evaluate(n=>getComputedStyle(n).touchAction)).toContain('pan-y');
  const finger=(type,id,x,y=140)=>surface.dispatchEvent(type,{pointerType:'touch',pointerId:id,isPrimary:id===1,clientX:x,clientY:y,button:0,bubbles:true});
  await finger('pointerdown',1,100);await finger('pointermove',1,140);
  await expect(surface).not.toHaveAttribute('aria-valuenow','0');
  const value=Number(await surface.getAttribute('aria-valuenow'));
  await finger('pointerdown',2,210);await finger('pointermove',2,300);await finger('pointerup',2,300);
  await expect(surface).toHaveAttribute('aria-valuenow',String(value));
  await finger('pointermove',1,180);
  await expect.poll(async()=>Number(await surface.getAttribute('aria-valuenow'))).toBeGreaterThan(value);
  await finger('pointerup',1,180);
  await ready(page);
});
for(const view of ['paper-day','sky-night']){
  test('mobile print and worker draw with '+view,async({page})=>{
    await page.setViewportSize({width:360,height:800});await page.goto('/?view='+view);
    await expect(page.locator(view==='paper-day'?'.ink-only':'.sky-only').first()).toBeVisible();
    const section=page.locator('#section'),expand=page.locator('#inspect');
    await expect(section).toBeHidden();
    await expand.click();await expect(page.locator('#studio')).toBeVisible();
    await expect(page.locator('#turn')).toBeFocused();
    await expect(page.locator('#studio .sun')).toBeHidden();
    await expect(page.locator('#studio .layer-help')).toBeVisible();
    await section.click();await ready(page);
    await expect(page.locator('#studio .layer-help')).toBeHidden();
    await page.locator('#percent').press('ArrowRight');
    await expect(page.locator('#depth output')).toHaveText('43%');
    await page.locator('#elevation').press('ArrowUp');
    await expect(page.locator('.pitch output')).toHaveText('1°');
    await expect(page.locator('#studio #atlas-source a')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(expand).toBeFocused();await expect(page.locator('#depth')).toBeVisible();
    await expect(page.locator('#top #atlas-source')).toContainText('White matter, week 36');
    const reset=await page.locator('.origin').boundingBox(),e=await expand.boundingBox();
    expect(e.x-reset.x-reset.width).toBeGreaterThanOrEqual(6);
  });
}
test('a failed worker returns to the unchanged atlas and offers the source',async({page})=>{
  await page.route('**/press-worker.js',route=>route.abort());
  await page.goto('/');
  // Focusing the surface inside the dialog starts the worker, before a turn.
  await page.locator('#inspect').press('Enter');
  await expect(page.locator('.handling')).toBeHidden();
  await expect(page.locator('.still')).toBeVisible();
  await expect(page.locator('.fallback a')).toHaveAttribute('href',/doi\.org/);
  await expect(page.locator('#studio')).toBeHidden();
  await expect(page.locator('#atlas-source a')).toBeFocused();
  await expect(page.locator('#projects .bridge')).toHaveCount(3);
  await expect(page.locator('#projects .evidence')).toHaveCount(3);
});
test('a browser without modal dialogs keeps the layer and turn tools in the page',async({page})=>{
  await page.addInitScript(()=>{HTMLDialogElement.prototype.showModal=undefined});
  await page.setViewportSize({width:360,height:800});
  await page.goto('/');
  await expect(page.locator('#inspect')).toBeHidden();
  await expect(page.locator('#spin')).toBeVisible();
  await page.locator('#wire').press('Enter');
  await ready(page);
  await expect(page.locator('#atlas-source a')).toBeVisible();
  await expect(page.locator('#wire')).toHaveAttribute('aria-pressed','true');
});
test('loading a saved legacy project address lands on the relevant full page',async({page})=>{
  for(const [id,path] of Object.entries({'work-fly':'work/fly-circuit','work-g27':'work/g27',
    'work-model-morpher':'blog/morphing-brain-meshes','work-morphbrain':'work/morphbrain',
    'work-morphliner':'work/morphliner','fly-neuron-sources':'work/fly-circuit'})){
    await page.goto('/#'+id,{waitUntil:'commit'});
    await expect(page).toHaveURL('/'+path+'/');
    await expect(page.locator('h1')).toBeVisible();
  }
});

test('legacy scientific links still open their preserved accounts',async({page})=>{
  for(const id of ['g27','fly-visuals','morphbrain-synthetic-study']){
    await page.goto('/#'+id,{waitUntil:'commit'});
    await expect(page).toHaveURL('/work.html#'+id);
    await expect(page.locator('#'+id)).toBeVisible();
  }
});
