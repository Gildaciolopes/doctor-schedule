import { SITE } from "@/lib/site";

import { OWNER } from "./content/contact";
import { ACTIVE } from "./content/modules";
import { ESSENTIAL } from "./content/plans";

/**
 * Says to machines what the page already says to people. No rating or review: there is none to show yet,
 * and Google asks for a real one before it draws stars.
 */
export function StructuredData() {
  const id = (name: string) => `${SITE.url}/#${name}`;
  const data = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": id("organizacao"),
        name: SITE.name,
        legalName: OWNER.name,
        taxID: OWNER.cnpj,
        url: SITE.url,
        logo: `${SITE.url}/landing/logo.png`,
        contactPoint: {
          "@type": "ContactPoint",
          contactType: "customer support",
          telephone: OWNER.phoneIntl,
          email: OWNER.email,
          availableLanguage: "pt-BR",
        },
      },
      {
        "@type": "WebSite",
        "@id": id("site"),
        name: SITE.name,
        url: SITE.url,
        inLanguage: "pt-BR",
        publisher: { "@id": id("organizacao") },
      },
      {
        "@type": "SoftwareApplication",
        "@id": id("app"),
        name: SITE.name,
        description: SITE.description,
        url: SITE.url,
        image: `${SITE.url}/opengraph-image.png`,
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web",
        inLanguage: "pt-BR",
        featureList: ACTIVE.map((m) =>
          `${m.title} ${m.text}`.replace(/ Escolha um paciente.*$/, ""),
        ),
        offers: {
          "@type": "Offer",
          name: ESSENTIAL.name,
          price: ESSENTIAL.price,
          priceCurrency: "BRL",
          description: `Por mês, com até ${ESSENTIAL.doctors} médicos. Teste grátis por 30 dias, sem cartão.`,
          url: `${SITE.url}/#preco`,
        },
        publisher: { "@id": id("organizacao") },
      },
    ],
  };
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, "\\u003c"),
      }}
    />
  );
}
