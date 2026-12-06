import { expect, test } from '@playwright/test';

const article = '/blog/morphing-brain-meshes/';
const story = '[data-morph-story]';

test.describe('Model Morpher article', () => {
  test.skip(process.env.PORTFOLIO_SITE_ROOT !== '_site', 'The release build generates the article.');

  for (const width of [360, 1280]) {
    test(`scrolls through saved surfaces at ${width}px and allows keyboard override`, async ({ page }, testInfo) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(article);
      const canvas = page.locator(`${story} canvas`);
      const notes = page.locator('[data-morph-step]');
      const follow = page.getByRole('checkbox', { name: 'Follow scroll' });
      const slider = page.getByRole('slider', { name: 'Saved surface' });
      await expect(canvas).toBeVisible();
      await expect(follow).toBeChecked();

      async function readNote(index, frame, weight) {
        await notes.nth(index).evaluate((note, compact) => {
          const stage = document.querySelector('.morph-story__stage');
          const line = compact ? innerHeight * 0.64
            : Number.parseFloat(getComputedStyle(stage).top) + innerHeight * 0.35 - 12;
          window.scrollBy({ top: note.getBoundingClientRect().top - line + 4, behavior: 'instant' });
        }, width === 360);
        await expect(canvas).toHaveAttribute('data-frame', frame);
        await expect(canvas).toHaveAttribute('data-render-count', /^[1-9]/);
        await expect(slider).toHaveAttribute('aria-valuetext', weight);
      }

      await readNote(0, '0', 'Surface 1 of 30, blend weight 0');
      await page.screenshot({ path: testInfo.outputPath(`morph-start-${width}.png`) });
      await readNote(1, '15', 'Surface 16 of 30, blend weight 0.517');
      await expect(page.locator('.morph-story__stage')).toBeInViewport();
      expect(await page.locator('.morph-story__stage').evaluate(stage =>
        Math.abs(stage.getBoundingClientRect().top - parseFloat(getComputedStyle(stage).top))
      )).toBeLessThan(2);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await page.screenshot({ path: testInfo.outputPath(`morph-scroll-${width}.png`) });
      await readNote(2, '29', 'Surface 30 of 30, blend weight 1');
      await page.screenshot({ path: testInfo.outputPath(`morph-end-${width}.png`) });
      await slider.press('Home');
      await slider.press('ArrowRight');
      await expect(follow).not.toBeChecked();
      await expect(slider).toHaveAttribute('aria-valuetext', 'Surface 2 of 30, blend weight 0.034');
      await notes.first().scrollIntoViewIfNeeded();
      await expect(canvas).toHaveAttribute('data-frame', '1');
    });
  }

  test('keeps a manual slider under reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(article);
    const slider = page.getByRole('slider', { name: 'Saved surface' });
    await expect(slider).toBeVisible();
    await expect(page.getByRole('checkbox', { name: 'Follow scroll' })).toBeHidden();
    await slider.press('End');
    await expect(slider).toHaveAttribute('aria-valuetext', 'Surface 30 of 30, blend weight 1');
  });

  test('keeps the still, recording and both diagrams if point data fail to load', async ({ page }) => {
    await page.route('**/morph-cloud-data.js', route => route.abort());
    await page.goto(article);
    await expect(page.locator('[data-morph-fallback]')).toBeVisible();
    await expect(page.getByRole('slider', { name: 'Saved surface' })).toBeHidden();
    await expect(page.getByRole('link', { name: 'Watch the recording' }))
      .toHaveAttribute('href', '/assets/model-morpher/dentate-to-brain.mp4');
    for (const diagram of await page.locator('.morph-diagram img').all()) {
      await diagram.scrollIntoViewIfNeeded();
      await expect(diagram).toHaveJSProperty('naturalWidth', 960);
    }
  });
});
