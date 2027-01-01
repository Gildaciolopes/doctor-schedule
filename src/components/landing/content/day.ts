// The example day behind the hero, the journey and the closing section. People, labels and revenue are computed from this list.
// Hours are minutes of the day: 510 is 08:30.
export const OPEN = 480;
export const CLOSE = 1110;
/** Minutes a visit takes. */
export const LENGTH = 50;

export const DOCTORS: {
  name: string;
  price: number;
  hours: [at: number, patient: string][];
}[] = [
  {
    name: "Dra. Ana",
    price: 220,
    hours: [
      [510, "Mariana"],
      [600, "Jorge"],
      [690, "Beatriz"],
      [840, "Rafael"],
      [930, "Célia"],
      [1020, "Otávio"],
    ],
  },
  {
    name: "Dr. Caio",
    price: 320,
    hours: [
      [540, "Paulo"],
      [630, "Nina"],
      [780, "Sérgio"],
      [870, "Lara"],
      [990, "Tomás"],
    ],
  },
  {
    name: "Dra. Lívia",
    price: 260,
    hours: [
      [570, "Theo"],
      [660, "Alice"],
      [810, "Davi"],
      [900, "Ruth"],
      [990, "Ivo"],
    ],
  },
];

export type Visit = {
  at: number;
  end: number;
  name: string;
  room: number;
  price: number;
  seat: number;
};

export const VISITS: Visit[] = DOCTORS.flatMap((d, room) =>
  d.hours.map(([at, name]) => ({
    at,
    name,
    room,
    price: d.price,
    end: at + LENGTH,
    seat: 0,
  })),
).sort((a, b) => a.at - b.at);

// Seats in the waiting room: the first one free at that moment.
const free = Array<number>(6).fill(0);
for (const v of VISITS) {
  v.seat = [1, 4, 2, 3, 0, 5].find((s) => free[s] <= v.at - 45) ?? 5;
  free[v.seat] = v.at;
}

export const now = (t: number) => ({
  inside: VISITS.filter((v) => t >= v.at && t < v.end).length,
  waiting: VISITS.filter((v) => t >= v.at - 32 && t < v.at).length,
  revenue: VISITS.filter((v) => t >= v.at).reduce((s, v) => s + v.price, 0),
});

/** What the label of a doctor says at a given minute. */
export function doctorAt(i: number, t: number, hm: (m: number) => string) {
  const { hours } = DOCTORS[i];
  const current = hours.find(([at]) => t >= at && t < at + LENGTH);
  const next = hours.find(([at]) => at > t);
  if (current) return { busy: true, text: `${current[1]}, ${hm(current[0])}` };
  return {
    busy: false,
    text: next ? `Próximo às ${hm(next[0])}` : "Agenda concluída",
  };
}
