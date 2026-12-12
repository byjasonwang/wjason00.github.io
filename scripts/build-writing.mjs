import { posts, research } from '../content/writing.mjs';

const origin = 'https://jasonwang.uk';
const escape = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const formatDate = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' });

function meshFigure() {
  return `<figure class="mesh-figure">
    <div class="mesh-plate">
      <div class="mesh-plate__heading"><span>Model Morpher</span><span data-mesh-name>Dentate gyrus</span></div>
      <img data-mesh-image src="/assets/portfolio/journey/morpher/f019.webp" width="1080" height="810" alt="Two curved arms of the mouse dentate gyrus mesh, seen from a fixed camera.">
    </div>
    <div class="mesh-controls" hidden>
      <div class="mesh-controls__header"><label for="mesh-frame">Explore the saved meshes</label><span data-mesh-count aria-hidden="true">01 / 30</span></div>
      <input id="mesh-frame" type="range" min="1" max="30" value="1" step="1" aria-valuetext="1 of 30, dentate gyrus">
      <div class="mesh-endpoints" aria-hidden="true"><span>Dentate gyrus</span><span>Whole mouse brain</span></div>
    </div>
    <figcaption>The intermediate meshes blend two independently scaled shapes. Atlas: Allen Mouse CCF via BrainGlobe. <a href="/assets/portfolio/model-morpher-capture.json">Capture record</a>.</figcaption>
  </figure>`;
}

function page(path, title, description, context, intro, body) {
  const name = escape(title);
  const summary = escape(description);
  const blogIndex = path === '/blog/';
  return `<!doctype html>
<html lang="en-GB">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; base-uri 'self'; object-src 'none'; form-action 'none'; connect-src 'none'">
  <title>${name} | Jason Wang</title>
  <meta name="description" content="${summary}">
  <meta name="author" content="Jason Wang">
  <link rel="canonical" href="${origin}${path}">
  <meta property="og:title" content="${name} | Jason Wang">
  <meta property="og:description" content="${summary}">
  <meta property="og:url" content="${origin}${path}">
  <meta property="og:type" content="${path === '/blog/' ? 'website' : 'article'}">
  <link rel="alternate" type="application/rss+xml" title="Jason Wang’s research blog" href="/blog/feed.xml">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="/styles.css">
  <link rel="stylesheet" href="/assets/portfolio/secondary.css">
  ${blogIndex ? '<link rel="stylesheet" href="/assets/portfolio/blog.css">' : ''}
  <script src="/theme.js"></script>
  <script src="/script.js" defer></script>
</head>
<body class="secondary-page${blogIndex ? ' blog-index' : ''}">
  <a class="skip-link" href="#main">Skip to main content</a>
  <header class="site-header"><div class="site-header__inner">
    <a class="site-name" href="/">Jason Wang<span class="site-name__detail">Neuroscience at UCL</span></a>
    <nav class="site-nav" aria-label="Portfolio"><a href="/work.html">Research</a><a href="/blog/">Blog</a></nav>
    <button class="theme-toggle" type="button" aria-label="Switch colour theme"><span class="theme-toggle__glyph" aria-hidden="true">◐</span></button>
  </div></header>
  <main class="legal-page" id="main" tabindex="-1">
    <header class="secondary-intro">
      <p class="page-context">${context}</p>
      <h1>${name}</h1>
      <p class="legal-page__lede">${escape(intro)}</p>
    </header>
    <div class="source-inventory">${body}</div>
  </main>
  <footer class="site-footer"><p class="site-footer__name">Jason Wang</p>
    <nav class="site-footer__links" aria-label="Site information"><a href="/">Portfolio</a><a href="/blog/">Research blog</a></nav>
  </footer>
</body>
</html>
`;
}

export function buildWriting(baseSitemap, researchPages = research, blogPosts = posts) {
  const files = new Map();
  const items = [];
  const links = [];
  const paths = [];

  function addPage(path, entry, context) {
    const filename = path.slice(1) + 'index.html';
    if (files.has(filename)) throw new Error('Duplicate writing URL: ' + path);
    files.set(filename, page(path, entry.title, entry.description, context, entry.intro, entry.body));
    paths.push(path);
  }

  function entryPath(section, slug) {
    if (typeof slug !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      throw new Error('Invalid writing slug: ' + slug);
    }
    return '/' + section + '/' + slug + '/';
  }

  for (const entry of researchPages) {
    addPage(entryPath('research', entry.slug), entry, 'Research · Jason Wang');
  }

  for (const post of [...blogPosts].sort((a, b) => b.date.localeCompare(a.date))) {
    const path = entryPath('blog', post.slug);
    const date = new Date(post.date + 'T00:00:00Z');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(post.date) || !Number.isFinite(date.getTime()) ||
        date.toISOString().slice(0, 10) !== post.date) throw new Error('Invalid post date: ' + post.date);
    const time = `<time datetime="${post.date}">${formatDate.format(date)}</time>`;
    addPage(path, post, 'Jason Wang · ' + time);
    const blurb = `<p class="page-context">${time}</p><h2><a href="${path}">${escape(post.title)}</a></h2><p>${escape(post.description)}</p>`;
    if (post.figure === 'model-morpher') {
      links.push(`<section class="blog-feature"><div class="blog-feature__copy">${blurb}</div>${meshFigure()}</section><script type="module" src="/assets/portfolio/blog-mesh.js"></script>`);
    } else {
      links.push(`<section>${blurb}</section>`);
    }
    const url = origin + path;
    items.push(`<item><title>${escape(post.title)}</title><link>${url}</link><guid>${escape(post.rssGuid ?? url)}</guid><pubDate>${date.toUTCString()}</pubDate><description>${escape(post.description)}</description></item>`);
  }

  const blog = {
    title: 'Research blog',
    description: 'Technical notes by Jason Wang, a neuroscience student at UCL, on the methods behind his public projects.',
    intro: 'Notes on the methods behind my projects in neuroscience and scientific software.',
    body: links.join('\n') + '\n<p><a href="/blog/feed.xml">Subscribe via RSS</a></p>',
  };
  addPage('/blog/', blog, 'Jason Wang · UCL Neuroscience');
  files.set('blog/feed.xml', `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel><title>Jason Wang’s research blog</title><link>${origin}/blog/</link>
<description>${escape(blog.description)}</description>
${items.join('\n')}
</channel></rss>
`);
  const urls = paths.map(path => `  <url><loc>${origin}${path}</loc></url>`).join('\n');
  if (!baseSitemap.includes('</urlset>')) throw new Error('Missing sitemap root');
  files.set('sitemap.xml', baseSitemap.replace('</urlset>', urls + '\n</urlset>'));
  return files;
}
