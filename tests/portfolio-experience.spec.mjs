import { expect, test } from '@playwright/test';
test('the portfolio excludes the retired Rare Errors study', async ({ request }) => {
  for (const path of ['/', '/work.html', '/sitemap.xml', '/third-party-notices.html']) {
    const response = await request.get(path);
    expect(response.ok()).toBe(true);
    expect(await response.text()).not.toMatch(/rare-errors\.html|signal-study-details/);
  }
  if (process.env.PORTFOLIO_SITE_ROOT === '_site') {
    for (const path of ['/rare-errors.html', '/assets/portfolio/rare-errors/metrics.csv']) {
      expect((await request.get(path)).status()).toBe(404);
    }
  }
});

test('MorphBrain reports an empty frame and retry replaces it; closing releases it and restores focus', async ({ page }) => {
  await page.clock.install();
  await page.route('**/demos/morphbrain/assets/*.js', route => route.abort());
  await page.goto('/work.html');
  await page.locator('#select-morphbrain').click();
  const opener = page.locator('#preview-morphbrain [data-launch-demo]').first();
  await opener.click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('.demo-dialog__status')).toContainText('Loading the model interface');
  await page.clock.fastForward(16_000);
  await expect(dialog.locator('.demo-dialog__status')).toContainText('taking longer to load');
  await expect(dialog.getByRole('link', { name: 'Open the model full page' })).toHaveAttribute('href', /demos\/morphbrain\//);
  const firstFrame = await dialog.locator('iframe').elementHandle();
  await dialog.getByRole('button', { name: 'Retry', exact: true }).click();
  expect(await firstFrame.evaluate(node => node.isConnected)).toBe(false);
  await firstFrame.evaluate(node => node.dispatchEvent(new Event('error')));
  await expect(dialog.locator('.demo-dialog__status')).toContainText('Loading the model interface');
  await expect(dialog.locator('iframe')).toHaveCount(1);
  await dialog.getByRole('button', { name: /Close/ }).click();
  await expect(dialog).not.toBeVisible();
  await expect(page.locator('.demo-dialog__mount iframe')).toHaveCount(0);
  await expect(opener).toBeFocused();
  await expect(page.locator('body')).not.toHaveClass(/demo-is-open/);
});

test('four project choices support keyboard selection, real playback and pause on switching', async ({ page }) => {
  await page.goto('/work.html');
  const brain = page.locator('#select-morphbrain');
  const liner = page.locator('#select-morphliner');
  const morpher = page.locator('#select-model-morpher');
  const fly = page.locator('#select-fly');
  for (const tab of [morpher, liner, fly, brain]) await expect(tab).toHaveAttribute('role', 'tab');
  await brain.focus();
  await brain.press('Home');
  await expect(morpher).toBeFocused();
  await expect(morpher).toHaveAttribute('aria-selected', 'true');
  await morpher.press('End');
  await expect(brain).toBeFocused();
  await expect(brain).toHaveAttribute('aria-selected', 'true');
  await brain.press('ArrowLeft');
  await expect(fly).toBeFocused();
  await expect(page.locator('#preview-fly #fly-preview')).toBeVisible();
  await fly.press('Home');
  await morpher.press('ArrowRight');
  await expect(liner).toHaveAttribute('aria-selected', 'true');
  await expect(liner).toBeFocused();
  await liner.press('Control+Home');
  await expect(liner).toHaveAttribute('aria-selected', 'true');
  const panel = page.locator('#preview-morphliner');
  await panel.getByRole('button', { name: 'Editor', exact: true }).click();
  await expect(panel.locator('[data-morphliner-panel="editor"]')).toBeVisible();
  await panel.getByRole('button', { name: 'Another scene', exact: true }).click();
  await expect(panel.locator('[data-morphliner-panel="render"]')).toBeVisible();
  await panel.getByRole('button', { name: 'Demo', exact: true }).click();
  const video = panel.locator('video');
  await panel.locator('.video-play').click();
  await expect.poll(() => video.evaluate(element => !element.paused)).toBe(true);
  await expect.poll(() => video.evaluate(element => element.currentTime)).toBeGreaterThan(0.1);
  await brain.click();
  await expect(page.locator('#preview-morphbrain')).toBeVisible();
  await expect(page.locator('.gallery-panel:not([hidden])')).toHaveCount(1);
  expect(await video.evaluate(element => element.paused)).toBe(true);
});

