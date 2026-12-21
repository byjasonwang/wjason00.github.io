import {expect,test} from '@playwright/test';

for(const width of [320,360,768,1280]){
  test('the opening reads before fonts or script complete at '+width,async({page})=>{
    await page.setViewportSize({width,height:800});
    await page.route('**/*.woff2',r=>r.abort());
    await page.route('**/reading/*.js',r=>r.abort());
    await page.goto('/');
    for(const selector of ['h1','.intro p:first-of-type','.intro p:last-of-type','.still .ink-only','#work-g27','.profile-links a:last-child']){
      await expect(page.locator(selector)).toBeVisible();
    }
    await expect(page.locator('h1')).toBeInViewport();
    await expect(page.locator('.handling')).toBeHidden();
    await expect(page.locator('.lighting')).toBeHidden();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  });
}

for(const width of [360,1280]){
  test('the profile, contact details and first result fit before scrolling at '+width,async({page})=>{
    await page.setViewportSize({width,height:800});
    await page.goto('/');
    await page.evaluate(()=>document.fonts.ready);
    await expect(page.locator('.intro')).toContainText('neuroscience student at UCL');
    await expect(page.locator('.intro')).toContainText('research assistant');
    await expect(page.locator('.intro p a')).toHaveAttribute('href','/about/#ucl');
    await expect(page.locator('.intro')).toContainText('predict what comes next');
    await expect(page.locator('.profile-links a')).toHaveCount(3);
    const cv=page.getByRole('navigation',{name:'Contact and CV'}).getByRole('link',{name:'Request CV'});
    await expect(cv).toHaveAttribute('href','mailto:jason.wang.25@ucl.ac.uk?subject=CV%20request');
    await expect(page.locator('.profile-links [href="https://github.com/byjasonwang"]')).toBeVisible();
    for(const selector of ['.intro','#projects article:first-child','.profile-links']){
      await expect(page.locator(selector)).toBeInViewport({ratio:.99});
    }
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    if(width===360){
      await expect(page.locator('#instrument')).not.toBeInViewport();
      await cv.press('Tab');
      await expect(page.locator('.front-more a')).toBeFocused();
    }else{
      await expect(page.locator('#instrument')).toBeInViewport({ratio:.99});
      await expect(page.locator('#projects .evidence').last()).toBeInViewport({ratio:.99});
    }
    await page.getByRole('link',{name:'Timing plot',exact:true}).click();
    await expect(page).toHaveURL('/work/g27/#g27-notes');
    await expect(page.locator('.source-plot')).toBeInViewport();
  });
}

test('research and software link to their accounts and evidence even with scripts off',async({browser,baseURL})=>{
  const page=await browser.newPage({baseURL,javaScriptEnabled:false,viewport:{width:360,height:800}});
  try{
    await page.goto('/');
    const rows=page.locator('.front-work article');
    const projects=[
      ['g27','/work/g27/#g27-notes',/training trials we’d already inspected/],
      ['fly-circuit','/work/fly-circuit/#pairs',/didn’t measure feeding behaviour/],
      ['morphbrain','/demos/morphbrain/',/illustrative/],
      ['brainfmbench','https://github.com/epics-lab/BrainFMBench/pull/112',/Merged/],
      ['rsatoolbox','https://github.com/rsagroup/rsatoolbox/pull/518',/Open pull request/]
    ];
    await expect(rows).toHaveCount(projects.length);
    for(const [i,[slug,evidence,scope]] of projects.entries()){
      const row=rows.nth(i);
      await expect(row.locator('h3 a')).toHaveAttribute('href','/work/'+slug+'/');
      await expect(row.locator('.evidence')).toHaveAttribute('href',evidence);
      await expect(row).toContainText(scope);
    }
    await page.getByRole('link',{name:'Paired results'}).press('Enter');
    await expect(page.locator('#pairs')).toBeInViewport();
    await expect(page.locator('#fly-results')).toBeVisible();
  }finally{await page.close()}
});
