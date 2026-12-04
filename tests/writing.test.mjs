import assert from 'node:assert/strict';
import test from 'node:test';
import { buildWriting } from '../scripts/build-writing.mjs';

const sitemap = '<urlset><url><loc>https://jasonwang.uk/</loc></url></urlset>';
const oldPost = {
  slug: 'first-note', date: '2026-01-01', title: 'A & B', description: 'Old note',
  intro: 'Opening', body: '<p>Post body</p>',
};
const newPost = { ...oldPost, slug: 'next-note', date: '2026-12-01', title: 'Later note' };

test('adding a post generates the page and updates discovery files newest first', () => {
  const files = buildWriting(sitemap, [], [oldPost, newPost]);
  for (const path of ['blog/index.html', 'blog/feed.xml']) {
    const output = files.get(path);
    assert.ok(output.includes('A &amp; B'));
    assert.ok(output.indexOf('Later note') >= 0 && output.indexOf('Later note') < output.indexOf('A &amp; B'));
  }
  for (const post of [oldPost, newPost]) {
    const url = 'https://jasonwang.uk/blog/' + post.slug + '/';
    assert.ok(files.get('blog/' + post.slug + '/index.html').includes('rel="canonical" href="' + url + '"'));
    assert.ok(files.get('sitemap.xml').includes('<loc>' + url + '</loc>'));
  }
  assert.ok(files.get('sitemap.xml').includes('<loc>https://jasonwang.uk/</loc>'));
});

test('the published post retains its RSS identifier when its canonical host changes', () => {
  const feed = buildWriting(sitemap).get('blog/feed.xml');
  assert.ok(feed.includes('<link>https://jasonwang.uk/blog/morphing-brain-meshes/</link>'));
  assert.ok(feed.includes('<guid>https://wjason00.github.io/blog/morphing-brain-meshes/</guid>'));
});

test('invalid dates, duplicate routes and invalid output paths fail the build', () => {
  assert.throws(() => buildWriting(sitemap, [], [oldPost, oldPost]), /Duplicate/);
  assert.throws(() => buildWriting(sitemap, [], [{ ...oldPost, date: '2026-02-30' }]), /date/);
  assert.throws(() => buildWriting(sitemap, [], [{ ...oldPost, slug: '../out' }]), /slug/);
  assert.throws(() => buildWriting(sitemap, [], [{ ...oldPost, slug: undefined }]), /slug/);
});
