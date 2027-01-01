/** Facts about the site that search engines and share cards need. */
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const SITE = {
  name: "dr.schedule",
  url: host
    ? `https://${host}`
    : (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"),
  title: "dr.schedule: sistema para clínicas e consultórios",
  description:
    "Agenda, médicos, pacientes e faturamento da clínica na mesma tela. R$ 59 por mês com até 10 médicos. Teste grátis por 30 dias, sem cartão.",
};

/** Preview deployments must stay out of search results. */
export const INDEXABLE =
  !process.env.VERCEL_ENV || process.env.VERCEL_ENV === "production";
