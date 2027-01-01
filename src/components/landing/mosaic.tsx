"use client";

import { type CSSProperties, useReducer } from "react";

import { reduce, START } from "./content/example-clinic";
import { MODULES } from "./content/modules";
import { ARTS } from "./mosaic-arts";

export function Mosaic() {
  const [clinic, act] = useReducer(reduce, START);
  return (
    <section className="mosaic" aria-labelledby="modulos">
      <div className="wrap">
        <h2 id="modulos">
          Um sistema para a clínica toda.{" "}
          <span>
            Marque uma consulta na agenda e veja o paciente e o faturamento
            mudarem junto.
          </span>
        </h2>
        <div className="tiles">
          {MODULES.map((m) => {
            const Art = m.art && ARTS[m.art];
            const soon = m.status !== "ativo";
            return (
              <article
                key={m.id}
                id={m.id}
                className="tile"
                data-soon={soon ? "" : undefined}
                data-wide={m.cols === 12 ? "" : undefined}
                data-silk={m.silk}
                style={{ "--cols": m.cols } as CSSProperties}
              >
                <div className="words">
                  {soon && <span className="soon">Em breve</span>}
                  <h3>
                    {m.title} <span>{m.text}</span>
                  </h3>
                </div>
                {Art && (
                  <div className={`art art-${m.art}`}>
                    <Art clinic={clinic} act={act} />
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
