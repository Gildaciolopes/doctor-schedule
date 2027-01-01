import Image from "next/image";
import Link from "next/link";

import { LINKS } from "./content/contact";
import { CLOSE, doctorAt, DOCTORS, now, OPEN } from "./content/day";
import { ESSENTIAL } from "./content/plans";
import { brl, hm } from "./engine/util";

/** The hour the page opens at. */
const START = 556;

export function Hero() {
  const at = now(START);
  return (
    <section className="hero" id="topo">
      <div className="frame" />
      <div
        className="stage"
        role="img"
        aria-label="Maquete 3D de uma clínica com recepção e três consultórios. As pessoas chegam, esperam e são atendidas conforme a hora."
      />
      <Image
        className="poster"
        src="/landing/clinica.webp"
        alt=""
        width={1200}
        height={826}
        sizes="(max-width: 820px) 100vw, 55vw"
      />
      <div className="say">
        <p className="live">
          <b>Às {hm(START - (START % 5))} na clínica:</b>
          <span>
            {at.inside} em consulta, {at.waiting} na espera, {brl(at.revenue)}{" "}
            no dia
          </span>
        </p>
        <h1>A clínica inteira na mesma tela.</h1>
        <p className="lead">
          Sistema para clínicas com agenda, médicos, pacientes e faturamento.
        </p>
        <div className="acts">
          <Link className="btn main" href={LINKS.trial}>
            Testar 30 dias grátis
            <svg
              viewBox="0 0 8 10"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M2 1l4 4-4 4" />
            </svg>
          </Link>
          <Link className="btn plain" href={LINKS.demo}>
            Ver demonstração
          </Link>
        </div>
        <p className="terms">
          Sem cartão. Depois, R$ {ESSENTIAL.price} por mês.
        </p>
      </div>
      {DOCTORS.map((d, i) => {
        const { busy, text } = doctorAt(i, START, hm);
        return (
          <div key={d.name} className="tag" data-busy={busy ? "" : undefined}>
            <b>{d.name}</b>
            <span>{text}</span>
          </div>
        );
      })}
      <p className="note">Mova a hora. Dados de exemplo.</p>
      <div className="day">
        <i className="day-glass glass" />
        <button
          className="play"
          type="button"
          aria-pressed="true"
          aria-label="Pausar o dia"
        >
          <svg
            className="i-play"
            viewBox="0 0 16 16"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M4 2.6c0-.9 1-1.4 1.700-.9l7.600 5.400c.6.400.6 1.400 0 1.800l-7.600 5.400c-.7.5-1.700 0-1.700-.9z" />
          </svg>
          <svg
            className="i-pause"
            viewBox="0 0 16 16"
            fill="currentColor"
            aria-hidden="true"
          >
            <rect x="3" y="2" width="3.600" height="12" rx="1.200" />
            <rect x="9.400" y="2" width="3.600" height="12" rx="1.200" />
          </svg>
        </button>
        <output className="clock" htmlFor="hour" aria-live="off">
          {hm(START)}
        </output>
        <label className="range">
          <span className="sr-only">Hora do dia</span>
          <input
            id="hour"
            type="range"
            min={OPEN}
            max={CLOSE}
            step={1}
            defaultValue={START}
          />
          <span className="track">
            <i />
          </span>
          <span className="thumb" />
        </label>
      </div>
    </section>
  );
}
