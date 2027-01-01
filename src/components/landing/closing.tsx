import Image from "next/image";
import Link from "next/link";

import { LINKS, OWNER } from "./content/contact";
import { CLOSE, DOCTORS, now, VISITS } from "./content/day";
import { ACTIVE } from "./content/modules";
import { brl, hm } from "./engine/util";
import { LogoMark } from "./logo-mark";

export function Closing() {
  const total = now(CLOSE).revenue;
  return (
    <section className="final" aria-labelledby="final-t">
      <div className="stage" aria-hidden="true" />
      <Image
        className="poster"
        src="/landing/clinica.webp"
        alt=""
        width={1200}
        height={826}
        sizes="(max-width: 820px) 100vw, 55vw"
      />
      <div className="end">
        <p className="end-k">{hm(CLOSE)}, a clínica fechou.</p>
        <h2 id="final-t">
          O dia rendeu <b data-count={total}>{brl(total)}</b>.{" "}
          <span>A conta já está feita.</span>
        </h2>
        <div className="acts">
          <Link className="btn main" href={LINKS.trial}>
            Testar 30 dias grátis
          </Link>
          <a
            className="btn night"
            href={LINKS.talk}
            target="_blank"
            rel="noopener"
          >
            Conversar no WhatsApp
          </a>
        </div>
        <p className="end-n">
          {VISITS.length} consultas, {DOCTORS.length} médicos. Dados de exemplo.
        </p>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="foot">
      <div className="foot-in">
        <Link
          className="foot-b"
          href="#topo"
          aria-label="dr.schedule, voltar ao início"
        >
          <LogoMark />
          <span>dr.schedule</span>
        </Link>
        <nav aria-labelledby="f-produto">
          <h2 id="f-produto">Produto</h2>
          <ul>
            {ACTIVE.map((m) => (
              <li key={m.id}>
                <Link href={`#${m.id}`}>{m.title}</Link>
              </li>
            ))}
            <li>
              <Link href="#preco">Preço</Link>
            </li>
            <li>
              <Link href="#perguntas">Perguntas frequentes</Link>
            </li>
          </ul>
        </nav>
        <nav aria-labelledby="f-conta">
          <h2 id="f-conta">Conta</h2>
          <ul>
            <li>
              <Link href={LINKS.login}>Entrar</Link>
            </li>
            <li>
              <Link href={LINKS.trial}>Criar conta</Link>
            </li>
          </ul>
        </nav>
        <nav aria-labelledby="f-contato">
          <h2 id="f-contato">Contato</h2>
          <ul>
            <li>
              <a href={LINKS.talk} target="_blank" rel="noopener">
                WhatsApp {OWNER.phone}
              </a>
            </li>
            <li>
              <a href={`mailto:${OWNER.email}`}>{OWNER.email}</a>
            </li>
          </ul>
        </nav>
        <div className="legal">
          <p>
            © {new Date().getFullYear()} {OWNER.name}. CNPJ {OWNER.cnpj}
          </p>
          <p>
            <Link href={LINKS.privacy}>Privacidade</Link>
            <Link href={LINKS.terms}>Termos de uso</Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
