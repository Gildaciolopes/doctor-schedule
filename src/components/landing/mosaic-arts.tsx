"use client";

import {
  type Dispatch,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import {
  type Action,
  type Clinic,
  DOCS,
  SLOTS,
  todayOf,
} from "./content/example-clinic";
import { brl, prefersStill } from "./engine/util";
import { LogoMark } from "./logo-mark";

/** What every drawing receives. Static ones ignore it. */
export type ArtProps = { clinic: Clinic; act: Dispatch<Action> };
const EASE = "cubic-bezier(.2,.8,.2,1)";
const DAYS = [
  "domingo",
  "segunda",
  "terça",
  "quarta",
  "quinta",
  "sexta",
  "sábado",
];
const initials = (n: string) =>
  n
    .replace(/^Dra?\. /, "")
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2);
const useBrowserLayout =
  typeof window === "undefined" ? useEffect : useLayoutEffect;

function Agenda({ clinic, act }: ArtProps) {
  const box = useRef<HTMLDivElement>(null);
  const from = useRef<DOMRect | null>(null);
  const { last } = clinic;

  // The booked patient flies from the list to the hour. A refused hour shakes its head.
  useBrowserLayout(() => {
    if (!last || prefersStill()) return;
    const slot = box.current!.querySelector<HTMLElement>(
      `[data-key="${last.key}"]`,
    )!;
    if (!last.ok) {
      slot.animate(
        [0, -5, 4, -2, 0].map((x) => ({ transform: `translateX(${x}px)` })),
        { duration: 320, easing: "ease-out" },
      );
      return;
    }
    const a = from.current;
    if (!a) return;
    const r = slot.getBoundingClientRect();
    const x = a.left + a.width / 2 - r.left - r.width / 2;
    const y = a.top + a.height / 2 - r.top - r.height / 2;
    slot.style.zIndex = "3";
    slot.animate(
      [
        {
          transform: `translate(${x}px,${y}px) scale(.82)`,
          boxShadow: "0 1rem 2rem rgba(7,26,56,.28)",
        },
        {
          transform: "translate(0,-5px) scale(1.04)",
          boxShadow: "0 1rem 1.6rem rgba(7,26,56,.22)",
          offset: 0.72,
        },
        { transform: "none", boxShadow: "0 0 0 rgba(7,26,56,0)" },
      ],
      { duration: 620, easing: EASE },
    ).onfinish = () => slot.style.removeProperty("z-index");
  }, [last]);

  return (
    <div ref={box} className="ui">
      <div className="q">
        <span className="q-l" id="q-label">
          Marcar para
        </span>
        <div className="q-c" role="group" aria-labelledby="q-label">
          {clinic.queue.map((p, i) => (
            <button
              key={p.name}
              type="button"
              className="chip"
              aria-pressed={i === clinic.pick}
              onClick={() => act({ type: "pick", i })}
            >
              {p.name.split(" ")[0]}
            </button>
          ))}
          {!clinic.queue.length && (
            <button
              type="button"
              className="chip"
              onClick={() => act({ type: "reset" })}
            >
              Recomeçar
            </button>
          )}
        </div>
      </div>
      <div className="week" role="group" aria-label="Agenda de hoje">
        {DOCS.map((d, doc) => (
          <div
            key={d.name}
            className="col"
            data-dim={
              clinic.focus >= 0 && clinic.focus !== doc ? "" : undefined
            }
          >
            <b>{d.name}</b>
            {SLOTS.map((slot) => {
              const key = `${doc}-${slot}`;
              const who = clinic.taken[key];
              return (
                <button
                  key={slot}
                  type="button"
                  className={`slot ${d.tone}`}
                  data-key={key}
                  data-free={who ? undefined : ""}
                  onClick={() => {
                    from.current =
                      box
                        .current!.querySelector(".chip[aria-pressed=true]")
                        ?.getBoundingClientRect() ?? null;
                    act({ type: "book", doc, slot });
                  }}
                >
                  <i>{slot}</i> <span>{who ?? "livre"}</span>
                  <span className="sr-only">, {d.name}</span>
                </button>
              );
            })}
          </div>
        ))}
      </div>
      <p
        className="msg"
        role="status"
        data-no={last && !last.ok ? "" : undefined}
      >
        {last?.text ?? "Agenda de hoje, dados de exemplo."}
      </p>
    </div>
  );
}

