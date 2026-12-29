// Small touches of feedback: vibration, the Lottie shown while the forecast loads,
// and closing animations. Everything stays still when the system asks for less motion.

const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
export const reducedMotion = () => !!mq?.matches;

// Milliseconds on, off, on. Phones without a motor, and iPhones, ignore this.
const PATTERNS = { select: 6, tap: 10, error: [40, 30, 40] };
let lastBuzz = 0;
export function haptic(kind = 'tap') {
  const now = Date.now();
  if (now - lastBuzz < 45) return; // dragging the timeline must not turn into one long buzz
  lastBuzz = now;
  try { navigator.vibrate?.(PATTERNS[kind]); } catch { /* not allowed here */ }
}

// The player is fetched on its own so it never delays the map. The single-file build
// has it inlined already.
let player = null;
function loadPlayer() {
  if (window.lottie) return Promise.resolve(window.lottie);
  player ??= new Promise((resolve) => {
    const s = document.createElement('script');
    s.src = 'vendor/lottie_light.min.js';
    s.onload = () => resolve(window.lottie);
    s.onerror = () => resolve(null);
    document.head.appendChild(s);
  });
  return player;
}

const k = (value) => ({ a: 0, k: value });
const EASE = { i: { x: [0.4], y: [1] }, o: { x: [0.6], y: [0] } };
const placed = () => ({ ty: 'tr', p: k([0, 0]), a: k([0, 0]), s: k([100, 100]), r: k(0), o: k(100) });
const needle = (points, color) => ({
  ty: 'gr',
  it: [
    { ty: 'sh', ks: k({ i: points.map(() => [0, 0]), o: points.map(() => [0, 0]), v: points, c: true }) },
    { ty: 'fl', c: k(color), o: k(100), r: 1 },
    placed(),
  ],
});
const layer = (ind, r, shapes) => ({
  ddd: 0, ind, ty: 4, nm: `l${ind}`, sr: 1, ao: 0, ip: 0, op: 120, st: 0, bm: 0, shapes,
  ks: { o: k(100), r, p: k([60, 60, 0]), a: k([0, 0, 0]), s: k([100, 100, 100]) },
});
// A compass needle looking for the wind.
const COMPASS = {
  v: '5.7.4', fr: 60, ip: 0, op: 120, w: 120, h: 120, nm: 'compass', ddd: 0, assets: [],
  layers: [
    layer(1, {
      a: 1,
      k: [
        { t: 0, s: [-38], ...EASE }, { t: 40, s: [52], ...EASE },
        { t: 80, s: [-12], ...EASE }, { t: 120, s: [-38] },
      ],
    }, [
      needle([[0, -40], [10, 0], [-10, 0]], [1, 0.72, 0.11, 1]),
      needle([[0, 40], [10, 0], [-10, 0]], [0.92, 0.95, 0.97, 1]),
    ]),
    layer(2, k(0), [{
      ty: 'gr',
      it: [
        { ty: 'el', p: k([0, 0]), s: k([100, 100]) },
        { ty: 'st', c: k([0.36, 0.53, 0.65, 1]), o: k(100), w: k(5), lc: 2, lj: 2 },
        placed(),
      ],
    }]),
  ],
};

// Plays inside `host` until the returned function is called.
export function showLoader(host) {
  let anim = null;
  let done = false;
  host.hidden = false;
  loadPlayer().then((lottie) => {
    if (done || !lottie) return;
    const still = reducedMotion();
    anim = lottie.loadAnimation({
      container: host, renderer: 'svg', loop: !still, autoplay: !still, animationData: COMPASS,
    });
  });
  return () => {
    if (done) return;
    done = true;
    leave(host, () => anim?.destroy());
  };
}

// Hides an element after its closing animation. Calling enter() meanwhile cancels it.
const leaving = new WeakMap();
export function enter(el) {
  clearTimeout(leaving.get(el));
  leaving.delete(el);
  el.classList.remove('is-leaving');
  el.hidden = false;
}
export function leave(el, after) {
  if (el.hidden || leaving.has(el)) return;
  const finish = () => {
    leaving.delete(el);
    el.classList.remove('is-leaving');
    el.hidden = true;
    after?.();
  };
  if (reducedMotion()) { finish(); return; }
  el.classList.add('is-leaving');
  leaving.set(el, setTimeout(finish, 170));
}

// Restarts a short CSS animation.
export function pulse(el) {
  el.classList.remove('is-new');
  void el.offsetWidth;
  el.classList.add('is-new');
}
