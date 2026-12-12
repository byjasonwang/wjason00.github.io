import {expect,test} from '@playwright/test';
const article='/blog/morphing-brain-meshes/';

for(const width of [360,1280]){
  test('rotate and choose an actual saved frame by keyboard at '+width,async({page})=>{
    await page.setViewportSize({width,height:800});await page.goto(article);
    const cloud=page.locator('#mesh'),range=page.getByRole('slider',{name:'Saved surface'});
    await expect(cloud).toBeVisible();
    for(const [frame,weight] of [[1,0],[16,.517],[30,1]]){
      await page.locator('button[data-frame="'+frame+'"]').press('Enter');
      await expect(cloud).toHaveAttribute('data-frame',String(frame));
      await expect(range).toHaveAttribute('aria-valuetext','Surface '+frame+' of 30, blend weight '+weight);
      expect(await cloud.evaluate(n=>n.getContext('2d').getImageData(0,0,n.width,n.height).data.some((v,i)=>i%4===3&&v>0))).toBe(true);
    }
    await range.press('Home');await range.press('ArrowRight');
    await expect(range).toHaveAttribute('aria-valuetext','Surface 2 of 30, blend weight 0.034');
    await cloud.press('ArrowRight');await expect(cloud).not.toHaveAttribute('data-angle','0,0');
    await cloud.press('Home');await expect(cloud).toHaveAttribute('data-angle','0,0');
    await page.locator('#recording').scrollIntoViewIfNeeded();
    await expect(cloud).toHaveAttribute('data-frame','2');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    await expect(page.locator('.long-read section[id]')).toHaveCount(7);
  });
}
test('manual controls still work with reduced motion and touch rotation stays with the first finger',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});await page.goto(article);
  const range=page.locator('#mesh-weight'),canvas=page.locator('#mesh');
  await range.press('End');await expect(range).toHaveAttribute('aria-valuetext','Surface 30 of 30, blend weight 1');
  const finger=(type,id,x)=>canvas.dispatchEvent(type,{pointerType:'touch',pointerId:id,isPrimary:id===1,button:0,clientX:x,clientY:130});
  await finger('pointerdown',1,30);await finger('pointermove',1,70);
  await expect(canvas).not.toHaveAttribute('data-angle','0,0');
  const before=await canvas.getAttribute('data-angle');
  await finger('pointerdown',2,120);await finger('pointermove',2,200);await finger('pointerup',2,200);
  await expect(canvas).toHaveAttribute('data-angle',before);
  await finger('pointermove',1,120);await expect(canvas).not.toHaveAttribute('data-angle',before);
  await finger('pointerup',1,120);
});
test('an unavailable point file leaves the still, both diagrams, recording and edge calculation intact',async({page})=>{
  await page.route('**/morph-cloud-data.js',r=>r.abort());await page.goto(article);
  await expect(page.locator('#cloud-print')).toBeVisible();
  await expect(page.locator('#mesh-weight')).toBeHidden();
  await expect(page.getByRole('link',{name:'Watch the recording'}).first()).toHaveAttribute('href','#recording');
  await expect(page.locator('#recording video')).toHaveAttribute('src','/assets/model-morpher/dentate-to-brain.mp4');
  const diagrams=page.locator('.morph-diagram img');await expect(diagrams).toHaveCount(2);
  for(const img of await diagrams.all()){await img.scrollIntoViewIfNeeded();await expect(img).toHaveJSProperty('naturalWidth',960)}
  await page.locator('#edge-t').press('End');await expect(page.locator('#edge-t')).toHaveValue('100');
});
