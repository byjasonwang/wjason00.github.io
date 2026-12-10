import { expect, test } from '@playwright/test';

const mentorship = ['research/naacl-mentorship/', 'NAACL 2027 Student Research Workshop mentorship'];
const anthropicLondon = ['blog/anthropic-in-london-ai-and-science/', 'Notes from Anthropic in London: AI and Science'];
const modelMorpher = ['blog/morphing-brain-meshes/', 'How do you morph two brain meshes with no matching vertices?'];
const pages = [
  mentorship,
  ['blog/', 'Research blog'],
  anthropicLondon,
  modelMorpher,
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
        await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://jasonwang.uk/' + path);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
        await page.screenshot({ path: testInfo.outputPath(path.replaceAll('/', '-') + width + '.png'), fullPage: true });
      });
    }
    test('follow the research and blog links at ' + width, async ({ page }, testInfo) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto('/work.html#supervised-title');
      const role = page.getByRole('link', { name: mentorship[1] });
      await expect(role).toHaveAttribute('href', './' + mentorship[0]);
      await page.locator('#supervised-work').evaluate(section => section.scrollIntoView({ behavior: 'instant' }));
      await page.screenshot({ path: testInfo.outputPath('work-' + width + '.png') });
      await role.press('Enter');
      await expect(page).toHaveURL('/' + mentorship[0]);
      await page.goto('/#about');
      await page.locator('.about__body').evaluate(section => section.scrollIntoView({ behavior: 'instant' }));
      await page.screenshot({ path: testInfo.outputPath('home-' + width + '.png') });
      await page.getByRole('link', { name: mentorship[1] }).press('Enter');
      await expect(page).toHaveURL('/' + mentorship[0]);
      await page.getByRole('link', { name: 'Research blog', exact: true }).press('Enter');
      await page.getByRole('link', { name: modelMorpher[1] }).press('Enter');
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(modelMorpher[1]);
    });
  }

  test('the withdrawn review is absent from the site and sitemap', async ({ request }) => {
    const slug = 'oxford-dbs-tractography';
    expect((await request.get('/research/' + slug + '/')).status()).toBe(404);
    for (const path of ['/', '/work.html', '/sitemap.xml']) {
      const response = await request.get(path);
      expect(response.ok()).toBe(true);
      expect(await response.text()).not.toMatch(/oxford-dbs-tractography|deep brain stimulation|DBS tractography/i);
    }
  });
});
