import { SOON } from "./modules";
import { ESSENTIAL } from "./plans";

const soon = SOON.map((m) =>
  m.title.replace(/^(Prontuário|Financeiro|Convênios|Estoque)$/, (t) =>
    t.toLowerCase(),
  ),
);
const soonList = `${soon.slice(0, -1).join(", ")} e ${soon.at(-1)}`;

/** Questions people ask before signing up. Every answer has to be true in the app today. */
export const FAQ: { q: string; a: string }[] = [
  {
    q: "O que é o dr.schedule?",
    a: "É um sistema online para clínicas e consultórios. Ele reúne a agenda, os médicos, os pacientes e o faturamento das consultas no mesmo lugar.",
  },
  {
    q: "Quanto custa?",
    a: `O plano ${ESSENTIAL.name} custa R$ ${ESSENTIAL.price} por mês para a clínica inteira, com até ${ESSENTIAL.doctors} médicos e agendamentos ilimitados. O valor não muda com o número de médicos dentro desse limite.`,
  },
  {
    q: "Como funciona o teste grátis?",
    a: "São 30 dias de uso sem informar cartão. No fim, você decide se assina. Nada é cobrado automaticamente.",
  },
  {
    q: "Serve para um consultório com um médico só?",
    a: "Serve. Você cadastra um médico, define dias, horários e valor da consulta, e já pode marcar.",
  },
  {
    q: "Como o sistema evita dois pacientes no mesmo horário?",
    a: "Ao marcar, o sistema mostra os horários livres daquele médico e recusa um horário que já foi ocupado.",
  },
  {
    q: "Consigo exportar os meus dados?",
    a: "Sim. Médicos, pacientes e agendamentos podem ser baixados em Excel ou PDF.",
  },
  {
    q: "Já tem prontuário, WhatsApp ou convênios?",
    a: `Ainda não. ${soonList.charAt(0).toUpperCase()}${soonList.slice(1)} estão planejados para o plano Clinic, sem data definida. Hoje o sistema cobre agenda, médicos, pacientes e faturamento das consultas.`,
  },
  {
    q: "Preciso instalar alguma coisa?",
    a: "Não. O dr.schedule abre no navegador, no computador ou no celular.",
  },
];
