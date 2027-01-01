// The hour of the hero: play, slider, words. Works without the 3D picture, which joins when it is ready.
import { CLOSE, doctorAt, DOCTORS, now, OPEN } from "../content/day";
import type { HeroStage } from "./hero-stage";
import { glassPane } from "./liquid-glass";
import { createPace } from "./pace";
import { glassRange } from "./range";
import { brl, clamp, hm, mix, prefersStill, whenIdle } from "./util";

/** Minutes of the clinic that pass in a second. */
const SPEED = 5;

export function startHero(lp: HTMLElement) {
  const $ = <T extends HTMLElement = HTMLElement>(q: string) =>
    lp.querySelector<T>(q)!;
  const hero = $(".hero");
  const end = $(".final");
  const play = $<HTMLButtonElement>(".play");
  const input = $<HTMLInputElement>("#hour");
  const clock = $(".clock");
  const tags = [...hero.querySelectorAll<HTMLElement>(".tag")];
  const off = new AbortController();
  const { signal } = off;
  const undo: (() => void)[] = [() => off.abort()];
  const pace = createPace();

  let hour = prefersStill() ? 632 : +input.value;
  let shown = hour;
  let late = CLOSE;
  let playing = !prefersStill();
  let rewind = false;
  let minute = -1;
  let stage: HeroStage | null = null;
  let closing = false;
  let visible = true;
  let raf = 0;
  let last = 0;
  let time = 0;
  let gone = false;

  function words(t: number) {
    const m = Math.floor(t);
    if (m === minute) return;
    minute = m;
    clock.textContent = hm(m);
    input.setAttribute("aria-valuetext", hm(m));
    const n = now(m);
    $(".live b").textContent = `Às ${hm(m - (m % 5))} na clínica:`;
    $(".live span").textContent =
      `${n.inside} em consulta, ${n.waiting} na espera, ${brl(n.revenue)} no dia`;
    DOCTORS.forEach((_, i) => {
      const { busy, text } = doctorAt(i, m, hm);
      tags[i].toggleAttribute("data-busy", busy);
      tags[i].lastElementChild!.textContent = text;
    });
  }
  function setPlay(on: boolean) {
    playing = on;
    play.setAttribute("aria-pressed", String(on));
    play.setAttribute("aria-label", on ? "Pausar o dia" : "Passar o dia");
    wake();
  }

  undo.push(glassPane($(".day-glass"), { swell: false }));
  const thumb = glassRange($(".day .range"), (v) => {
    hour = v;
    rewind = false;
    setPlay(false);
  });
  undo.push(thumb.remove);
  play.addEventListener("click", () => setPlay(!playing), { signal });

  const resize = () =>
    stage?.size($(closing ? ".end" : ".say"), closing, pace.quality);

  function frame(stamp: number) {
    raf = 0;
    const ms = stamp - last;
    const dt = clamp(ms / 1000, 0.001, 0.05);
    const calm = prefersStill();
    last = stamp;
    time += dt;
    if (closing) late = Math.min(CLOSE, late + dt * SPEED);
    else if (rewind) {
      hour = mix(hour, OPEN - 6, Math.min(1, dt * 2.6));
      if (hour < OPEN + 1) {
        hour = OPEN;
        rewind = false;
      }
      thumb.set(hour);
    } else if (playing) {
      hour = Math.min(CLOSE, hour + dt * SPEED);
      rewind = hour === CLOSE;
      thumb.set(hour);
    }
    // Snap at the end, or the clock stops a minute short of the slider.
    const near = Math.abs(hour - shown) < (playing ? 1.5 : 0.05);
    shown = calm || near ? hour : mix(shown, hour, 1 - Math.exp(-dt * 9));
    if (!closing) words(shown);
    if (stage) {
      if (pace.tick(ms)) resize();
      stage.render(closing ? late : shown, dt, time, calm, closing);
      if (!closing) tags.forEach((t, i) => stage!.label(t, i, time, calm));
    }
    if (playing || (stage && !calm)) wake();
  }
  function wake() {
    if (raf || gone || !visible || document.hidden) return;
    last =
      last && performance.now() - last < 100 ? last : performance.now() - 16;
    raf = requestAnimationFrame(frame);
  }

  // One picture, moved to whichever of the two sections is on screen.
  function move(to: boolean) {
    if (closing === to) return;
    closing = to;
    if (to) late = prefersStill() ? CLOSE : CLOSE - 36;
    if (stage) {
      (to ? end : hero).querySelector(".stage")!.append(stage.canvas);
      resize();
    }
    wake();
  }
  const seen = new Set<Element>();
  const where = new IntersectionObserver(
    (list) => {
      for (const e of list) {
        if (e.isIntersecting) {
          seen.add(e.target);
          move(e.target === end);
        } else seen.delete(e.target);
      }
      visible = seen.size > 0;
      if (visible) wake();
      else {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    },
    { rootMargin: "120px 0px" },
  );
  where.observe(hero);
  where.observe(end);
  undo.push(() => where.disconnect());

  /** No picture: the still one takes its place. */
  const fail = () => {
    lp.dataset.nogl = "";
  };
  async function build() {
    if (gone) return;
    const { createHeroStage } = await import("./hero-stage");
    if (gone) return;
    const built = await createHeroStage();
    if (gone) return built?.dispose();
    stage = built;
    if (!stage) {
      fail();
      return;
    }
    const { canvas, spin, lean, nod } = stage;
    (closing ? end : hero).querySelector(".stage")!.append(canvas);
    time = 0;
    const ro = new ResizeObserver(() => {
      resize();
      wake();
    });
    ro.observe(canvas);
    undo.push(() => ro.disconnect());
    let grab: { x: number; from: number } | null = null;
    canvas.addEventListener(
      "pointerdown",
      (e) => {
        grab = { x: e.clientX, from: spin.t };
        canvas.setPointerCapture(e.pointerId);
      },
      { signal },
    );
    addEventListener(
      "pointermove",
      (e) => {
        if (grab)
          spin.t = clamp(grab.from - (e.clientX - grab.x) * 0.005, -0.5, 0.5);
        else if (e.pointerType === "mouse") {
          lean.t = -(e.clientX / innerWidth - 0.5) * 0.1;
          nod.t = (e.clientY / innerHeight - 0.5) * 0.05;
        }
      },
      { passive: true, signal },
    );
    for (const type of ["pointerup", "pointercancel"])
      addEventListener(
        type,
        () => {
          if (grab) spin.t = 0;
          grab = null;
        },
        { signal },
      );
    lp.dataset.ready = "";
  }

  words(hour);
  thumb.set(hour);
  setPlay(playing);
  document.addEventListener("visibilitychange", wake, { signal });
  void document.fonts.ready.then(() => whenIdle(() => build().catch(fail)));
  wake();
  return () => {
    gone = true;
    cancelAnimationFrame(raf);
    undo.forEach((f) => f());
    stage?.dispose();
  };
}
