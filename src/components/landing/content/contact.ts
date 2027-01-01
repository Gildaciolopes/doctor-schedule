// Contact, company data and where the buttons go.
export const OWNER = {
  name: "Gildácio Lopes",
  cnpj: "66.682.275/0001-60",
  email: "contato.gildaciolopes@gmail.com",
  phone: "(86) 99827-9477",
  phoneIntl: "+5586998279477",
};

const whats = (text: string) =>
  `https://wa.me/${OWNER.phoneIntl.slice(1)}?text=${encodeURIComponent(text)}`;

export const LINKS = {
  login: "/authentication",
  // Today this is the address that starts the 30-day trial. See issue #14.
  trial: "/authentication?demo=true",
  // Until the demo without signup exists (#14): the interactive schedule of this page.
  demo: "#agenda",
  notify: whats(
    "Oi! Quero ser avisado quando o plano Clinic do dr.schedule sair.",
  ),
  talk: whats("Oi! Vi o dr.schedule e quero tirar uma dúvida."),
  privacy: "/privacy",
  terms: "/terms",
};
