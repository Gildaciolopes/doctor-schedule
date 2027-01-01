// Scroll moves the hour of the journey. The words and cards follow even when there is no 3D picture.
import { STEPS } from "../content/journey";
import type { JourneyStage } from "./journey-stage";
import { createPace } from "./pace";
import { clamp, hm, mix, prefersStill, smooth, whenIdle } from "./util";

const LAST = STEPS.length - 1;
/** Share of each stretch in which a step stands still, at both ends. */
const HOLD = 0.24;

/** Steps hold for a while and walks fill the rest. */
function at(p: number) {
  const a = Math.min(LAST - 1, Math.floor(p));
  const f = p - a;
  const A = STEPS[a];
  const B = STEPS[a + 1];
  const half = (s: (typeof STEPS)[number]) => (s.from + s.to) / 2;
  const walk = (f - HOLD) / (1 - 2 * HOLD);
  const minute =
    f < HOLD
      ? mix(a ? half(A) : A.from, A.to, f / HOLD)
      : f > 1 - HOLD
        ? mix(B.from, half(B), (f - 1 + HOLD) / HOLD)
        : mix(A.to, B.from, walk);
  return { a, k: smooth(walk), minute };
}

export function startJourney(root: HTMLElement) {
  const steps = [...root.querySelectorAll<HTMLElement>("ol > li")];
  const cards = [...root.querySelectorAll<HTMLElement>(".card")];
  const times = cards.map((c) => c.querySelector("time")!);
  const off = new AbortController();
  const { signal } = off;
  const pace = createPace();
  let stage: JourneyStage | null = null;
  let active = -1;
  let minute = -1;
  let pos = 0;
  let raf = 0;
  let last = 0;
  let visible = false;
  let gone = false;
  let ro: ResizeObserver | undefined;

  const goal = () => {
    const r = root.getBoundingClientRect();
    return clamp(-r.top / (r.height - innerHeight || 1)) * LAST;
  };
  function show(i: number, m: number) {
    if (i !== active) {
      active = i;
      steps.forEach((e, n) => {
        e.toggleAttribute("data-on", n === i);
        if (n === i) e.setAttribute("aria-current", "step");
        else e.removeAttribute("aria-current");
      });
      cards.forEach((e, n) => e.toggleAttribute("data-on", n === i));
    }
    if (Math.floor(m) !== minute) {
      minute = Math.floor(m);
      times.forEach((t) => (t.textContent = hm(minute)));
    }
  }
  steps.forEach((e, i) => {
    const button = e.querySelector("button")!;
    const go = () =>
      scrollTo({
        top: root.offsetTop + (i / LAST) * (root.offsetHeight - innerHeight),
        behavior: prefersStill() ? "auto" : "smooth",
      });
    button.addEventListener("click", go, { signal });
    // On phones only the current step is drawn, so keyboard focus brings its step along.
    button.addEventListener(
      "focus",
      () => button.matches(":focus-visible") && go(),
      { signal },
    );
  });

  function frame(stamp: number) {
    raf = 0;
    const ms = stamp - last;
    const dt = clamp(ms / 1000, 0.001, 0.05);
    const calm = prefersStill();
    const to = goal();
    last = stamp;
    // With reduced motion the camera cuts from step to step.
    pos = calm
      ? Math.round(to)
      : Math.abs(to - pos) < 0.0004
        ? to
        : mix(pos, to, 1 - Math.exp(-dt * 7));
    const { a, k, minute: m } = at(pos);
    show(Math.round(pos), m);
    if (stage) {
      if (pace.tick(ms)) stage.size(pace.quality);
      stage.render(a, k, m, dt);
    }
    if (!calm && (stage || pos !== to)) wake();
  }
  function wake() {
    if (raf || gone || !visible || document.hidden) return;
    if (performance.now() - last > 100) last = performance.now() - 16;
    raf = requestAnimationFrame(frame);
  }

  async function build() {
    if (gone) return;
    const { createJourneyStage } = await import("./journey-stage");
    if (gone) return;
    const built = await createJourneyStage();
    if (gone) return built?.dispose();
    stage = built;
    if (!stage) return;
    root.querySelector(".stage3d")!.append(stage.canvas);
    ro = new ResizeObserver(() => {
      stage?.size(pace.quality);
      wake();
    });
    ro.observe(stage.canvas);
  }
  // Built shortly before it is needed, so the hero loads alone.
  const near = new IntersectionObserver(
    ([e]) => {
      if (!e.isIntersecting) return;
      near.disconnect();
      whenIdle(() => build().catch(() => undefined), 600);
    },
    { rootMargin: "1600px 0px" },
  );
  const sight = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible) wake();
    else {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  });
  near.observe(root);
  sight.observe(root);
  addEventListener("scroll", wake, { passive: true, signal });
  document.addEventListener("visibilitychange", wake, { signal });
  return () => {
    gone = true;
    cancelAnimationFrame(raf);
    off.abort();
    near.disconnect();
    sight.disconnect();
    ro?.disconnect();
    stage?.dispose();
  };
}
