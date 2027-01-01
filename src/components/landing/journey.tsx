import type { CSSProperties } from "react";

import { STEPS } from "./content/journey";
import { hm } from "./engine/util";

export function Journey() {
  return (
    <section
      className="journey"
      id="jornada"
      aria-labelledby="jornada-t"
      style={{ "--n": STEPS.length } as CSSProperties}
    >
      <div className="stage-pin">
        <div className="stage3d" aria-hidden="true" />
        <div className="shade" />
        <div className="tale">
          <h2 id="jornada-t">
            A mesma consulta, do começo ao fim.{" "}
            <span>Marcada uma vez, usada pela clínica inteira.</span>
          </h2>
          <ol>
            {STEPS.map((s, i) => (
              <li
                key={s.title}
                data-on={i ? undefined : ""}
                aria-current={i ? undefined : "step"}
              >
                <h3>
                  <button type="button">{s.title}</button>
                </h3>
                <div className="more">
                  <p>{s.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
        {/* What the words already say, drawn as the app would show it. */}
        <div className="cards" aria-hidden="true">
          {STEPS.map(({ card, title, from }, i) => (
            <div key={title} className="card" data-on={i ? undefined : ""}>
              <p className="card-h">
                <span>{card.head}</span>
                <time>{hm(from)}</time>
              </p>
              <ul>
                {card.rows.map(([label, value], n) => (
                  <li key={label} className={n === card.me ? "me" : undefined}>
                    <b>{label}</b>
                    <span>{value}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
