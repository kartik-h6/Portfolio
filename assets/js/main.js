/* ==========================================================================
   main.js — module entry point
   Imported by every page. Orchestration plus the site-wide enhancements
   (progress bar, cursor, scanner reveals, lightbox).
   ========================================================================== */

/** Site-wide constants. */
export const SITE = Object.freeze({
  name: 'KARTIK H',
  origin: 'https://portfolio.techstudyhubcore.in',
  email: 'kartik.h6822@gmail.com',
  links: {
    linkedin: 'https://www.linkedin.com/in/kartik-h6',
    github: 'https://github.com/kartik-h6',
  },
});

const reduceMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function make(tag, className, html) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (html != null) el.innerHTML = html;
  return el;
}

/* --------------------------------------------------------------------------
   Scroll progress bar — fixed at the top, width tracks scroll position.
   -------------------------------------------------------------------------- */
function initProgress() {
  if (document.querySelector('.progress-bar')) return;
  const bar = make('div', 'progress-bar');
  bar.setAttribute('aria-hidden', 'true');
  document.body.append(bar);

  const update = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.width = (max > 0 ? Math.min((window.scrollY / max) * 100, 100) : 0) + '%';
  };
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  update();
}

/* --------------------------------------------------------------------------
   Custom cursor — a precise dot plus a trailing ring that grows over
   interactive elements. Fine pointers only; never on touch or reduced motion.
   -------------------------------------------------------------------------- */
function initCursor() {
  if (reduceMotion()) return;
  if (!window.matchMedia('(pointer: fine)').matches) return;
  if (document.querySelector('.cursor-dot')) return;

  const dot = make('div', 'cursor-dot');
  const ring = make('div', 'cursor-ring');
  dot.setAttribute('aria-hidden', 'true');
  ring.setAttribute('aria-hidden', 'true');
  document.body.append(dot, ring);

  const root = document.documentElement;
  root.classList.add('cursor-on');

  let mx = window.innerWidth / 2, my = window.innerHeight / 2;
  let rx = mx, ry = my;

  window.addEventListener('pointermove', (e) => {
    mx = e.clientX; my = e.clientY;
    dot.style.transform = `translate(${mx}px, ${my}px) translate(-50%, -50%)`;
  }, { passive: true });

  (function trail() {
    rx += (mx - rx) * 0.18;
    ry += (my - ry) * 0.18;
    ring.style.transform = `translate(${rx}px, ${ry}px) translate(-50%, -50%)`;
    requestAnimationFrame(trail);
  })();

  const HOT = 'a, button, .chip, .scanner[data-expand], .ticker';
  document.addEventListener('pointerover', (e) => {
    ring.classList.toggle('is-hot', !!(e.target.closest && e.target.closest(HOT)));
  });

  // give the native cursor back when the window is not focused
  window.addEventListener('blur', () => root.classList.remove('cursor-on'));
  window.addEventListener('focus', () => root.classList.add('cursor-on'));
}

/* --------------------------------------------------------------------------
   Lightbox — a native <dialog> in the top layer, so the browser supplies the
   focus trap, ::backdrop, Esc/back-gesture dismissal and focus return to the
   invoker. None of that is rebuilt here, and there is deliberately no role,
   aria-modal, focus management or scroll lock.
   -------------------------------------------------------------------------- */
function ensureLightbox() {
  let lb = document.getElementById('lightbox');
  if (lb) return lb;

  // The close button lives in a <form method="dialog">, so submitting it closes
  // the dialog natively — no click handler, no close() call.
  lb = make('dialog', 'lightbox',
    '<form method="dialog">' +
      '<button class="lightbox__close" type="submit" aria-label="Close enlarged image" autofocus>Close</button>' +
    '</form>' +
    '<img alt="">');
  lb.id = 'lightbox';
  lb.setAttribute('aria-label', 'Enlarged image');
  document.body.append(lb);

  // A click that lands on the dialog box itself (its padding, or the backdrop)
  // dismisses it; clicks on the image or the close button do not.
  lb.addEventListener('click', (e) => { if (e.target === lb) lb.close(); });
  return lb;
}

