// Journey: an optional layer over the published homepage.
// Each project opens as a full-screen stage driven by scrolling through its real
// artefact. Without JavaScript, with reduced motion, on a phone-sized screen, or if a library
// fails to load, this file does nothing and the published page stands unchanged.
import { positions } from '../brain-surface-data.js';

const root = document.querySelector('.portal');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
// Phones, including landscape, read the page as an ordinary scroll: pinned stages that scrub a film
// turn a flick into minutes of swiping. Checked once at load, so rotating never reloads the page.
const phone = matchMedia('(max-width: 800px), (max-height: 500px)').matches;
const finePointer = matchMedia('(pointer: fine)').matches;
const here = new URL('./', import.meta.url).href;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const span = (t, a, b) => clamp((t - a) / (b - a));
const ease = t => 1 - Math.pow(1 - t, 3);
// Set once the visitor scrolls, taps or presses a key, from the first moment, so a link into
// #projects never moves them after they have started moving themselves (see showIndex in boot).
let visitorMoved = false;
['wheel', 'touchstart', 'pointerdown', 'keydown'].forEach(type => addEventListener(type, () => { visitorMoved = true; }, { passive: true, capture: true }));

function el(tag, className, attrs = {}) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  return node;
}
// A stage's visual sits in a slot. On wide screens the slot has no box of its own; on phones it is
// the row between the words and the controls, so the visual can never cover the text.
function slot(media) {
  const box = el('div', 'jr-slot');
  box.append(media);
  return box;
}
function loadScript(src) {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src; s.onload = resolve; s.onerror = reject;
    document.head.append(s);
  });
}
function gsapReady() {
  return new Promise(resolve => {
    if (root.dataset.motionLibrary) return resolve(root.dataset.motionLibrary);
    new MutationObserver((_, o) => {
      if (root.dataset.motionLibrary) { o.disconnect(); resolve(root.dataset.motionLibrary); }
    }).observe(root, { attributes: true, attributeFilter: ['data-motion-library'] });
  });
}

// Vertical offsets from the visible bounds of the 66 saved mesh mattes, smoothed
// over three adjacent frames. They centre the artwork without changing its scale.
const morpherCenterY = [
  -.020, -.020, -.020, -.020, -.020, -.020, -.020, -.020, -.020, -.020, -.020,
  -.020, -.020, -.020, -.020, -.020, -.020, -.020, -.019, -.016, -.009, .003,
  .017, .038, .060, .086, .109, .138, .160, .177, .184, .188, .186,
  .179, .166, .151, .137, .128, .119, .107, .092, .077, .065, .054,
  .045, .037, .030, .026, .023, .023, .023, .023, .023, .023, .023,
  .023, .023, .023, .023, .023, .023, .023, .023, .023, .023, .023,
];

