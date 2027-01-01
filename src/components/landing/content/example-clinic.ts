// The example clinic behind the mosaic. One booking changes the schedule, the patients and the revenue together.
export const DOCS = [
  {
    name: "Dra. Ana",
    area: "Clínica médica",
    price: 220,
    days: [1, 5],
    from: "08:00",
    to: "18:00",
    tone: "blue",
  },
  {
    name: "Dr. Caio",
    area: "Dermatologia",
    price: 320,
    days: [2, 5],
    from: "09:00",
    to: "17:30",
    tone: "coral",
  },
  {
    name: "Dra. Lívia",
    area: "Pediatria",
    price: 260,
    days: [1, 4],
    from: "08:30",
    to: "18:00",
    tone: "mint",
  },
] as const;
export const SLOTS = ["09:00", "09:30", "10:00", "10:30", "11:00", "11:30"];

type Patient = { name: string; phone: string };
export type Clinic = {
  /** "doctor-hour" to first name */
  taken: Record<string, string>;
  queue: Patient[];
  patients: Patient[];
  /** name of the patient that has just been booked */
  fresh: string | null;
  week: [day: string, revenue: number][];
  pick: number;
  /** doctor whose column is highlighted, or -1 */
  focus: number;
  last: { n: number; ok: boolean; key: string; text: string } | null;
};

export const START: Clinic = {
  taken: {
    "0-09:00": "Mariana",
    "0-10:00": "Jorge",
    "0-11:30": "Beatriz",
    "1-09:00": "Paulo",
    "1-10:30": "Nina",
    "1-11:00": "Sérgio",
    "2-09:30": "Theo",
    "2-11:00": "Alice",
  },
  queue: [
    { name: "Júlia Prado", phone: "(11) 90000-0101" },
    { name: "Pedro Nunes", phone: "(11) 90000-0102" },
    { name: "Nádia Reis", phone: "(11) 90000-0103" },
  ],
  patients: [
    { name: "Mariana Alves", phone: "(11) 90000-0110" },
    { name: "Jorge Lima", phone: "(11) 90000-0111" },
    { name: "Nina Castro", phone: "(11) 90000-0112" },
    { name: "Paulo Dias", phone: "(11) 90000-0113" },
    { name: "Alice Moura", phone: "(11) 90000-0114" },
  ],
  fresh: null,
  week: [
    ["seg", 2140],
    ["ter", 2680],
    ["qua", 1900],
    ["qui", 3020],
  ],
  pick: 0,
  focus: -1,
  last: null,
};

export type Action =
  | { type: "pick"; i: number }
  | { type: "focus"; i: number }
  | { type: "book"; doc: number; slot: string }
  | { type: "reset" };

export function reduce(s: Clinic, a: Action): Clinic {
  if (a.type === "reset") return START;
  if (a.type === "pick") return { ...s, pick: a.i };
  if (a.type === "focus") return { ...s, focus: s.focus === a.i ? -1 : a.i };
  const key = `${a.doc}-${a.slot}`;
  const doc = DOCS[a.doc];
  const n = (s.last?.n ?? 0) + 1;
  if (s.taken[key])
    return {
      ...s,
      last: {
        n,
        ok: false,
        key,
        text: `${a.slot} com ${doc.name} já é de ${s.taken[key]}. Escolha um horário livre.`,
      },
    };
  const who = s.queue[s.pick];
  if (!who) return s;
  const first = who.name.split(" ")[0];
  return {
    ...s,
    pick: 0,
    queue: s.queue.filter((p) => p !== who),
    taken: { ...s.taken, [key]: first },
    patients: [who, ...s.patients].slice(0, 5),
    fresh: who.name,
    last: {
      n,
      ok: true,
      key,
      text: `${first}, ${a.slot} com ${doc.name}. R$ ${doc.price} no faturamento de hoje.`,
    },
  };
}

/** Revenue of today for each doctor, straight from the schedule. */
export const todayOf = (s: Clinic) =>
  DOCS.map(
    (d, i) =>
      Object.keys(s.taken).filter((k) => k.startsWith(`${i}-`)).length *
      d.price,
  );
