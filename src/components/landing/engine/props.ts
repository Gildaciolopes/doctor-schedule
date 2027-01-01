// Plants and surfaces of the miniature. Foliage is one mesh per plant: hundreds of small leaves whose normals follow
// the crown, so it shades softly like a volume and still has a leafy edge.
import * as THREE from "three";
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const between = (a: number, b: number) => a + (b - a) * rnd();
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const leafMat = new THREE.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.62,
  side: THREE.DoubleSide,
});
const coreMats = new Map<string, THREE.Material>();
const shadow = <T extends THREE.Object3D>(m: T) => {
  m.castShadow = m.receiveShadow = true;
  return m;
};
type Blob = [x: number, y: number, z: number, r: number];
type Point = [number, number, number];
type Leaves = { leaves?: number; size?: number; dark?: string; light?: string };
function geometry(pos: number[], nor: number[], col: number[]) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  return g;
}

/** blobs: [x, y, z, r]. */
export function foliage(
  blobs: Blob[],
  {
    leaves = 900,
    size = 0.13,
    dark = "#2c7a4b",
    light = "#a5d86e",
  }: Leaves = {},
) {
  const pos: number[] = [],
    nor: number[] = [],
    col: number[] = [],
    A = new THREE.Color(dark),
    B = new THREE.Color(light),
    c = new THREE.Color();
  const area = blobs.reduce((s, b) => s + b[3] ** 2, 0),
    ys = blobs.flatMap((b) => [b[1] - b[3], b[1] + b[3]]),
    lo = Math.min(...ys),
    hi = Math.max(...ys);
  for (const b of blobs)
    for (let i = 0, n = Math.round((leaves * b[3] ** 2) / area); i < n; i++) {
      const y = between(-0.85, 1),
        a = between(0, 6.283),
        q = Math.sqrt(1 - y * y),
        d = V(Math.cos(a) * q, y, Math.sin(a) * q),
        p = V(b[0], b[1], b[2]).addScaledVector(d, b[3] * between(0.84, 1.04));
      if (
        blobs.some(
          (o) =>
            o !== b &&
            Math.hypot(p.x - o[0], p.y - o[1], p.z - o[2]) < o[3] * 0.82,
        )
      )
        continue;
      const face = d
        .clone()
        .add(V(between(-0.6, 0.6), between(-0.3, 0.6), between(-0.6, 0.6)))
        .normalize();
      const tip = V(between(-1, 1), between(-1.3, 0.3), between(-1, 1))
          .cross(face)
          .normalize(),
        side = tip.clone().cross(face),
        s = size * between(0.7, 1.25);
      const at = (t: number, w: number, up: number) =>
        p
          .clone()
          .addScaledVector(tip, t * s)
          .addScaledVector(side, w * s)
          .addScaledVector(face, up * s);
      const P = [
        at(-0.5, 0, 0),
        at(0, 0.34, 0.14),
        at(0.62, 0, 0.02),
        at(0, -0.34, 0.14),
      ];
      const n2 = d
        .clone()
        .multiplyScalar(0.8)
        .addScaledVector(face, 0.35)
        .add(V(0, 0.2, 0))
        .normalize();
      c.lerpColors(
        A,
        B,
        Math.min(
          1,
          Math.max(
            0,
            0.15 +
              0.62 * ((p.y - lo) / (hi - lo)) * (0.6 + 0.4 * d.y) +
              between(-0.1, 0.24),
          ),
        ),
      );
      for (const k of [0, 1, 2, 0, 2, 3]) {
        pos.push(P[k].x, P[k].y, P[k].z);
        nor.push(n2.x, n2.y, n2.z);
        col.push(c.r, c.g, c.b);
      }
    }
  const g = new THREE.Group();
  g.add(shadow(new THREE.Mesh(geometry(pos, nor, col), leafMat)));
  if (!coreMats.has(dark))
    coreMats.set(
      dark,
      new THREE.MeshStandardMaterial({
        color: A.clone().multiplyScalar(0.9),
        roughness: 1,
      }),
    );
  for (const b of blobs) {
    const m = shadow(
      new THREE.Mesh(
        new THREE.IcosahedronGeometry(b[3] * 0.86, 3),
        coreMats.get(dark)!,
      ),
    );
    m.position.set(b[0], b[1], b[2]);
    g.add(m);
  }
  return g;
}

