// Phone chapter bar. On phone-sized screens the five project tabs can be wider than the screen.
// Mark the bar when it scrolls sideways (phone.css then fades its right edge), and keep the tab for
// the current project in view as portal.js moves aria-current while the page scrolls.
const phone = matchMedia('(max-width: 800px), (max-height: 500px)').matches;
const bar = document.querySelector('.portal-wayfinder');

if (phone && bar) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const fit = () => bar.classList.toggle('is-overflowing', bar.scrollWidth > bar.clientWidth + 1);
  fit();
  addEventListener('resize', fit, { passive: true });

  new MutationObserver(() => {
    const tab = bar.querySelector('[aria-current="location"]');
    if (!tab || bar.scrollWidth <= bar.clientWidth + 1) return;
    const left = tab.offsetLeft - (bar.clientWidth - tab.offsetWidth) / 2;
    bar.scrollTo({ left, behavior: reduce.matches ? 'auto' : 'smooth' });
  }).observe(bar, { subtree: true, attributes: true, attributeFilter: ['aria-current'] });
}
