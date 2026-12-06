import { frameIndex, mountMorphViewer } from '../model-morpher/morph-cloud-viewer.js';

const story = document.querySelector('[data-morph-story]');
const stage = story.querySelector('.morph-story__stage');
const canvas = story.querySelector('[data-morph-canvas]');
const fallback = story.querySelector('[data-morph-fallback]');
const controls = story.querySelector('[data-morph-controls]');
const range = controls.querySelector('input[type="range"]');
const follow = controls.querySelector('[data-morph-follow]');
const readout = controls.querySelector('[data-morph-value]');
const steps = [...story.querySelectorAll('[data-morph-step]')];
const staticView = matchMedia('(prefers-reduced-motion: reduce), (max-height: 480px)');
const compact = matchMedia('(max-width: 760px)');
let scheduled = false;
let lastFrame;
let frameCount;

function updateReadout({ frame, t }) {
  if (!frameCount || frame === lastFrame) return;
  range.value = String(frame + 1);
  const weight = Number(t.toFixed(3));
  readout.textContent = `${frame + 1} of ${frameCount} · t = ${weight}`;
  range.setAttribute('aria-valuetext', `Surface ${frame + 1} of ${frameCount}, blend weight ${weight}`);
  lastFrame = frame;
}

function followScroll() {
  scheduled = false;
  if (!follow.checked || staticView.matches) return;

  const viewport = window.innerHeight;
  const bounds = story.getBoundingClientRect();
  if (bounds.top > viewport || bounds.bottom < 0) return;

  // Advance between the first and last readings of the three notes.
  const first = steps[0].getBoundingClientRect().top;
  const last = steps.at(-1).getBoundingClientRect().top;
  const readingLine = compact.matches ? viewport * 0.64
    : Number.parseFloat(getComputedStyle(stage).top) + viewport * 0.35 - 12;
  const frame = frameIndex((readingLine - first) / (last - first) * (frameCount - 1), frameCount);
  if (frame !== lastFrame) viewer.setFrame(frame);
}

function queueScroll() {
  if (scheduled || !follow.checked || staticView.matches) return;
  scheduled = true;
  requestAnimationFrame(followScroll);
}

function enable(state) {
  frameCount = state.frameCount;
  range.max = String(frameCount);
  updateReadout(state);
  canvas.hidden = false;
  fallback.hidden = true;
  controls.hidden = false;
  story.dataset.morphReady = 'true';
  follow.checked = !staticView.matches;

  range.addEventListener('input', () => {
    follow.checked = false;
    viewer.setFrame(range.valueAsNumber - 1);
  });
  follow.addEventListener('change', queueScroll);
  addEventListener('scroll', queueScroll, { passive: true });
  addEventListener('resize', queueScroll, { passive: true });
  staticView.addEventListener('change', event => {
    if (event.matches) follow.checked = false;
  });
  queueScroll();
}

const viewer = mountMorphViewer(canvas, {
  theme: 'dark',
  ghosts: false,
  onChange: updateReadout,
  onReady: enable,
});
viewer.ready.catch(() => {
  // The article already displays an endpoint image and links the full recording.
});