const bark = new THREE.MeshStandardMaterial({
  color: "#8a6a50",
  roughness: 0.95,
});
/** A limb that tapers along a curve. */
function limb(points: Point[], r0: number, r1: number) {
  const c = new THREE.CatmullRomCurve3(points.map((p) => V(...p))),
    seg = 14,
    ring = 10,
    g = new THREE.TubeGeometry(c, seg, 1, ring),
    p = g.attributes.position,
    o = new THREE.Vector3(),
    q = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) {
    const t = i / seg;
    c.getPointAt(t, o);
    const r = r0 + (r1 - r0) * t + (t < 0.12 ? (0.12 - t) * r0 * 4 : 0);
    for (let j = 0; j <= ring; j++) {
      const k = i * (ring + 1) + j;
      q.fromBufferAttribute(p, k).sub(o).multiplyScalar(r).add(o);
      p.setXYZ(k, q.x, q.y, q.z);
    }
  }
  return shadow(new THREE.Mesh(g, bark));
}
export function oak(tone?: Leaves) {
  const g = new THREE.Group();
  g.add(
    limb(
      [
        [0, 0, 0],
        [0.03, 0.45, 0],
        [-0.02, 0.85, 0.02],
        [0.02, 1.35, 0],
      ],
      0.095,
      0.05,
    ),
    limb(
      [
        [0, 0.62, 0],
        [0.16, 0.86, 0.05],
        [0.4, 1.12, 0.1],
      ],
      0.05,
      0.025,
    ),
    limb(
      [
        [0, 0.72, 0],
        [-0.17, 0.95, 0.06],
        [-0.4, 1.15, 0.05],
      ],
      0.045,
      0.025,
    ),
  );
  const crown = foliage(
    [
      [0, 1.62, 0, 0.5],
      [0.42, 1.35, 0.12, 0.36],
      [-0.43, 1.38, 0.08, 0.37],
      [0.06, 1.28, 0.4, 0.34],
      [0.02, 1.34, -0.4, 0.36],
      [0.24, 1.95, -0.06, 0.32],
      [-0.24, 1.9, 0.1, 0.3],
    ],
    { leaves: 1900, size: 0.15, ...tone },
  );
  g.add(crown);
  g.userData.crown = crown;
  return g;
}
export function cypress() {
  const g = new THREE.Group();
  g.add(
    limb(
      [
        [0, 0, 0],
        [0, 0.4, 0],
      ],
      0.06,
      0.05,
    ),
  );
  const crown = foliage(
    [
      [0, 0.55, 0, 0.27],
      [0, 0.88, 0, 0.3],
      [0, 1.24, 0, 0.27],
      [0, 1.58, 0, 0.21],
      [0, 1.86, 0, 0.13],
    ],
    { leaves: 950, size: 0.12, dark: "#256b4a", light: "#7cc07a" },
  );
  g.add(crown);
  g.userData.crown = crown;
  return g;
}
export const shrub = (w = 1) =>
  foliage(
    Array.from(
      { length: Math.round(w * 3) + 1 },
      (_, i): Blob => [
        i / 3.2 - w / 2,
        0.2 + (i % 2) * 0.05,
        (i % 2) * 0.07,
        0.24 + (i % 3) * 0.025,
      ],
    ),
    { leaves: 420 * w + 150, size: 0.1, dark: "#2c7a4b", light: "#9bd274" },
  );

/** Long arching leaves, for pots. */
export function blades({
  n = 16,
  len = 0.9,
  width = 0.13,
  lean = 0.55,
  dark = "#1f6b4a",
  light = "#76c486",
} = {}) {
  const pos: number[] = [],
    nor: number[] = [],
    col: number[] = [],
    A = new THREE.Color(dark),
    B = new THREE.Color(light),
    c = new THREE.Color(),
    seg = 7;
  for (let i = 0; i < n; i++) {
    const a = i * 2.399 + between(-0.2, 0.2),
      out = V(Math.cos(a), 0, Math.sin(a)),
      side = V(-out.z, 0, out.x),
      L = len * between(0.7, 1.1),
      k = lean * between(0.5, 1.3),
      rows: [THREE.Vector3, THREE.Vector3, THREE.Vector3, number][] = [];
    for (let s = 0; s <= seg; s++) {
      const t = s / seg,
        mid = V(0, L * (t - 0.32 * k * t * t), 0).addScaledVector(
          out,
          L * k * t * t * 0.85 + 0.03,
        ),
        w = width * Math.sin(Math.PI * Math.min(0.98, 0.12 + t * 0.88)) * 0.5;
      rows.push([
        mid.clone().addScaledVector(side, w),
        mid,
        mid.clone().addScaledVector(side, -w),
        t,
      ]);
    }
    for (let s = 0; s < seg; s++)
      for (const h of [0, 1]) {
        const q = [
            rows[s][h],
            rows[s][h + 1],
            rows[s + 1][h + 1],
            rows[s + 1][h],
          ] as THREE.Vector3[],
          T = [rows[s][3], rows[s][3], rows[s + 1][3], rows[s + 1][3]];
        for (const j of [0, 1, 2, 0, 2, 3]) {
          const nn = out
            .clone()
            .multiplyScalar(0.35 + T[j] * 0.3)
            .add(V(0, 0.75, 0))
            .addScaledVector(side, h ? -0.35 : 0.35)
            .normalize();
          c.lerpColors(A, B, Math.min(1, T[j] * 0.75 + (i % 3) * 0.12));
          pos.push(q[j].x, q[j].y, q[j].z);
          nor.push(nn.x, nn.y, nn.z);
          col.push(c.r, c.g, c.b);
        }
      }
  }
  return shadow(new THREE.Mesh(geometry(pos, nor, col), leafMat));
}

