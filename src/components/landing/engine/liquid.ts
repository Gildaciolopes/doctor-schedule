/**
 * How iOS 26 liquid glass moves and bends light. The numbers were measured on UITabBar in the iPhone 17 simulator:
 * the springs were fitted to the lens position frame by frame, the optics to grey ramps seen through it.
 * Lengths are in points, which here are px at a 16px root.
 */

// ---------- light ----------

/** Shift across a rim, 0 where it starts and 1 at the edge: the profile of a quarter circle. */
export const bend = (k: number) =>
  k <= 0 ? 0 : 1 - Math.sqrt(Math.max(0, 1 - Math.min(k, 1) ** 2));

/** Fractions of the lens height. */
export const OPTICS = {
  /** Icons and labels fold inwards in a thin rim. */
  content: { rim: 0.2, shift: 0.25 },
  /** What is behind them is pushed outwards from much further in. This is what draws the dark bands. */
  backdrop: { rim: 0.514, shift: -0.129, edge: 0.118, fold: 0.2 },
  /**
   * Red and blue drift apart, by up to this much each way. The direction mirrors the rim's normal, (x, y) to (y, x):
   * sideways above and below, up and down at the ends.
   */
  spread: 0.0586,
  /** Content is enlarged while the glass is lifted. */
  zoom: 0.15,
};

// ---------- motion ----------

type Tuning = { frequency: number; damping: number };
/** Going to another option. */
const TRAVEL: Tuning = { frequency: 16, damping: 0.87 };
/** Staying under the finger. */
const FOLLOW: Tuning = { frequency: 36, damping: 1 };
/** Pill to glass and back. */
const LIFT: Tuning = { frequency: 24, damping: 1 };

export class Spring {
  velocity = 0;
  target: number;
  constructor(public value = 0) {
    this.target = value;
  }
  step(dt: number, { frequency: w, damping: z }: Tuning) {
    const n = Math.max(1, Math.ceil(dt * 480));
    for (let i = 0; i < n; i++) {
      this.velocity +=
        (w * w * (this.target - this.value) - 2 * z * w * this.velocity) *
        (dt / n);
      this.value += this.velocity * (dt / n);
    }
  }
  jump(v: number) {
    this.value = this.target = v;
    this.velocity = 0;
  }
  settled(slack: number) {
    return (
      Math.abs(this.value - this.target) < slack &&
      Math.abs(this.velocity) < slack * 20
    );
  }
}

/** Six gentle low-pass filters in a row; the difference between the last two follows acceleration. */
class Lag {
  private stages = [0, 0, 0, 0, 0, 0];
  constructor(private limit: number) {}
  step(dt: number, speed: number) {
    const s = this.stages;
    const n = Math.max(1, Math.ceil(dt * 480));
    const k = 1 - Math.exp((-21 * dt) / n);
    for (let i = 0; i < n; i++) {
      s[0] += (this.limit * Math.tanh(speed / this.limit) - s[0]) * k;
      for (let j = 1; j < s.length; j++) s[j] += (s[j - 1] - s[j]) * k;
    }
    return s[4] - s[5];
  }
  get idle() {
    return this.stages.every((v) => Math.abs(v) < 0.002);
  }
}

/** The jelly: glass deforms when it speeds up or slows down and is itself again at a steady pace. */
export class Jelly {
  along = 1;
  across = 1;
  private a = new Lag(1.4);
  private b = new Lag(0.9);
  /** Speed in points per second. */
  step(dt: number, speed: number) {
    this.along = 1 + 1.234 * this.a.step(dt, speed / 1000);
    this.across = 1 - 1.87 * this.b.step(dt, speed / 1000);
  }
  get idle() {
    return this.a.idle && this.b.idle;
  }
}

/** One piece of moving glass: a plain pill at rest, liquid while it is held or on its way. */
export class Liquid {
  position = new Spring();
  lift = new Spring();
  jelly = new Jelly();
  held = false;
  private moving = false;
  /** px per point */
  constructor(public scale = 1) {}

  go(to: number) {
    if (Math.abs(to - this.position.value) > 6 * this.scale) this.moving = true;
    this.position.target = to;
  }
  jump(to: number) {
    this.position.jump(to);
    if (!this.held) {
      this.moving = false;
      this.lift.jump(0);
    }
  }
  step(dt: number) {
    this.position.step(dt, this.held ? FOLLOW : TRAVEL);
    // It starts turning back into a pill a few points before it arrives.
    if (Math.abs(this.position.target - this.position.value) < 6 * this.scale)
      this.moving = false;
    this.lift.target = this.held || this.moving ? 1 : 0;
    this.lift.step(dt, LIFT);
    this.jelly.step(dt, this.position.velocity / this.scale);
  }
  get resting() {
    return (
      !this.held &&
      !this.moving &&
      this.position.settled(0.05) &&
      this.lift.settled(0.002) &&
      this.jelly.idle
    );
  }
}

/** Points added on each side when the glass is lifted. */
export const GROW = 8;
/** How much a bar grows when it is touched. */
export const SWELL = 0.039;
export { FOLLOW, LIFT, TRAVEL };

/** Runs step(dt) on every frame until it returns false. Call the result to wake it up again. */
export function loop(step: (dt: number) => boolean) {
  let raf = 0;
  let last = 0;
  const frame = (now: number) => {
    const dt = Math.min(0.034, Math.max(0.001, (now - last) / 1000));
    last = now;
    raf = step(dt) ? requestAnimationFrame(frame) : 0;
  };
  return {
    wake() {
      if (raf) return;
      last = performance.now() - 16;
      raf = requestAnimationFrame(frame);
    },
    stop() {
      cancelAnimationFrame(raf);
      raf = 0;
    },
  };
}