for (const width of [360, 1280]) {
  test(`Morphliner trainer comparison opens from Home at ${width}px`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/#work-morphliner',{waitUntil:'commit'});
    await expect(page).toHaveURL('/work/morphliner/');
    const link = page.getByRole('link', { name: 'Original comparison' });
    if (process.env.PORTFOLIO_REVIEW_CAPTURE) {
      await link.scrollIntoViewIfNeeded();
      await page.screenshot({ path: testInfo.outputPath(`home-${width}.png`) });
    }
    await link.click();
    await expect(page).toHaveURL(/work\.html#morphliner-shape-study$/);
    await expect(page.locator('#select-morphliner')).toHaveAttribute('aria-selected', 'true');
    const study = page.locator('#morphliner-shape-study');
    const comparison = study.locator('.morphliner-shape-study__pair');
    await expect(comparison).toBeVisible();
    await expect(comparison.getByRole('img')).toHaveCount(2);
    await expect.poll(() => comparison.locator('img').evaluateAll(images =>
      images.every(image => image.complete && image.naturalWidth === 1000 && image.alt.trim()),
    )).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);

    const summary = study.locator('summary');
    await summary.focus();
    await summary.press('Enter');
    await expect(comparison).toBeHidden();
    await summary.press('Enter');
    await expect(comparison).toBeVisible();
    if (process.env.PORTFOLIO_REVIEW_CAPTURE) {
      await study.screenshot({ path: testInfo.outputPath(`work-${width}.png`) });
    }
  });
}

test('the Morphliner trainer comparison is usable without JavaScript', async ({ browser }) => {
  const page = await browser.newPage({ javaScriptEnabled: false, reducedMotion: 'reduce' });
  try {
    await page.goto('/work.html#morphliner-shape-study');
    const study = page.locator('#morphliner-shape-study');
    const summary = study.locator('summary');
    await summary.focus();
    await summary.press('Enter');
    await expect(study.getByRole('img')).toHaveCount(2);
    await expect(study.getByText('Meshy original', { exact: true })).toBeVisible();
    await expect(study.getByText('Flexed copy', { exact: true })).toBeVisible();
  } finally {
    await page.close();
  }
});

test('actual MorphBrain interface clears the loading status and supports Escape from its frame', async ({ page }) => {
  await page.goto('/work.html');
  await page.locator('#select-morphbrain').click();
  const panel = page.locator('#preview-morphbrain');
  const comparison = panel.locator('#compare-input');
  await expect(comparison).toBeVisible();
  await comparison.focus();
  await comparison.press('End');
  await expect(comparison).toHaveValue('100');
  await expect.poll(() => panel.locator('.comparison').evaluate(element => element.style.getPropertyValue('--position'))).toBe('100%');
  const opener = panel.locator('[data-launch-demo]').first();
  await expect(opener).toBeVisible();
  await opener.click();
  const frame = page.frameLocator('.demo-dialog iframe');
  await expect(frame.locator('#root')).not.toBeEmpty({ timeout: 20_000 });
  await expect(page.locator('.demo-dialog__status')).toBeHidden({ timeout: 20_000 });
  await frame.locator('body').press('Escape');
  await expect(page.locator('.demo-dialog')).not.toBeVisible();
  await expect(page.locator('.demo-dialog__mount')).toBeEmpty();
});

test('theme persists on secondary pages and nested 404 offers valid recovery routes', async ({ page }) => {
  await page.goto('/third-party-notices.html');
  await page.getByRole('button', { name: /Switch to dark colour theme/ }).click();
  await page.goto('/licenses/');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  const missing = await page.goto('/missing/deep/path');
  expect(missing.status()).toBe(404);
  await expect(page.locator('html')).toHaveAttribute('data-light','night');
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content',/noindex/);
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
  for (const path of ['/', '/work/', '/blog/']) {
    await expect(page.locator(`main a[href="${path}"]`)).toBeVisible();
  }
});