// A real film as an image sequence. Scrolling picks the frame.
class Film {
  constructor(canvas, { dir, count, poster, details, centerY }) {
    Object.assign(this, { canvas, dir, count, centerY });
    this.ctx = canvas.getContext('2d');
    this.frames = new Array(count).fill(null);
    this.last = -1;
    this.started = false;
    this.loading = false;
    this.attempt = 0;
    this.displayedIndex = null;
    this.wrap = el('div', 'jr-film-wrap');
    this.poster = el('img', 'jr-film-poster', { src: poster, alt: 'Still from the recording; scroll preview is loading.', decoding: 'async' });
    this.status = el('div', 'jr-film-status', { role: 'status', 'aria-live': 'polite' });
    this.message = el('span');
    this.retry = el('button', 'jr-film-retry', { type: 'button' });
    this.retry.textContent = 'Retry';
    this.retry.addEventListener('click', () => this.load(true));
    this.details = el('a', 'jr-film-details', { href: details });
    this.details.textContent = 'Recording and details';
    this.status.append(this.message, this.retry, this.details);
    canvas.before(this.wrap);
    this.wrap.append(this.poster, canvas, this.status);
    // Visibility preserves the canvas box for measurement without its opaque backing
    // hiding the saved poster before any real recording frame has been drawn.
    canvas.style.visibility = 'hidden';
    this.setState('loading');
  }
  setState(state) {
    this.state = state;
    this.wrap.dataset.state = state;
    this.status.hidden = state === 'ready';
    this.retry.hidden = state !== 'failed';
    this.details.hidden = state !== 'failed';
    this.message.textContent = state === 'failed' ? 'Preview unavailable. Showing the saved poster.' : 'Loading recording preview…';
    this.poster.alt = state === 'failed' ? 'Still from the recording; the scroll preview is unavailable.' : 'Still from the recording; scroll preview is loading.';
    this.onChange?.();
  }
  url(i) { return `${here}${this.dir}/f${String(i + 1).padStart(3, '0')}.webp${this.attempt ? `?retry=${this.attempt}` : ''}`; }
  async fetch(i) {
    if (this.frames[i]) return;
    const img = new Image();
    img.src = this.url(i);
    let timeout;
    try {
      await Promise.race([img.decode(), new Promise((_, reject) => { timeout = setTimeout(() => reject(new Error('Frame timed out')), 12000); })]);
      this.frames[i] = img;
      this.last = -1;
      this.draw(this.progress || 0);
    }
    catch { /* A missing frame falls back to its nearest neighbour. */ }
    finally { clearTimeout(timeout); }
  }
  // Evenly spaced frames first, so a fast scroll always has something to show.
  async load(retry = false) {
    if (this.loading || (this.started && !retry)) return;
    this.started = true; this.loading = true;
    if (retry) this.attempt++;
    if (this.displayedIndex === null) this.setState('loading');
    if (!this.ctx) { this.loading = false; this.setState('failed'); return; }
    // Retry missing frames only; successful frames remain available throughout.
    const attempted = new Set([0]);
    await this.fetch(0); this.draw(this.progress || 0);
    for (const step of [16, 8, 4, 2, 1]) {
      const batch = [];
      for (let i = 0; i < this.count; i += step) if (!this.frames[i] && !attempted.has(i)) { batch.push(i); attempted.add(i); }
      for (let k = 0; k < batch.length; k += 6) await Promise.all(batch.slice(k, k + 6).map(i => this.fetch(i)));
      this.last = -1; this.draw(this.progress || 0);
    }
    this.loading = false;
    if (this.displayedIndex === null) this.setState('failed');
  }
  nearest(i) {
    for (let d = 0; d < this.count; d++) {
      if (this.frames[i - d]) return this.frames[i - d];
      if (this.frames[i + d]) return this.frames[i + d];
    }
    return null;
  }
  size() {
    const dpr = Math.min(1.5, devicePixelRatio || 1);
    const w = Math.round(this.canvas.clientWidth * dpr), h = Math.round(this.canvas.clientHeight * dpr);
    if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; this.last = -1; }
  }
  draw(p) {
    this.progress = p;
    if (!this.ctx) return;
    const i = Math.round(clamp(p) * (this.count - 1));
    this.size();
    if (i === this.last) return;
    const img = this.nearest(i);
    if (!img || !this.canvas.width || !this.canvas.height) return;
    const { width: W, height: H } = this.canvas, s = Math.min(W / img.naturalWidth, H / img.naturalHeight);
    const w = img.naturalWidth * s, h = img.naturalHeight * s;
    const index = this.frames.indexOf(img);
    const y = (H - h) / 2 + (this.centerY?.[index] ?? 0) * h;
    this.ctx.clearRect(0, 0, W, H);
    this.ctx.drawImage(img, (W - w) / 2, y, w, h);
    this.last = this.frames[i] ? i : -1;
    this.displayedIndex = index;
    this.canvas.style.visibility = 'visible';
    this.poster.hidden = true;
    if (this.state !== 'ready') this.setState('ready');
    else this.onChange?.();
  }
}

