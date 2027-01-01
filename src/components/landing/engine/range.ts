// A slider whose thumb behaves like the menu lens: solid at rest, liquid glass while it is held or travelling.
import { GROW, Liquid, loop } from "./liquid";
import { refract } from "./refract";
import { prefersStill, rem } from "./util";

/** box holds an input[type=range], .track > i and .thumb. set() moves the thumb without firing onInput. */
export function glassRange(box: HTMLElement, onInput: (v: number) => void) {
  const input = box.querySelector("input")!;
  const el = box.querySelector<HTMLElement>(".thumb")!;
  const fill = box.querySelector<HTMLElement>(".track i")!;
  const liquid = new Liquid();
  const optics = refract(el, "pane");
  const min = +input.min;
  const max = +input.max;
  const off = new AbortController();
  const { signal } = off;
  let w = 0;
  let h = 0;
  let len = 1;
  let f = (+input.value - min) / (max - min);

  const paint = () => {
    const up = Math.max(0, liquid.lift.value);
    const grow = GROW * 2 * liquid.scale * up;
    el.style.width = `${w + grow}px`;
    el.style.height = `${h + grow}px`;
    el.style.transform = `translate(${liquid.position.value - (w + grow) / 2}px,-50%) scale(${liquid.jelly.along},${liquid.jelly.across})`;
    el.style.setProperty("--lift", up.toFixed(3));
    fill.style.transform = `scaleX(${liquid.position.value / len})`;
    if (up > 0.01) optics.update(Math.min(1, up));
    else optics.remove();
  };
  const motion = loop((dt) => {
    liquid.step(dt);
    paint();
    return !liquid.resting;
  });
  const place = (jump = false) => {
    const to = w / 2 + f * (len - w);
    if (jump || prefersStill()) {
      liquid.jump(to);
      paint();
    } else {
      liquid.go(to);
      motion.wake();
    }
  };
  const hold = (held: boolean) => {
    if (liquid.held === held || (held && prefersStill())) return;
    liquid.held = held;
    motion.wake();
  };
  input.addEventListener("pointerdown", () => hold(true), { signal });
  for (const type of ["pointerup", "pointercancel"])
    addEventListener(type, () => hold(false), { signal });
  input.addEventListener(
    "input",
    () => {
      f = (+input.value - min) / (max - min);
      place();
      onInput(+input.value);
    },
    { signal },
  );
  const ro = new ResizeObserver(() => {
    liquid.scale = rem() / 16;
    w = 42 * liquid.scale;
    h = 28 * liquid.scale;
    len = input.clientWidth || 1;
    place(true);
  });
  ro.observe(box);
  return {
    set(v: number) {
      if (liquid.held) return;
      input.value = String(v);
      f = (v - min) / (max - min);
      place(liquid.lift.value < 0.01);
    },
    remove() {
      off.abort();
      motion.stop();
      ro.disconnect();
      optics.remove();
    },
  };
}
