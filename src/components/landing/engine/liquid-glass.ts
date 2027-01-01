// Liquid glass for floating controls on the web. No dependencies.
//   glassPane(el)                 a bar or button: bends the page at its rim (Chromium), swells and lights up when pressed
//   glassLens(bar, { items })     the selection lens of a tab bar: a pill at rest, clear glass while held or travelling
// Both return a function that removes everything. The look without this file is in liquid-glass.css and must be
// complete on its own: Safari, Firefox and every iOS browser never get the refraction.
import {
  GROW,
  LIFT,
  Liquid,
  loop,
  OPTICS,
  Spring,
  SWELL,
  TRAVEL,
} from "./liquid";
import { canRefract, refract } from "./refract";
import { prefersSolid, prefersStill, rem } from "./util";

type Drag = {
  id: number;
  from: number;
  at: number;
  over: number;
  timer: ReturnType<typeof setTimeout>;
};

export function glassPane(el: HTMLElement, { blur = 4, swell = true } = {}) {
  const glass = prefersSolid() ? null : refract(el, "pane", { blur });
  const ro = new ResizeObserver(() => glass?.update());
  ro.observe(el);

  const press = new Spring();
  const motion = loop((dt) => {
    press.step(dt, LIFT);
    const on = Math.max(0, press.value);
    el.style.setProperty("--press", on.toFixed(3));
    // Bars grow by a fixed amount, so small pieces grow more in proportion.
    const grow = Math.min(0.08, (SWELL * 360 * (rem() / 16)) / el.offsetWidth);
    el.style.scale = swell && on > 0.001 ? String(1 + grow * on) : "";
    return !press.settled(0.001);
  });
  const light = (e: PointerEvent) => {
    const r = el.getBoundingClientRect();
    el.style.setProperty("--glow-x", e.clientX - r.left + "px");
    el.style.setProperty("--glow-y", e.clientY - r.top + "px");
  };
  const off = new AbortController();
  const on = (
    target: HTMLElement | Window,
    type: string,
    fn: (e: PointerEvent) => void,
  ) =>
    target.addEventListener(type, fn as EventListener, {
      signal: off.signal,
      passive: true,
    });
  on(el, "pointerdown", (e) => {
    if (prefersStill()) return;
    light(e);
    press.target = 1;
    motion.wake();
  });
  on(window, "pointermove", (e) => {
    if (press.target) light(e);
  });
  for (const type of ["pointerup", "pointercancel"])
    on(window, type, () => {
      if (!press.target) return;
      press.target = 0;
      motion.wake();
    });

  return () => {
    off.abort();
    motion.stop();
    ro.disconnect();
    glass?.remove();
    el.style.scale = "";
  };
}

/** How long a press takes to pick the glass up, in ms. Moving sideways does it at once. */
const HOLD = 130;

/**
 * bar: the positioned element that holds the options. items: selector of the options inside it.
 * The current option carries aria-current or aria-selected="true"; the lens follows that attribute, so routing stays
 * the page's job. Releasing a drag clicks the nearest option.
 */
