// Small things that happen once as the page is read: drawings wake up, the last total counts up, the navbar turns to night.
import { brl, clamp, prefersStill } from "./util";

export function startClosing(lp: HTMLElement) {
  const bar = lp.querySelector<HTMLElement>(".bar")!;
  const total = lp.querySelector<HTMLElement>("[data-count]")!;
  let raf = 0;

  const seen = new IntersectionObserver(
    (list) => {
      for (const e of list) {
        if (!e.isIntersecting) continue;
        (e.target as HTMLElement).dataset.seen = "";
        seen.unobserve(e.target);
      }
    },
    { threshold: 0.3 },
  );
  lp.querySelectorAll(".tile").forEach((t) => seen.observe(t));

  const dark = new Set<Element>();
  const night = new IntersectionObserver(
    (list) => {
      for (const e of list) dark[e.isIntersecting ? "add" : "delete"](e.target);
      bar.toggleAttribute("data-night", dark.size > 0);
    },
    { rootMargin: "-44px 0px -94% 0px" },
  );
  lp.querySelectorAll(".journey, .final, .foot").forEach((n) =>
    night.observe(n),
  );

  const count = new IntersectionObserver(
    ([e]) => {
      if (!e.isIntersecting) return;
      count.disconnect();
      const value = Number(total.dataset.count);
      const from = performance.now();
      const step = (n: number) => {
        const k = clamp((n - from) / 1600);
        total.textContent = brl(value * (1 - (1 - k) ** 4));
        if (k < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    },
    { threshold: 0.4 },
  );
  if (!prefersStill()) count.observe(total);

  return () => {
    cancelAnimationFrame(raf);
    for (const o of [seen, night, count]) o.disconnect();
  };
}
