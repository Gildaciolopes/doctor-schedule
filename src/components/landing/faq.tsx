import { LINKS } from "./content/contact";
import { FAQ } from "./content/faq";

export function Faq() {
  return (
    <section className="faq" id="perguntas" aria-labelledby="faq-t">
      <div className="wrap">
        <div>
          <h2 id="faq-t">Perguntas frequentes</h2>
          <p>
            Ficou outra dúvida?{" "}
            <a href={LINKS.talk} target="_blank" rel="noopener">
              Pergunte no WhatsApp
            </a>
            .
          </p>
        </div>
        <div className="faq-list">
          {FAQ.map(({ q, a }, i) => (
            <details key={q} open={i === 0}>
              <summary>
                <h3>{q}</h3>
                <i aria-hidden="true" />
              </summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