export function glassLens(bar: HTMLElement, { items = "a,button" } = {}) {
  const options = () =>
    [...bar.querySelectorAll<HTMLElement>(items)].filter(
      (o) => !lens.contains(o) && o.offsetWidth > 0,
    );
  const isCurrent = (o: HTMLElement) =>
    o.getAttribute("aria-selected") === "true" ||
    (o.hasAttribute("aria-current") &&
      o.getAttribute("aria-current") !== "false");
  const current = () => options().findIndex(isCurrent);

  const part = (name: string, ...children: HTMLElement[]) => {
    const d = document.createElement("div");
    d.className = name;
    d.append(...children);
    return d;
  };
  const fill = part("lens-bar");
  const copy = part("lens-copy");
  const back = part("lens-back", fill);
  const front = part("lens-front", copy);
  const glass = part("lens-glass", back, front);
  const lens = part("lens", glass);
  lens.setAttribute("aria-hidden", "true");
  lens.inert = true;
  lens.hidden = true;

  // The lens cannot read the pixels under it, so it bends a copy of the bar.
  const recopy = () => {
    copy.replaceChildren(
      ...[...bar.children]
        .filter((c) => c !== lens)
        .map((c) => c.cloneNode(true) as HTMLElement),
    );
    for (const n of copy.querySelectorAll("[id]")) n.removeAttribute("id");
  };
  recopy();
  bar.prepend(lens);

  const canBend = canRefract() && !prefersSolid();
  const optics = canBend
    ? [
        refract(back, "backdrop", { blur: 0.4 }),
        refract(front, "content"),
        refract(glass, "spread"),
      ]
    : [];
  const liquid = new Liquid();
  const width = new Spring();
  let height = 0;
  let top = 0;
  let shown = false;
  let bent = false;
  let drag: Drag | null = null;

  function paint() {
    const up = Math.max(0, liquid.lift.value);
    const grow = GROW * 2 * liquid.scale * up;
    const w = width.value + grow;
    const h = height + grow;
    const left = liquid.position.value - w / 2;
    const y = top - grow / 2;
    lens.style.width = w + "px";
    lens.style.height = h + "px";
    lens.style.transform =
      "translate(" +
      left +
      "px," +
      y +
      "px) scale(" +
      liquid.jelly.along +
      "," +
      liquid.jelly.across +
      ")";
    if (!canBend) return; // elsewhere the pill moves, grows and squashes, and stays a pill
    lens.style.setProperty("--lift", up.toFixed(3));
    for (const c of [fill, copy]) {
      c.style.width = bar.clientWidth + "px";
      c.style.height = bar.clientHeight + "px";
      c.style.transform = "translate(" + -left + "px," + -y + "px)";
    }
    copy.style.transform += " scale(" + (1 + OPTICS.zoom * up) + ")";
    copy.style.transformOrigin =
      liquid.position.value + "px " + (top + height / 2) + "px";
    if (up > 0.01) {
      bent = true;
      lens.dataset.liquid = "";
      for (const o of optics) o.update(Math.min(1, up));
    } else if (bent) {
      bent = false;
      delete lens.dataset.liquid;
      for (const o of optics) o.remove();
    }
  }

  const motion = loop((dt) => {
    liquid.step(dt);
    width.step(dt, TRAVEL);
    const more = !liquid.resting || !width.settled(0.05);
    if (!more) {
      liquid.jump(liquid.position.target);
      width.jump(width.target);
    }
    paint();
    return more;
  });

  const centre = (o: HTMLElement) => o.offsetLeft + o.offsetWidth / 2;
  function aim(i: number, jump: boolean) {
    const o = options()[i];
    lens.hidden = !o;
    if (!o) {
      shown = false;
      return;
    }
    liquid.scale = rem() / 16;
    height = o.offsetHeight;
    top = o.offsetTop;
    width.target = o.offsetWidth;
    if (jump || !shown || prefersStill()) {
      liquid.jump(centre(o));
      width.jump(o.offsetWidth);
      shown = true;
      paint();
    } else {
      liquid.go(centre(o));
      motion.wake();
    }
  }

  const follow = () => {
    if (!drag) return;
    const list = options();
    const r = bar.getBoundingClientRect();
    const at =
      ((drag.at - r.left) / r.width) * bar.offsetWidth - bar.clientLeft;
    liquid.position.target = Math.min(
      centre(list[list.length - 1]),
      Math.max(centre(list[0]), at),
    );
    drag.over = list.reduce(
      (best, o, i) =>
        Math.abs(centre(o) - at) < Math.abs(centre(list[best]) - at) ? i : best,
      0,
    );
    width.target = list[drag.over].offsetWidth;
    motion.wake();
  };
  const grab = () => {
    if (!drag || liquid.held || options().length < 2) return;
    clearTimeout(drag.timer);
    bar.setPointerCapture(drag.id);
    bar.dataset.held = "";
    if (!shown) aim(drag.over, true);
    liquid.held = true;
    follow();
  };

  const off = new AbortController();
  const on = <K extends keyof HTMLElementEventMap>(
    type: K,
    fn: (e: HTMLElementEventMap[K]) => void,
    capture = false,
  ) => bar.addEventListener(type, fn, { signal: off.signal, capture });
  on("pointerdown", (e) => {
    if (e.button !== 0 || prefersStill()) return;
    const pressed = options().findIndex((o) => o.contains(e.target as Node));
    if (pressed < 0) return;
    drag = {
      id: e.pointerId,
      from: e.clientX,
      at: e.clientX,
      over: pressed,
      timer: setTimeout(grab, HOLD),
    };
  });
  on("pointermove", (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    drag.at = e.clientX;
    if (liquid.held) follow();
    else if (Math.abs(e.clientX - drag.from) > 6) grab();
  });
  let swallow = false;
  const up = (e: PointerEvent) => {
    if (!drag || drag.id !== e.pointerId) return;
    const { over, timer } = drag;
    clearTimeout(timer);
    drag = null;
    delete bar.dataset.held;
    if (!liquid.held) return;
    liquid.held = false;
    const now = current();
    const picked = e.type === "pointerup" ? over : now;
    if (e.type === "pointerup") {
      swallow = true;
      setTimeout(() => (swallow = false), 0);
      if (over !== now) setTimeout(() => options()[over]?.click(), 0);
    }
    aim(picked, false);
    motion.wake();
  };
  on("pointerup", up);
  on("pointercancel", up);
  // The click the browser sends after a drag is not a choice of its own.
  on(
    "click",
    (e) => {
      if (!swallow || !e.isTrusted) return;
      e.preventDefault();
      e.stopPropagation();
    },
    true,
  );
  on("dragstart", (e) => e.preventDefault());
  on("contextmenu", (e) => {
    if (drag) e.preventDefault();
  });

  const ro = new ResizeObserver(() => {
    if (!liquid.held) aim(current(), true);
  });
  ro.observe(bar);
  const mo = new MutationObserver((list) => {
    if (list.every((m) => lens.contains(m.target))) return;
    recopy();
    if (!liquid.held) aim(current(), false);
  });
  mo.observe(bar, {
    subtree: true,
    attributes: true,
    attributeFilter: ["aria-current", "aria-selected"],
  });
  aim(current(), true);

  return () => {
    off.abort();
    motion.stop();
    ro.disconnect();
    mo.disconnect();
    if (drag) clearTimeout(drag.timer);
    for (const o of optics) o.remove();
    lens.remove();
  };
}