// Draw the same points and camera path when WebGL is unavailable or loses its context.
// A canvas cannot change context type, so replace only this decorative canvas.
function canvasDive(canvas) {
  const replacement = canvas.cloneNode(false);
  canvas.replaceWith(replacement);
  const ctx = replacement.getContext('2d');
  if (!ctx) return null;
  replacement.dataset.renderer = 'canvas2d';
  return p => {
    const r = replacement.getBoundingClientRect(), dpr = Math.min(1.5, devicePixelRatio || 1);
    const w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
    if (replacement.width !== w || replacement.height !== h) { replacement.width = w; replacement.height = h; }
    ctx.clearRect(0, 0, w, h);
    const t = ease(p), light = span(p, .3, .5), yaw = -.45 + 1.1 * t, pitch = -.16 + .28 * t;
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const z = 3.2 - 3.12 * Math.pow(span(p, 0, .66), 1.35), scale = 4 * Math.min(w, h) * .4 / (h / 2);
    const alpha = (.6 + .4 * span(p, 0, .1)) * (1 - span(p, .54, .66));
    const max = Math.max(70, Math.min(w, h) * .19);
    ctx.fillStyle = `rgb(${(.063 + light * .78) * 255},${(.216 + light * .68) * 255},${(.184 + light * .72) * 255})`;
    for (let i = 0; i < positions.length; i += 3) {
      const ax = cy * positions[i] + sy * positions[i + 2], az = -sy * positions[i] + cy * positions[i + 2];
      const ry = cp * positions[i + 1] - sp * az, rz = sp * positions[i + 1] + cp * az;
      const d = z - rz;
      if (d <= .02) continue;
      const k = 1 / d, x = ax * k * scale / (w / h), y = ry * k * scale;
      // WebGL clips point centres before rasterising their circles.
      if (Math.abs(x) > 1 || Math.abs(y) > 1) continue;
      const fade = span(d, .06, .55);
      ctx.globalAlpha = fade * fade * (3 - 2 * fade) * alpha;
      ctx.beginPath();
      ctx.arc((.5 + .5 * x) * w, (.5 - .5 * y) * h, clamp(22 * dpr * k * k, 1, max) / 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  };
}

// The hero's own 4,096 points, entered by the camera. Interface artwork, as in the hero.
// The points start partly visible: the opening follows the Recently section, not the full-screen
// hero, so with nothing drawn it scrolls in as an empty screen.
function diveLayer(canvas, onFailure) {
  const floor = .6;
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true });
  if (!gl) return canvasDive(canvas);
  const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const program = gl.createProgram();
  gl.attachShader(program, shader(gl.VERTEX_SHADER, `
    attribute vec3 aP; uniform float uZ,uYaw,uPitch,uScale,uAspect,uPix,uAlpha,uMax; varying float vFade;
    void main(){
      float cy=cos(uYaw),sy=sin(uYaw),cp=cos(uPitch),sp=sin(uPitch);
      vec3 a=vec3(cy*aP.x+sy*aP.z,aP.y,-sy*aP.x+cy*aP.z);
      vec3 r=vec3(a.x,cp*a.y-sp*a.z,sp*a.y+cp*a.z);
      float d=uZ-r.z;
      float k=d>.02?1./d:0.;
      gl_Position=d>.02?vec4(r.x*k*uScale/uAspect,r.y*k*uScale,0.,1.):vec4(3.,3.,0.,1.);
      gl_PointSize=clamp(uPix*k*k,1.,uMax);
      vFade=smoothstep(.06,.55,d)*uAlpha;
    }`));
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, `
    precision mediump float; uniform vec3 uColor; varying float vFade;
    void main(){
      float d=length(gl_PointCoord-.5);
      float a=smoothstep(.5,.46,d)*vFade;
      gl_FragColor=vec4(uColor*a,a);
    }`));
  gl.linkProgram(program); gl.useProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return canvasDive(canvas);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, positions, gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(program, 'aP');
  gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 3, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const u = n => gl.getUniformLocation(program, n);
  const count = positions.length / 3;
  canvas.dataset.renderer = 'webgl';
  let fallback = null, lastProgress = 0;
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    fallback = canvasDive(canvas);
    if (fallback) fallback(lastProgress);
    else onFailure();
  }, { once: true });
  return p => {
    lastProgress = p;
    if (fallback) return fallback(p);
    const r = canvas.getBoundingClientRect(), dpr = Math.min(1.5, devicePixelRatio || 1);
    const w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    const t = ease(p), light = span(p, .3, .5);
    gl.uniform1f(u('uZ'), 3.2 - 3.12 * Math.pow(span(p, 0, .66), 1.35));
    gl.uniform1f(u('uAlpha'), (floor + (1 - floor) * span(p, 0, .1)) * (1 - span(p, .54, .66)));
    gl.uniform1f(u('uYaw'), -.45 + 1.1 * t);
    gl.uniform1f(u('uPitch'), -.16 + .28 * t);
    gl.uniform1f(u('uScale'), 4 * Math.min(w, h) * .4 / (h / 2));
    gl.uniform1f(u('uAspect'), w / h);
    gl.uniform1f(u('uPix'), 22 * dpr);
    gl.uniform1f(u('uMax'), Math.max(70, Math.min(w, h) * .19));
    gl.uniform3f(u('uColor'), .063 + light * .78, .216 + light * .68, .184 + light * .72);
    gl.drawArrays(gl.POINTS, 0, count);
  };
}

