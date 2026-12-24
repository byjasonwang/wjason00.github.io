import { expect, test } from '@playwright/test';

test.skip(process.env.PORTFOLIO_SITE_ROOT !== '_site', 'The blog is generated at build time.');
test.use({ reducedMotion: 'reduce' });

for (const [width, colorScheme] of [[360, 'dark'], [1280, 'dark'], [360, 'light'], [1280, 'light']]) {
  test(`blog mesh at ${width} in ${colorScheme}`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 850 });
    await page.emulateMedia({ colorScheme });
    await page.goto('/blog/');
    const slider = page.getByRole('slider', { name: 'Explore the saved meshes' });
    const image = page.locator('[data-mesh-image]');
    await expect(slider).toBeVisible();
    await image.evaluate(img => img.decode());
    await page.evaluate(() => document.fonts.ready);
    const fits = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
    expect(fits).toBe(true);
    await page.screenshot({ path: testInfo.outputPath(`blog-${width}-${colorScheme}.png`), fullPage: true });
    for (const [key, file, label] of [
      ['End', '048', '30 of 30, whole mouse brain'],
      ['Home', '019', '1 of 30, dentate gyrus'],
      ['ArrowRight', '020', '2 of 30, intermediate mesh'],
    ]) {
      await slider.press(key);
      await expect(image).toHaveAttribute('src', new RegExp('f' + file + '\\.webp$'));
      await expect(slider).toHaveAttribute('aria-valuetext', label);
    }
    await page.getByRole('link', { name: /How do you morph/ }).click();
    await expect(page).toHaveURL(/\/blog\/morphing-brain-meshes\/$/);
    await expect(page.getByRole('slider')).toHaveCount(0);
  });
}

test.describe('static fallback', () => {
  test.use({ javaScriptEnabled: false });
  test('shows the real starting mesh and keeps the article reachable', async ({ page }) => {
    await page.goto('/blog/');
    await expect(page.getByRole('img', { name: /dentate gyrus/ })).toBeVisible();
    await expect(page.getByRole('slider')).toHaveCount(0);
    await page.getByRole('link', { name: /How do you morph/ }).press('Enter');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/How do you morph/);
  });
});
