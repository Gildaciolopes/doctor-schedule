"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { LINKS } from "./content/contact";
import { ACTIVE } from "./content/modules";
import { glassLens, glassPane } from "./engine/liquid-glass";
import { LogoMark } from "./logo-mark";

const SECTIONS = [
  ...ACTIVE.map((m) => ({ id: m.id, title: m.title })),
  { id: "preco", title: "Preço" },
];

export function Navbar() {
  const bar = useRef<HTMLElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const [here, setHere] = useState("");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const el = bar.current!;
    const undo = [...el.querySelectorAll<HTMLElement>(".glass")].map((g) =>
      glassPane(g),
    );
    undo.push(glassLens(el.querySelector<HTMLElement>(".links")!));
    // The section in the middle of the screen is the current one. Blocks side by side: a click decides between them.
    const seen = new Set<string>();
    const middle = new IntersectionObserver(
      (list) => {
        for (const e of list)
          seen[e.isIntersecting ? "add" : "delete"](e.target.id);
        setHere((now) =>
          seen.has(now)
            ? now
            : (SECTIONS.find((s) => seen.has(s.id))?.id ?? ""),
        );
      },
      { rootMargin: "-40% 0px -50% 0px" },
    );
    for (const s of SECTIONS) {
      const section = document.getElementById(s.id);
      if (section) middle.observe(section);
    }
    return () => {
      middle.disconnect();
      undo.forEach((f) => f());
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    addEventListener("keydown", close);
    return () => removeEventListener("keydown", close);
  }, [open]);

  return (
    <>
      <header ref={bar} className="bar">
        <Link
          className="brand glass"
          href="#topo"
          aria-label="dr.schedule, início"
        >
          <LogoMark />
          <span>dr.schedule</span>
        </Link>
        <nav className="links glass glass-tabs" aria-label="Principal">
          {SECTIONS.map((s) => (
            <Link
              key={s.id}
              href={`#${s.id}`}
              aria-current={here === s.id ? "true" : undefined}
              onClick={() => setHere(s.id)}
            >
              {s.title}
            </Link>
          ))}
        </nav>
        <div className="bar-acts">
          <Link className="btn plain" href={LINKS.login}>
            Entrar
          </Link>
          <Link className="btn main" href={LINKS.trial}>
            Testar grátis
          </Link>
          <button
            ref={button}
            className="menu-btn glass"
            type="button"
            aria-expanded={open}
            aria-controls="menu"
            aria-label={open ? "Fechar menu" : "Abrir menu"}
            onClick={() => setOpen(!open)}
          >
            <i />
            <i />
          </button>
        </div>
      </header>
      <nav
        className="menu"
        id="menu"
        aria-label="Menu"
        hidden={!open}
        onClick={() => setOpen(false)}
      >
        {SECTIONS.map((s) => (
          <Link key={s.id} href={`#${s.id}`}>
            {s.title}
          </Link>
        ))}
        <Link href={LINKS.login}>Entrar</Link>
      </nav>
    </>
  );
}
