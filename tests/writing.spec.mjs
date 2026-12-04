import { expect, test } from '@playwright/test';

const pages = [
  ['research/naacl-mentorship/', 'NAACL 2027 Student Research Workshop mentorship'],
  ['research/oxford-dbs-tractography/', 'Oxford collaboration on deep brain stimulation in Parkinson’s disease'],
  ['blog/', 'Research blog'],
  ['blog/morphing-brain-meshes/', 'How do you morph two brain meshes with no matching vertices?'],
];

test.describe('published writing', () => {
  test.skip(process.env.PORTFOLIO_SITE_ROOT !== '_site', 'The release build generates the writing pages.');
  test.use({ javaScriptEnabled: false, reducedMotion: 'reduce' });
  for (const width of [360, 1280]) {
    for (const [path, title] of pages) {
      test(path + ' remains readable at ' + width, async ({ page }, testInfo) => {
        await page.setViewportSize({ width, height: 800 });
        expect((await page.goto('/' + path)).ok()).toBe(true);
        await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
        await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://wjason00.github.io/' + path);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
        await page.screenshot({ path: testInfo.outputPath(path.replaceAll('/', '-') + width + '.png'), fullPage: true });
      });
    }
    test('follow the research and blog links at ' + width, async ({ page }, testInfo) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto('/work.html#supervised-title');
      const role = page.getByRole('link', { name: 'DBS tractography review' });
      await expect(role).toHaveAttribute('href', './research/oxford-dbs-tractography/');
      await page.locator('#supervised-work').evaluate(section => section.scrollIntoView({ behavior: 'instant' }));
      await page.screenshot({ path: testInfo.outputPath('work-' + width + '.png') });
      await role.press('Enter');
      await expect(page).toHaveURL(/\/research\/oxford-dbs-tractography\/$/);
      await page.goto('/#about');
      await page.locator('.about__body').evaluate(section => section.scrollIntoView({ behavior: 'instant' }));
      await page.screenshot({ path: testInfo.outputPath('home-' + width + '.png') });
      await page.getByRole('link', { name: /NAACL 2027/ }).press('Enter');
      await expect(page).toHaveURL(/\/research\/naacl-mentorship\/$/);
      await page.getByRole('link', { name: 'Research blog', exact: true }).press('Enter');
      await page.getByRole('link', { name: pages[3][1] }).press('Enter');
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(pages[3][1]);
    });
  }
});