function Medicos({ clinic, act }: ArtProps) {
  return DOCS.map((d, i) => (
    <button
      key={d.name}
      type="button"
      className={`doc ${d.tone}`}
      aria-pressed={clinic.focus === i}
      onClick={() => act({ type: "focus", i })}
    >
      <span className="av" aria-hidden="true">
        {initials(d.name)}
      </span>
      <span className="who">
        <b>{d.name}</b>
        <small>{d.area}</small>
      </span>
      <span className="price">R$ {d.price}</span>
      <span className="wk">
        <span className="sr-only">
          De {DAYS[d.days[0]]} a {DAYS[d.days[1]]}
        </span>
        {DAYS.map((name, n) => (
          <i
            key={name}
            aria-hidden="true"
            data-on={n >= d.days[0] && n <= d.days[1] ? "" : undefined}
          >
            {name[0].toUpperCase()}
          </i>
        ))}
      </span>
      <span className="hr">
        {d.from} às {d.to}
      </span>
    </button>
  ));
}

function Pacientes({ clinic }: ArtProps) {
  const list = useRef<HTMLUListElement>(null);
  const { fresh } = clinic;
  useBrowserLayout(() => {
    if (!fresh || prefersStill()) return;
    const rows = [...list.current!.children] as HTMLElement[];
    const h = rows[0].offsetHeight;
    rows.forEach((li, i) =>
      li.animate(
        [
          { transform: `translateY(${-h}px)`, opacity: i ? 1 : 0 },
          { transform: "none", opacity: 1 },
        ],
        { duration: 560, delay: 180, easing: EASE, fill: "backwards" },
      ),
    );
  }, [fresh]);
  return (
    <div className="ui">
      <div className="th" aria-hidden="true">
        <span>Nome</span>
        <span>Telefone</span>
      </div>
      <ul ref={list} className="rows">
        {clinic.patients.map((p) => (
          <li key={p.name} data-fresh={p.name === fresh ? "" : undefined}>
            <span className="av" aria-hidden="true">
              {initials(p.name)}
            </span>
            <b>{p.name}</b>
            <span>{p.phone}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const MAX = 4000;
function Faturamento({ clinic }: ArtProps) {
  const today = todayOf(clinic);
  const days: [string, number][] = [
    ...clinic.week,
    ["hoje", today.reduce((a, count, i) => a + count * DOCS[i].price, 0)],
  ];
  const total = days.reduce((a, [, v]) => a + v, 0);
  const [shown, setShown] = useState(total);
  const now = useRef(total);
  useEffect(() => {
    const from = now.current;
    if (from === total) return;
    let raf = 0;
    const t0 = performance.now();
    const length = prefersStill() ? 0 : 700;
    const step = (t: number) => {
      const k = length ? Math.min(1, Math.max(0, (t - t0) / length)) : 1;
      now.current = from + (total - from) * (1 - (1 - k) ** 4);
      setShown(now.current);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [total]);
  return (
    <div className="ui">
      <div className="fig">
        <span>Semana até hoje</span>
        <b>{brl(shown)}</b>
      </div>
      <div className="plot" role="group" aria-label="Faturamento por dia">
        <div className="gl" style={{ bottom: "50%" }}>
          <span>2 mil</span>
        </div>
        <div className="gl" style={{ bottom: "100%" }}>
          <span>4 mil</span>
        </div>
        {days.map(([d, v]) => (
          <button key={d} type="button" className="bar-c">
            <span className="tip">{brl(v)}</span>
            <i style={{ height: `${(v / MAX) * 100}%` }} />
            <em>{d}</em>
          </button>
        ))}
      </div>
      <ul className="by">
        {DOCS.map((d, i) => (
          <li key={d.name}>
            <span>{d.name}, hoje</span>
            <b>
              {today[i]} {today[i] === 1 ? "consulta" : "consultas"}
            </b>
          </li>
        ))}
      </ul>
    </div>
  );
}

const Prontuario = () => (
  <div className="sheet">
    <b>Mariana Alves</b>
    <small>Retorno</small>
    <p style={{ width: "92%" }} />
    <p style={{ width: "78%" }} />
    <p style={{ width: "86%" }} />
    <p className="pen" style={{ width: "54%" }} />
  </div>
);

const Tail = () => (
  <svg className="tail" viewBox="0 0 8 13" aria-hidden="true">
    <path d="M1.530 2.570 8 11.200V0H2.800C1.060 0 .470 1.160 1.530 2.570z" />
  </svg>
);
const Whatsapp = () => (
  <div className="wa">
    <div className="wa-h">
      <svg className="back" viewBox="0 0 10 16" aria-hidden="true">
        <path d="M8 2 2 8l6 6" />
      </svg>
      <LogoMark className="pic" />
      <span>
        <b>Sua clínica</b>
        <small>online</small>
      </span>
      <svg className="ic" viewBox="0 0 24 24" aria-hidden="true">
        <rect x="2.500" y="6.500" width="12.500" height="11" rx="3" />
        <path d="m15 11 5.500-3.500v9L15 13" />
      </svg>
      <svg className="ic" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M6.500 3.500h3l1.500 4-2 1.500a12 12 0 0 0 6 6l1.500-2 4 1.500v3a2 2 0 0 1-2.200 2A17 17 0 0 1 4.500 5.700a2 2 0 0 1 2-2.200z" />
      </svg>
    </div>
    <div className="wa-b">
      <p className="in">
        <Tail />
        Oi, Jorge. Sua consulta é amanhã às 10:00. Confirma?
        <time>09:41</time>
      </p>
      <p className="out">
        <Tail />
        Confirmo!
        <time>
          09:42
          <svg
            className="ticks"
            viewBox="0 0 16 11"
            aria-label="lida"
            role="img"
          >
            <path d="M11.100.65a.46.46 0 0 0-.66.040L4.900 7.480 2.430 5.150a.46.46 0 0 0-.64.020l-.42.44a.44.44 0 0 0 .020.63l3.160 2.980c.2.180.5.160.67-.040L11.500 1.700a.45.45 0 0 0-.040-.64z" />
            <path d="M15.100.65a.46.46 0 0 0-.66.040L8.900 7.480l-.72-.68-.9 1.100 1.270 1.320c.2.180.5.160.67-.040L15.500 1.700a.45.45 0 0 0-.040-.64z" />
          </svg>
        </time>
      </p>
    </div>
  </div>
);

const Financeiro = () => (
  <div className="split">
    <span>Consulta</span>
    <b>R$ 220</b>
    <div className="sp">
      <i style={{ flex: 60 }} />
      <i style={{ flex: 40 }} />
    </div>
    <ul>
      <li>
        <em />
        Médica<b>R$ 132</b>
      </li>
      <li>
        <em />
        Clínica<b>R$ 88</b>
      </li>
    </ul>
  </div>
);

const Convenios = () => (
  <div className="guia">
    <b>Guia de consulta</b>
    <dl>
      <dt>Paciente</dt>
      <dd>Nina Castro</dd>
      <dt>Médico</dt>
      <dd>Dr. Caio</dd>
    </dl>
    <span className="ok">
      <svg
        viewBox="0 0 12 12"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M2 6.500l2.700 2.700L10 3.500" />
      </svg>
      Autorizada
    </span>
  </div>
);

// qty and min in the same unit. full is what the bar counts as 100 %.
const STOCK = [
  { name: "Luva de procedimento", unit: "caixas", qty: 18, min: 6, full: 24 },
  { name: "Seringa 5 ml", unit: "unidades", qty: 140, min: 60, full: 200 },
  { name: "Gaze estéril", unit: "pacotes", qty: 7, min: 15, full: 60 },
  { name: "Álcool 70%", unit: "frascos", qty: 11, min: 4, full: 16 },
];
const Estoque = () => (
  <ul>
    {STOCK.map((i) => (
      <li key={i.name} data-low={i.qty < i.min ? "" : undefined}>
        <b>{i.name}</b>
        <span className="n">
          {i.qty} <small>{i.unit}</small>
        </span>
        <span className="lv">
          <i style={{ width: `${(i.qty / i.full) * 100}%` }} />
          <u style={{ left: `${(i.min / i.full) * 100}%` }} />
        </span>
        <span className="st">
          {i.qty < i.min ? (
            <>
              <svg viewBox="0 0 12 12" aria-hidden="true">
                <path d="M6 1 11.300 10.500H.7z" />
                <path
                  d="M6 4.500v2.800M6 8.900v.1"
                  stroke="#fff"
                  strokeWidth="1.200"
                  strokeLinecap="round"
                />
              </svg>
              Repor
            </>
          ) : (
            `Mínimo ${i.min}`
          )}
        </span>
      </li>
    ))}
  </ul>
);

/** Add a drawing here and use its name in content/modules.ts. */
export const ARTS = {
  agenda: Agenda,
  medicos: Medicos,
  pacientes: Pacientes,
  faturamento: Faturamento,
  prontuario: Prontuario,
  whatsapp: Whatsapp,
  financeiro: Financeiro,
  convenios: Convenios,
  estoque: Estoque,
};
export type ArtName = keyof typeof ARTS;