function buildStage(article, { key, head, label, limit }) {
  const stage = el('div', `jr-stage jr-${key}`), pin = el('div', 'jr-pin'), copy = el('div', 'jr-copy');
  head.forEach(node => node && copy.append(node));
  const sheet = el('div', 'jr-sheet', { id: `sheet-${key}`, tabindex: '-1' });
  while (article.firstChild) sheet.append(article.firstChild);
  const skip = el('a', 'jr-skip', { href: `#sheet-${key}` });
  skip.textContent = label || 'Skip to the details';
  const clock = el('p', 'jr-clock', { 'aria-hidden': 'true' });
  pin.append(copy, clock, skip); stage.append(pin); article.append(stage, sheet);
  // A limit belongs beside its claim, so the stage shows it as well as the sheet.
  if (limit) { const copyOf = sheet.querySelector(limit)?.cloneNode(true); if (copyOf) { copyOf.classList.add('jr-limit'); copy.append(copyOf); } }
  return { key, stage, pin, copy, sheet, skip, clock, t: 0, cur: 0, active: false };
}

async function boot() {
  if ((await gsapReady()) !== 'gsap') return;
  await loadScript(`${here}vendor/ScrollTrigger.min.js`);
  if (finePointer) await loadScript(`${here}vendor/lenis.min.js`);
  const { gsap, ScrollTrigger, Lenis } = window;
  gsap.registerPlugin(ScrollTrigger);
  document.documentElement.classList.add('has-journey');

  // Lenis only smooths wheel input for the scrubbed stages; touch and keyboard stay native.
  let lenis = null;
  if (Lenis) {
    lenis = new Lenis({ lerp: .11, smoothWheel: true, allowNestedScroll: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(time => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  const opening = root.querySelector('.portal-opening');
  const nav = root.querySelector('.portal-wayfinder');
  const scenes = {
    morpher: root.querySelector('#work-model-morpher'),
    morphliner: root.querySelector('#work-morphliner'),
    eeg: root.querySelector('#work-g27'),
    fly: root.querySelector('#work-fly'),
    brain: root.querySelector('#work-morphbrain')
  };

  // The wayfinder floats over the stages instead of reserving a strip of the page.
  const way = el('div', 'jr-way'); root.prepend(way); way.append(nav);

  // Height of the small viewport (100svh) in pixels. On phones a pin is the large viewport, so
  // measuring the sheet's overlap with the pin's height would cut each stage's scroll short.
  const probe = el('div', 'jr-probe', { 'aria-hidden': 'true' }); root.append(probe);
  const small = () => probe.offsetHeight || innerHeight;

  const stages = [];

  // Opening: enter the hero's point surface.
  const dive = { key: 'dive', stage: opening, pin: el('div', 'jr-pin'), copy: el('div', 'jr-copy'), t: 0, cur: 0, active: false };
  opening.classList.add('jr-stage', 'jr-dive');
  [...opening.children].forEach(node => dive.copy.append(node));
  const diveCanvas = el('canvas', 'jr-gl', { 'aria-hidden': 'true' });
  dive.pin.append(diveCanvas, dive.copy); opening.append(dive.pin);
  let drawDive;
  try { drawDive = diveLayer(diveCanvas, () => { drawDive = null; dive.render(dive.cur); }); }
  catch { drawDive = canvasDive(diveCanvas); }
  dive.render = p => {
    drawDive?.(p);
    const dark = drawDive ? span(p, .34, .54) : 1;
    dive.pin.style.setProperty('--dark', dark.toFixed(3));
    dive.copy.style.opacity = drawDive ? span(p, .62, .76).toFixed(3) : '1';
    dive.copy.style.transform = `translate3d(0,${((1 - ease(span(p, .62, .8))) * 28).toFixed(1)}px,0)`;
    // Faded out, the copy stays readable by screen readers and reachable by keyboard; only pointers skip it.
    dive.copy.style.pointerEvents = !drawDive || p > .6 ? 'auto' : 'none';
  };
  stages.push(dive);

  // Model Morpher: the 5.5 s recording, dentate gyrus to whole brain.
  {
    const s = buildStage(scenes.morpher, { key: 'morpher', label: 'Inspect the mesh', limit: '.portal-limit', head: [scenes.morpher.querySelector('.portal-morpher-head')] });
    const canvas = el('canvas', 'jr-film', { 'aria-hidden': 'true' }); s.pin.prepend(slot(canvas));
    const film = new Film(canvas, {
      dir: 'morpher', count: 66, centerY: morpherCenterY,
      poster: '/assets/portfolio/spatial/portal-media/morpher-middle.jpg', details: `#${s.sheet.id}`
    });
    film.onChange = () => {
      s.clock.textContent = film.displayedIndex === null ? 'Poster preview · 5.5 s recording' : `${(film.displayedIndex / (film.count - 1) * 5.5).toFixed(1)} / 5.5 s of the recording`;
    };
    film.onChange();
    s.load = () => film.load();
    s.render = p => film.draw(span(p, .06, .94));
    stages.push(s);
  }

  // Morphliner: the camera move before the title card. The sheet has the full export.
  {
    const s = buildStage(scenes.morphliner, { key: 'morphliner', label: 'Editor and film', head: [scenes.morphliner.querySelector('.morphliner-head')] });
    const canvas = el('canvas', 'jr-film', { 'aria-hidden': 'true' });
    const screen = slot(canvas); s.pin.prepend(screen);
    const secondsPerFrame = 4 / 30; // The saved sequence samples every fourth frame of the 30fps export.
    const film = new Film(canvas, {
      dir: 'morphliner', count: 33, poster: '/assets/portfolio/spatial/studio-media/morphliner-export.jpg', details: `#${s.sheet.id}`
    });
    const excerpt = `${((film.count - 1) * secondsPerFrame).toFixed(1)} s camera excerpt`;
    film.onChange = () => {
      s.clock.textContent = film.displayedIndex === null ? `Poster preview · ${excerpt}` : `${(film.displayedIndex * secondsPerFrame).toFixed(1)} / ${excerpt}`;
    };
    film.onChange();
    s.load = () => film.load();
    s.render = p => {
      screen.style.setProperty('--screen-scale', (.94 + .06 * ease(span(p, 0, .16))).toFixed(4));
      film.draw(span(p, .13, .93));
    };
    stages.push(s);
  }

  // EEG: the team's figure, unchanged, uncovered along its own time axis.
  {
    const s = buildStage(scenes.eeg, { key: 'eeg', limit: '.portal-limit', head: [scenes.eeg.querySelector('header')] });
    const figure = s.sheet.querySelector('.portal-eeg-figure'), img = figure.querySelector('img');
    const wrap = el('div', 'jr-reveal'), edge = el('i', 'jr-edge');
    img.loading = 'eager';
    img.before(wrap); wrap.append(img, edge); s.pin.prepend(slot(figure));
    s.render = p => {
      const x = 8 + 92 * clamp(p / .92);
      img.style.clipPath = `inset(0 ${(100 - x).toFixed(2)}% 0 0)`;
      edge.style.left = `${x.toFixed(2)}%`;
      edge.style.opacity = (1 - span(p, .86, .94)).toFixed(3);
    };
    stages.push(s);
  }

  // Fly: illuminate the original projection while keeping the two neurons fixed.
  {
    const s = buildStage(scenes.fly, { key: 'fly', label: 'See paired results', head: [scenes.fly.querySelector('.fly-head')] });
    const portrait = el('img', 'jr-neuron-portrait', {
      src: '/assets/portfolio/spatial/fly-media/neuron-portrait-web.svg', width: '570', height: '480',
      alt: 'Roundup in violet and MN9 in teal, shown in their shared FlyWire source projection.', loading: 'lazy', decoding: 'async'
    });
    const wrap = el('div', 'jr-neurons'); wrap.append(portrait); s.pin.prepend(slot(wrap));
    const legend = s.sheet.querySelector('.fly-neuron-key').cloneNode(true);
    legend.classList.add('jr-clock', 'jr-neuron-key');
    s.clock.replaceWith(legend);
    s.render = p => {
      portrait.style.opacity = (.82 + .18 * ease(span(p, .08, .65))).toFixed(3);
    };
    stages.push(s);
  }

  // MorphBrain: the saved field gives way to the identities computed from it.
  {
    const s = buildStage(scenes.brain, { key: 'brain', label: 'Explore the model', limit: '.portal-limit', head: [scenes.brain.querySelector('header')] });
    const wrap = el('div', 'jr-fields', { role: 'img', 'aria-label': 'Signal fields and assigned regions on the same saved model grid.' });
    const field = el('img', 'is-field', { src: '/assets/portfolio/morphbrain-field.svg', alt: '', loading: 'lazy', decoding: 'async' });
    const regions = el('img', 'is-regions', { src: '/assets/portfolio/morphbrain-regions.svg', alt: '', loading: 'lazy', decoding: 'async' });
    const edge = el('i', 'jr-edge'); wrap.append(field, regions, edge); s.pin.prepend(slot(wrap));
    s.render = p => {
      const x = 100 * span(p, .15, .8);
      regions.style.clipPath = `inset(0 ${(100 - x).toFixed(2)}% 0 0)`;
      edge.style.left = `${x.toFixed(2)}%`;
      edge.style.opacity = x > 1 && x < 99 ? 1 : 0;
      s.clock.textContent = x < 1 ? 'Signal fields on the saved grid' : x > 99 ? 'Assigned regions on the saved grid' : 'Regions and fields on one grid';
    };
    stages.push(s);
  }

  ScrollTrigger.create({
    trigger: scenes.morpher, start: 'top 20%', endTrigger: scenes.brain, end: 'bottom 40%',
    toggleClass: { targets: way, className: 'is-shown' }
  });

  // Scroll drives each stage; a small lerp keeps touch scrubbing from stepping.
  const nearby = new IntersectionObserver(entries => {
    entries.forEach(entry => { if (entry.isIntersecting) stages.find(s => s.stage === entry.target)?.load?.(); });
  }, { rootMargin: '150% 0px' });

  stages.forEach(s => {
    nearby.observe(s.stage);
    s.st = ScrollTrigger.create({
      trigger: s.stage, start: 'top top',
      // The scrub ends where the next sheet, which overlaps the stage by 100svh, starts to rise.
      end: () => `+=${Math.max(1, s.stage.offsetHeight - s.pin.offsetHeight - small())}`,
      onUpdate: self => { s.t = self.progress; },
      onToggle: self => { s.active = self.isActive; },
      onRefresh: self => { s.t = self.progress; }
    });
    // The stage settles back as its sheet rises over it.
    if (s.sheet) gsap.to(s.pin, {
      scale: .94, ease: 'none',
      scrollTrigger: { trigger: s.sheet, start: 'top bottom', end: 'top top', scrub: true }
    });
    s.render(0);
    s.skip?.addEventListener('click', event => {
      event.preventDefault();
      const top = s.sheet.getBoundingClientRect().top + scrollY;
      if (lenis) lenis.scrollTo(top, { duration: 1 }); else scrollTo({ top, behavior: 'smooth' });
      s.sheet.focus({ preventScroll: true });
      history.pushState(null, '', `#${s.sheet.id}`);
    });
  });

  gsap.ticker.add(() => {
    for (const s of stages) {
      if (Math.abs(s.t - s.cur) < .0004) continue;
      s.cur += (s.t - s.cur) * (lenis ? .5 : .22);
      s.render(s.cur);
    }
  });

  // On narrow screens the wayfinder scrolls, so keep the current project in view.
  const links = [...nav.querySelectorAll('a')];
  new MutationObserver(() => {
    const current = links.find(link => link.hasAttribute('aria-current'));
    if (current) nav.scrollTo({ left: current.offsetLeft - (nav.clientWidth - current.offsetWidth) / 2, behavior: 'smooth' });
  }).observe(nav, { subtree: true, attributes: true, attributeFilter: ['aria-current'] });

  // The project index sits at the end of the opening. Links to #projects, and keyboard focus moving
  // into the index, go to the point where it is fully shown instead of the dark start of the dive.
  const showIndex = smooth => {
    if (!dive.st) return;
    const top = dive.st.start + (dive.st.end - dive.st.start) * .82;
    if (lenis) lenis.scrollTo(top, smooth ? { duration: 1 } : { immediate: true });
    else scrollTo({ top, behavior: smooth ? 'smooth' : 'auto' });
  };
  dive.copy.addEventListener('focusin', event => {
    if (event.target.matches(':focus-visible') && (dive.t < .62 || dive.t > .95)) showIndex(false);
  });
  document.querySelectorAll('a[href="#projects"]').forEach(link => link.addEventListener('click', event => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    showIndex(event.detail !== 0);
    history.pushState(null, '', '#projects');
    if (event.detail === 0) {
      const heading = dive.copy.querySelector('h2');
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
  }));

  // A link into #projects lands while late fonts or images may still shift the layout above the
  // opening, so land again once they settle, unless the visitor has scrolled, tapped or pressed a key.
  const openedAtIndex = location.hash === '#projects';
  const settle = () => { ScrollTrigger.refresh(); if (openedAtIndex && !visitorMoved) showIndex(false); };
  document.fonts?.addEventListener?.('loadingdone', settle);
  addEventListener('load', settle);
  ScrollTrigger.refresh();
  // The layout has grown, so a link into the page must land where it was aimed.
  if (openedAtIndex) { if (!visitorMoved) showIndex(false); }
  else if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'auto' });
  document.documentElement.dataset.journey = 'ready';
}

if (root && phone) document.documentElement.dataset.journey = 'flow';
else if (root && !reduce.matches) boot().catch(error => {
  document.documentElement.classList.remove('has-journey');
  document.documentElement.dataset.journey = 'failed';
  console.warn('Journey layer did not start; the published page remains.', error);
});
reduce.addEventListener('change', () => location.reload());
