"use client";

import Link from "next/link";
import {
  type CSSProperties,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import { MAX_DOCTORS, PLANS, START_DOCTORS } from "./content/plans";
import { glassPane } from "./engine/liquid-glass";
import { glassRange } from "./engine/range";

const useBrowserLayout =
  typeof window === "undefined" ? useEffect : useLayoutEffect;
const people = (n: number) =>
  n === 1
    ? "1 médico"
    : n === MAX_DOCTORS
      ? `${n} médicos ou mais`
      : `${n} médicos`;

export function Pricing() {
  const [n, setN] = useState(START_DOCTORS);
  const team = useRef<HTMLDivElement>(null);
  const plans = useRef<HTMLDivElement>(null);
  const pick = PLANS.findIndex((p) => p.doctors === null || n <= p.doctors);
  const plan = PLANS[pick];

  useEffect(() => {
    const pane = glassPane(
      team.current!.querySelector<HTMLElement>(".ask-glass")!,
      { swell: false },
    );
    const range = glassRange(
      team.current!.querySelector<HTMLElement>(".range")!,
      setN,
    );
    return () => {
      pane();
      range.remove();
    };
  }, []);

  // The blue outline slides to the plan that fits.
  useBrowserLayout(() => {
    const box = plans.current!;
    const ring = box.querySelector<HTMLElement>(".pick")!;
    const card = box.querySelectorAll<HTMLElement>(".plan")[pick];
    const place = () => {
      ring.style.width = `${card.offsetWidth}px`;
      ring.style.height = `${card.offsetHeight}px`;
      ring.style.transform = `translate(${card.offsetLeft}px,${card.offsetTop}px)`;
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(card);
    const raf = requestAnimationFrame(() => (ring.dataset.ready = ""));
    return () => {
      ro.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [pick]);

  return (
    <section className="pricing" id="preco" aria-labelledby="preco-t">
      <div className="wrap">
        <h2 id="preco-t">
          Um valor só, até {PLANS[0].doctors} médicos.{" "}
          <span>Diga quantos atendem na sua clínica e veja o plano.</span>
        </h2>
        <div ref={team} className="team">
          <div className="dolls" aria-hidden="true">
            {Array.from({ length: MAX_DOCTORS }, (_, i) => (
              <i
                key={i}
                data-on={i < n ? "" : undefined}
                style={{ "--i": i % 10 } as CSSProperties}
              />
            ))}
          </div>
          <div className="ask">
            <i className="ask-glass glass" />
            <label className="ask-l" htmlFor="doctors">
              Médicos
            </label>
            <span className="range">
              <input
                id="doctors"
                type="range"
                min={1}
                max={MAX_DOCTORS}
                step={1}
                defaultValue={START_DOCTORS}
                aria-valuetext={people(n)}
              />
              <span className="track">
                <i />
              </span>
              <span className="thumb" />
            </span>
            <output htmlFor="doctors">{n === MAX_DOCTORS ? `${n}+` : n}</output>
          </div>
        </div>
        <p className="verdict" role="status">
          {plan.price ? (
            <>
              Com {people(n)}, o <b>{plan.name}</b> atende: R$ {plan.price} por
              mês no total.
            </>
          ) : (
            <>
              Com {people(n)}, o seu plano é o <b>{plan.name}</b>. Ele ainda
              está em construção.
            </>
          )}
        </p>
        <div ref={plans} className="plans">
          <div className="pick" aria-hidden="true" />
          {PLANS.map((p) => (
            <article
              key={p.id}
              className="plan"
              id={`plano-${p.id}`}
              data-soon={p.status !== "ativo" ? "" : undefined}
            >
              <header>
                <h3>{p.name}</h3>
                {p.status !== "ativo" && <span className="soon">Em breve</span>}
              </header>
              <p className="for">{p.audience}</p>
              {p.price && (
                <p className="cost">
                  <small>R$</small> {p.price} <span>por mês</span>
                </p>
              )}
              {p.lead && <p className="lead-in">{p.lead}</p>}
              <ul>
                {p.items.map((t) => (
                  <li key={t}>
                    <svg
                      viewBox="0 0 12 12"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.800"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M2 6.500l2.700 2.700L10 3.500" />
                    </svg>
                    {t}
                  </li>
                ))}
              </ul>
              <div className="go">
                {p.status === "ativo" ? (
                  <Link className="btn main" href={p.href}>
                    {p.action}
                  </Link>
                ) : (
                  <a
                    className="btn plain"
                    href={p.href}
                    target="_blank"
                    rel="noopener"
                  >
                    {p.action}
                  </a>
                )}
                <small>{p.note}</small>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
