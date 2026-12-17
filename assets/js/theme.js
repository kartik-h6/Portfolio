/* ==========================================================================
   theme.js — colour theme with persistence
   Reads/writes data-theme on <html>.

   Defaults to DARK: this brand is dark-first (cyan-on-indigo), so we do not
   follow the OS preference on a first visit — a light OS setting would
   otherwise flip the whole site.

   The control is a sun/moon symbol drawn in CSS from data-theme, so this file
   only maintains the accessible name and pressed state. The button's own text
   stays in the DOM as a fallback but is collapsed to zero size by CSS.
   ========================================================================== */

const STORAGE_KEY = 'kh-theme';
const root = document.documentElement;

function preferred() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved === 'light' || saved === 'dark') return saved;
  return 'dark';
}

function apply(theme) {
  root.dataset.theme = theme;
  root.style.colorScheme = theme;

  document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
    const next = theme === 'light' ? 'dark' : 'light';
    btn.setAttribute('aria-pressed', String(theme === 'light'));
    btn.setAttribute('aria-label', `Switch to ${next} theme`);
    btn.setAttribute('title', `Switch to ${next} theme`);
  });
}

apply(preferred());

/* The wipe: the incoming theme is revealed as a circle expanding from the
   toggle to the farthest corner of the viewport, so the change reads as coming
   *from the button* rather than as a page-wide flash.

   Three things must hold before we use it — View Transitions support, no
   reduced-motion request, and a device the performance gate rated capable.
   If any fails we just apply the theme, which is what a theme toggle owes the
   user anyway. */
document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const next = root.dataset.theme === 'light' ? 'dark' : 'light';

    const commit = () => {
      localStorage.setItem(STORAGE_KEY, next);
      apply(next);
    };

    const canWipe =
      typeof document.startViewTransition === 'function' &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
      root.dataset.perf === 'high';

    if (!canWipe) { commit(); return; }

    const rect = btn.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    // far enough to cover the viewport from wherever the button sits
    const radius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    const transition = document.startViewTransition(commit);
    transition.ready
      .then(() => {
        root.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
          {
            duration: 520,
            easing: 'cubic-bezier(.4, 0, .2, 1)',
            pseudoElement: '::view-transition-new(root)',
          }
        );
      })
      .catch(() => {});
  });
});

export {};
