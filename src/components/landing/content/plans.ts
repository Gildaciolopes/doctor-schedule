import { LINKS } from "./contact";
import { SOON } from "./modules";

/** THE PLANS. The first one whose limit fits the chosen number of doctors is the suggestion. */
export type Plan = {
  id: string;
  name: string;
  status: "ativo" | "em breve";
  /** monthly price in reais. null = not decided yet */
  price: number | null;
  /** most doctors the plan takes. null = unlimited */
  doctors: number | null;
  audience: string;
  lead?: string;
  items: string[];
  action: string;
  href: string;
  note: string;
};

export const PLANS: Plan[] = [
  {
    id: "essential",
    name: "Essential",
    status: "ativo",
    price: 59,
    doctors: 10,
    audience: "Para quem atende sozinho e para equipes de até 10.",
    items: [
      "Até 10 médicos",
      "Agendamentos ilimitados",
      "Cadastro de pacientes",
      "Painel de faturamento e consultas",
      "Suporte por e-mail",
    ],
    action: "Testar 30 dias grátis",
    href: LINKS.trial,
    note: "Sem cartão. Assine só se quiser continuar.",
  },
  {
    id: "clinic",
    name: "Clinic",
    status: "em breve",
    price: null,
    doctors: null,
    audience: "Para a clínica que passou de 10.",
    lead: "Tudo do Essential, e mais:",
    items: ["Médicos ilimitados", ...SOON.map((m) => m.title)],
    action: "Quero ser avisado",
    href: LINKS.notify,
    note: "Valor ainda não definido.",
  },
];
export const ESSENTIAL = PLANS[0];

/** The slider goes up to MAX_DOCTORS, and its last stop means "or more". */
export const MAX_DOCTORS = 12;
export const START_DOCTORS = 4;