/* --------------------------------------------------------------------------
   Scanners.
   data-expand — opens the image full size in the scrollable lightbox. It is a
                 real control, so it gets role=button, a tabindex and a label.
   data-reveal — a decorative desaturate/reveal. It gets a CLICK toggle so it
                 works on touch (where :hover never fires), but no tabindex or
                 role: it is not a control and must not be a focus stop.
   -------------------------------------------------------------------------- */
function initScanners() {
  const boxes = document.querySelectorAll('.scanner');
  if (!boxes.length) return;
  const lb = ensureLightbox();

  boxes.forEach((box) => {
    const img = box.querySelector('img');
    if (!img) return;

    if (box.hasAttribute('data-expand')) {
      box.setAttribute('role', 'button');
      box.setAttribute('tabindex', '0');
      box.setAttribute('aria-label', (img.alt || 'Image') + ' — activate to view full size');

      const open = () => {
        const big = lb.querySelector('img');
        big.src = img.currentSrc || img.src;
        big.alt = img.alt || '';
        lb.showModal();
        lb.scrollTop = 0;
      };
      box.addEventListener('click', open);
      box.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); }
      });
    } else if (box.hasAttribute('data-reveal')) {
      // touch has no hover — let a tap toggle the reveal
      box.addEventListener('click', () => box.classList.toggle('is-revealed'));
    }
  });
}

/* --------------------------------------------------------------------------
   Boot
   The current-page marker is NOT set here: every page already hardcodes
   aria-current="page" on its own nav link, so the HTML is the single source.
   -------------------------------------------------------------------------- */
/* --------------------------------------------------------------------------
   Performance gate — one decision, made before anything paints, about whether
   the ambient motion layer is allowed to run. Everything decorative in
   animations.css keys off [data-perf="high"], so a slow device gets the still
   version with no layout difference at all.

   The signals are checked in order of confidence: an explicit reduced-motion
   request, then the browser's own admission of a slow update path, then
   core count and memory, and finally a real half-second of frames. The frame
   sample is the honest one — hardware hints can lie.
   -------------------------------------------------------------------------- */
function initPerf() {
  const root = document.documentElement;

  const addSunset = () => {
    if (document.querySelector('.sunset')) return;
    const layer = document.createElement('div');
    layer.className = 'sunset';
    layer.setAttribute('aria-hidden', 'true');
    document.body.insertBefore(layer, document.body.firstChild);
  };

  const tooSlow =
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
    window.matchMedia('(update: slow)').matches ||
    (navigator.hardwareConcurrency || 8) <= 4 ||
    (navigator.deviceMemory || 8) <= 4;

  if (tooSlow) {
    root.dataset.perf = 'low';
    addSunset();            // still added, so the DOM is identical either way
    return;
  }

  root.dataset.perf = 'high';
  addSunset();

  // Confirm with real frames — but only once the page has settled. Sampling
  // immediately measures parsing, layout and font loading, not the animation,
  // and would downgrade perfectly capable machines. Wait for load plus a beat,
  // then judge half a second of steady state.
  const probe = () => {
    let frames = 0;
    let start = 0;
    const sample = (t) => {
      if (!start) start = t;
      frames += 1;
      if (t - start < 500) { requestAnimationFrame(sample); return; }
      const fps = (frames / (t - start)) * 1000;
      if (fps < 50) root.dataset.perf = 'low';
    };
    requestAnimationFrame(sample);
  };
  if (document.readyState === 'complete') setTimeout(probe, 600);
  else window.addEventListener('load', () => setTimeout(probe, 600), { once: true });
}

function boot() {
  initPerf();
  initProgress();
  initCursor();
  initScanners();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot, { once: true });
} else {
  boot();
}
