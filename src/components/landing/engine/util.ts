export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const smooth = (k: number) => {
  const t = clamp(k);
  return t * t * (3 - 2 * t);
};
const two = (n: number) => String(n).padStart(2, "0");
/** Minutes of the day as 09:30. */
export const hm = (m: number) =>
  `${two(Math.floor(m / 60))}:${two(Math.floor(m % 60))}`;
/** Whole reais, the same on the server and in the browser. */
export const brl = (n: number) =>
  `R$ ${String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;
/** Root font size: the layout is in rem and scales up on large screens. */
export const rem = () =>
  parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
const media = (q: string) => matchMedia(q).matches;
export const prefersStill = () => media("(prefers-reduced-motion: reduce)");
/** People who asked for solid surfaces get the CSS one. Safari does not report this, so the CSS tint is legible anyway. */
export const prefersSolid = () =>
  media("(prefers-reduced-transparency: reduce)") ||
  media("(prefers-contrast: more)") ||
  media("(forced-colors: active)");
/** Once, when the browser has nothing better to do. */
export const whenIdle = (f: () => void, timeout = 1500) =>
  "requestIdleCallback" in window
    ? window.requestIdleCallback(f, { timeout })
    : setTimeout(f, 200);

/**
 * For long jobs: await it between steps and the browser gets to answer the visitor in the meantime.
 * It only really waits when the current stretch has already taken a while.
 */
export function createBreath(stretch = 12) {
  let since = performance.now();
  return async () => {
    if (performance.now() - since < stretch) return;
    await new Promise<void>((next) => setTimeout(next));
    since = performance.now();
  };
}

/** A small spring for things that pop or lean. */
export class Pop {
  v: number;
  t: number;
  d = 0;
  constructor(
    v = 0,
    private w = 12,
    private z = 0.6,
  ) {
    this.v = this.t = v;
  }
  step(dt: number) {
    for (let i = 0; i < 4; i++) {
      const h = dt / 4;
      this.d +=
        (this.w * this.w * (this.t - this.v) - 2 * this.z * this.w * this.d) *
        h;
      this.v += this.d * h;
    }
    return this.v;
  }
}
