import type { ArtName } from "../mosaic-arts";

/**
 * THE LIST OF MODULES. To add, edit, reorder or remove a block, change only this file.
 * When a module ships, change its status to "ativo": the badge goes away here and in the pricing list.
 */
export type Module = {
  /** anchor of the block (#agenda) and of the navbar link */
  id: string;
  /** first words, dark */
  title: string;
  /** the rest of the sentence, lighter */
  text: string;
  status: "ativo" | "em breve";
  /** width on desktop, out of 12. Each row should add up to 12. A block with 12 lies down. */
  cols: 3 | 4 | 5 | 6 | 7 | 8 | 12;
  /** drawing inside the block, from mosaic-arts.tsx. Leave it out for a text-only block. */
  art?: ArtName;
  /** ribbon behind the drawing */
  silk?: "manha" | "tarde";
};

export const MODULES: Module[] = [
  {
    id: "agenda",
    title: "Agenda",
    text: "que só aceita horário livre. Escolha um paciente e toque num horário.",
    status: "ativo",
    cols: 8,
    art: "agenda",
    silk: "manha",
  },
  {
    id: "medicos",
    title: "Médicos",
    text: "com dias, horários e valor da consulta de cada um.",
    status: "ativo",
    cols: 4,
    art: "medicos",
  },
  {
    id: "pacientes",
    title: "Pacientes",
    text: "com contato à mão e exportação da lista.",
    status: "ativo",
    cols: 5,
    art: "pacientes",
  },
  {
    id: "faturamento",
    title: "Faturamento",
    text: "por dia e por médico, somado a cada consulta marcada.",
    status: "ativo",
    cols: 7,
    art: "faturamento",
    silk: "tarde",
  },
  {
    id: "prontuario",
    title: "Prontuário",
    text: "com o histórico de cada atendimento.",
    status: "em breve",
    cols: 3,
    art: "prontuario",
  },
  {
    id: "whatsapp",
    title: "WhatsApp",
    text: "para o paciente confirmar a consulta.",
    status: "em breve",
    cols: 3,
    art: "whatsapp",
  },
  {
    id: "financeiro",
    title: "Financeiro",
    text: "com contas e repasse aos médicos.",
    status: "em breve",
    cols: 3,
    art: "financeiro",
  },
  {
    id: "convenios",
    title: "Convênios",
    text: "com guias no padrão TISS.",
    status: "em breve",
    cols: 3,
    art: "convenios",
  },
  {
    id: "estoque",
    title: "Estoque",
    text: "e almoxarifado, com aviso antes de o material acabar.",
    status: "em breve",
    cols: 12,
    art: "estoque",
  },
];

export const ACTIVE = MODULES.filter((m) => m.status === "ativo");
export const SOON = MODULES.filter((m) => m.status === "em breve");
