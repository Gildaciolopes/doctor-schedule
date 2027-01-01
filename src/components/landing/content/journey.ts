/** The story of one appointment. Words, what the system shows then, and where the camera is. */
export type Step = {
  title: string;
  text: string;
  card: {
    head: string;
    rows: [label: string, value: string][];
    /** row that is the patient */ me: number;
  };
  /** minutes of the day shown while the step is on screen. She must be standing still between them. */
  from: number;
  to: number;
  /** at: point it looks at. h: height of the view in metres of the miniature. yaw, pitch: radians.
   *  tall: shift on phones. seat: look at her chair instead. */
  cam: {
    at: [number, number, number];
    h: number;
    yaw: number;
    pitch: number;
    tall?: number;
    seat?: boolean;
  };
};

/** One of the names in day.ts. */
export const PATIENT = "Nina";

export const STEPS: Step[] = [
  {
    title: "Marcada",
    text: "A recepção escolhe o médico e um horário livre. O valor da consulta vem junto.",
    card: {
      head: "Nova consulta",
      me: 0,
      rows: [
        ["Nina Castro", "10:30"],
        ["Médico", "Dr. Caio"],
        ["Valor", "R$ 320"],
      ],
    },
    from: 569,
    to: 571,
    cam: { at: [0.5, 0, 1.9], h: 16.5, yaw: 0.5, pitch: 0.6, tall: -3.2 },
  },
  {
    title: "Na recepção",
    text: "Ela chega e o cadastro já está lá, com telefone e e-mail.",
    card: {
      head: "Paciente",
      me: 0,
      rows: [
        ["Nina Castro", ""],
        ["Telefone", "(11) 90000-0112"],
        ["E-mail", "nina@exemplo.com"],
      ],
    },
    from: 583,
    to: 587.5,
    cam: { at: [-3.3, 0.45, 2], h: 5.4, yaw: 0.12, pitch: 0.58 },
  },
  {
    title: "Na espera",
    text: "A lista do dia mostra quem entra agora e quem vem depois.",
    card: {
      head: "Consultas de hoje",
      me: 1,
      rows: [
        ["Jorge", "10:00"],
        ["Nina Castro", "10:30"],
        ["Alice", "11:00"],
      ],
    },
    from: 599,
    to: 616.5,
    cam: { at: [0, 0.45, 0], h: 5, yaw: 0.42, pitch: 0.52, seat: true },
  },
  {
    title: "Com o médico",
    text: "O horário é dela. Ninguém mais consegue marcar por cima.",
    card: {
      head: "Agenda do Dr. Caio",
      me: 1,
      rows: [
        ["10:00", "livre"],
        ["Nina Castro", "10:30"],
        ["11:00", "Sérgio"],
      ],
    },
    from: 631,
    to: 679.5,
    cam: { at: [0.35, 0.5, -2.35], h: 4.5, yaw: 0.3, pitch: 0.54 },
  },
  {
    title: "No faturamento",
    text: "O valor já conta no total do dia e no do médico, sem ninguém digitar de novo.",
    card: {
      head: "Faturamento de hoje",
      me: 0,
      rows: [
        ["Nina Castro", "R$ 320"],
        ["Dr. Caio", "R$ 960"],
        ["Clínica", "R$ 2.140"],
      ],
    },
    from: 693,
    to: 695,
    cam: { at: [-2.9, 0.4, 1.9], h: 6.6, yaw: -0.22, pitch: 0.66 },
  },
];