/** Tufts over a rectangle, except where skip(x, z) is true. */
export function grass(
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  n: number,
  skip: (x: number, z: number) => boolean,
) {
  const pos: number[] = [],
    nor: number[] = [],
    col: number[] = [],
    A = new THREE.Color("#6fb964"),
    B = new THREE.Color("#b9e08c"),
    c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const x = between(x0, x1),
      z = between(z0, z1);
    if (skip(x, z)) continue;
    for (let j = 0; j < 3; j++) {
      const a = between(0, 6.28),
        h = between(0.05, 0.12),
        w = 0.016,
        dx = Math.cos(a),
        dz = Math.sin(a),
        ox = between(-0.03, 0.03),
        oz = between(-0.03, 0.03);
      c.lerpColors(A, B, rnd());
      pos.push(
        x + ox - dz * w,
        0,
        z + oz + dx * w,
        x + ox + dz * w,
        0,
        z + oz - dx * w,
        x + ox + dx * h * 0.45,
        h,
        z + oz + dz * h * 0.45,
      );
      for (let k = 0; k < 3; k++) {
        nor.push(0, 1, 0);
        const m = k === 2 ? 1.06 : 0.86;
        col.push(c.r * m, c.g * m, c.b * m);
      }
    }
  }
  const m = new THREE.Mesh(geometry(pos, nor, col), leafMat);
  m.receiveShadow = true;
  return m;
}

function canvas(
  w: number,
  h: number,
  draw: (x: CanvasRenderingContext2D, w: number, h: number) => void,
) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
export const planks = () =>
  canvas(2048, 1400, (x, w, h) => {
    const rows = 26,
      rh = h / rows,
      tones = ["#ecd9bd", "#e6d0b0", "#f0dfc6", "#e2caa8", "#ead5b6"];
    for (let r = 0; r < rows; r++) {
      let at = -rnd() * 420;
      while (at < w) {
        const len = between(330, 560);
        x.fillStyle = tones[Math.floor(rnd() * 5)];
        x.fillRect(at, r * rh, len, rh);
        x.globalAlpha = 0.1;
        x.strokeStyle = "#9a7448";
        for (let k = 0; k < 4; k++) {
          const y = r * rh + between(5, rh - 5);
          x.beginPath();
          x.moveTo(at, y);
          x.bezierCurveTo(
            at + len * 0.3,
            y + between(-5, 5),
            at + len * 0.6,
            y + between(-5, 5),
            at + len,
            y,
          );
          x.stroke();
        }
        x.globalAlpha = 0.38;
        x.fillStyle = "#b08c60";
        x.fillRect(at, r * rh, 2, rh);
        x.globalAlpha = 1;
        at += len;
      }
      x.globalAlpha = 0.38;
      x.fillStyle = "#b08c60";
      x.fillRect(0, r * rh, w, 2);
      x.globalAlpha = 1;
    }
  });
export const tiles = (base: string, line: string, nx: number, ny: number) =>
  canvas(nx * 64, ny * 64, (x, w, h) => {
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < ny; j++) {
        x.fillStyle = base;
        x.fillRect(i * 64, j * 64, 64, 64);
        x.globalAlpha = rnd() * 0.16;
        x.fillStyle = "#fff";
        x.fillRect(i * 64, j * 64, 64, 64);
        x.globalAlpha = 1;
      }
    x.fillStyle = line;
    for (let i = 0; i <= nx; i++) x.fillRect(i * 64 - 1, 0, 2.5, h);
    for (let j = 0; j <= ny; j++) x.fillRect(0, j * 64 - 1, w, 2.5);
  });
/** What a screen shows: a tiny day view. */
export const screen = () =>
  canvas(256, 176, (x, w, h) => {
    x.fillStyle = "#fff";
    x.fillRect(0, 0, w, h);
    x.fillStyle = "#0b68f7";
    x.fillRect(0, 0, w, 26);
    ["#a9ceff", "#ffc39a", "#9fdcc4"].forEach((c, i) => {
      x.fillStyle = c;
      x.fillRect(14 + i * 80, 40 + i * 16, 68, 40);
      x.fillRect(14 + i * 80, 96 + ((i * 22) % 34), 68, 30);
    });
  });
