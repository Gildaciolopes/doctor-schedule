// The clinic in miniature. Where each person stands is a pure function of the hour, so the day runs both ways.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

import { type Visit, VISITS } from "../content/day";
import {
  blades,
  cypress,
  grass,
  oak,
  planks,
  screen,
  shrub,
  tiles,
} from "./props";
import { clamp, createBreath, mix, Pop, smooth } from "./util";

const ROOMS = [-4, 0, 4],
  DOOR = -1.15;
type Triple = [number, number, number];
type Spot = [x: number, z: number];
const SEATS: Triple[] = [
  [0.2, 1.45, 0],
  [1.15, 1.45, 0],
  [2.1, 1.45, 0],
  [0.2, 3.2, Math.PI],
  [1.15, 3.2, Math.PI],
  [2.1, 3.2, Math.PI],
];
const mats = new Map<string, THREE.MeshStandardMaterial>();
const mat = (color: string, roughness = 0.72) => {
  const key = color + roughness;
  if (!mats.has(key))
    mats.set(key, new THREE.MeshStandardMaterial({ color, roughness }));
  return mats.get(key)!;
};
const mesh = (
  g: THREE.BufferGeometry,
  m: THREE.Material,
  x = 0,
  y = 0,
  z = 0,
) => {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true;
  return o;
};
const box = (
  w: number,
  h: number,
  d: number,
  color: string | THREE.Material,
  x: number,
  y: number,
  z: number,
  r = 0.05,
) =>
  mesh(
    new RoundedBoxGeometry(
      w,
      h,
      d,
      2,
      Math.min(r, w / 2.01, h / 2.01, d / 2.01),
    ),
    typeof color === "string" ? mat(color) : color,
    x,
    y + h / 2,
    z,
  );
const cyl = (
  r1: number,
  r2: number,
  h: number,
  color: string,
  x: number,
  y: number,
  z: number,
) =>
  mesh(new THREE.CylinderGeometry(r1, r2, h, 28), mat(color), x, y + h / 2, z);
const ball = (r: number, color: string, x: number, y: number, z: number) =>
  mesh(new THREE.SphereGeometry(r, 28, 20), mat(color), x, y, z);

const BODY = new THREE.LatheGeometry(
  [
    [0, 0],
    [0.19, 0],
    [0.225, 0.03],
    [0.23, 0.1],
    [0.205, 0.32],
    [0.15, 0.5],
    [0.1, 0.58],
    [0, 0.61],
  ].map(([x, y]) => new THREE.Vector2(x, y)),
  32,
);
const HEAD = new THREE.SphereGeometry(0.165, 32, 24),
  HAIR = new THREE.SphereGeometry(
    0.178,
    32,
    16,
    0,
    Math.PI * 2,
    0,
    Math.PI * 0.52,
  ),
  BUN = new THREE.SphereGeometry(0.075, 20, 14);
const SKINS = ["#f1c7a5", "#c98d63", "#8a5a3c", "#e6b48d", "#a8714a"],
  HAIRS = ["#2b211d", "#5a3a25", "#1c1a1f", "#a8683a", "#d9d5d0"];
const CLOTHES = [
  "#ff7a5c",
  "#0b68f7",
  "#ffbf4d",
  "#2fa98c",
  "#f2a3b5",
  "#16335f",
  "#8fbaf5",
  "#e2553d",
];
function person(i: number, coat?: string) {
  const g = new THREE.Group(),
    skin = SKINS[(i * 3 + 1) % 5],
    hair = mat(HAIRS[(i * 2 + 1) % 5], 0.6);
  g.add(mesh(BODY, mat(coat || CLOTHES[i % CLOTHES.length], 0.55)));
  g.add(mesh(HEAD, mat(skin, 0.6), 0, 0.73, 0));
  const cap = mesh(HAIR, hair, 0, 0.745, -0.012);
  cap.rotation.x = -0.42;
  g.add(cap);
  if (i % 3 === 0) g.add(mesh(BUN, hair, 0, 0.86, -0.13));
  return g;
}

/** A person in a white coat with a colored collar. */
export function doctor(i: number, accent: string) {
  const d = person(i, "#ffffff"),
    scarf = mesh(
      new THREE.TorusGeometry(0.125, 0.03, 12, 32),
      mat(accent),
      0,
      0.545,
      0,
    );
  scarf.rotation.x = Math.PI / 2;
  d.add(scarf);
  return d;
}

/** Merges the meshes of a group by material. Same picture, a fraction of the draw calls. */
function bake(group: THREE.Object3D) {
  group.updateMatrixWorld(true);
  const inv = group.matrixWorld.clone().invert(),
    sets = new Map<string, { o: THREE.Mesh; list: THREE.BufferGeometry[] }>(),
    gone: THREE.Object3D[] = [];
  const walk = (o: THREE.Object3D) => {
    if (o.userData.crown) return;
    if (o instanceof THREE.Mesh) {
      const g0 = o.geometry,
        key = [
          o.material.uuid,
          o.castShadow,
          o.receiveShadow,
          Object.keys(g0.attributes).sort(),
        ].join(),
        g = g0.index ? g0.toNonIndexed() : g0.clone();
      g.applyMatrix4(inv.clone().multiply(o.matrixWorld));
      g.morphAttributes = {};
      if (!sets.has(key)) sets.set(key, { o, list: [] });
      sets.get(key)!.list.push(g);
      gone.push(o);
    }
    o.children.forEach(walk);
  };
  group.children.forEach(walk);
  gone.forEach((o) => o.removeFromParent());
  for (const { o, list } of sets.values()) {
    const m = new THREE.Mesh(mergeGeometries(list), o.material);
    m.castShadow = o.castShadow;
    m.receiveShadow = o.receiveShadow;
    group.add(m);
  }
}

/** Keyframes of one visit: [minute, x, z]. Walks get their time split by distance. */
function route(v: Visit) {
  const keys: Triple[] = [],
    [sx, sz] = SEATS[v.seat],
    rx = ROOMS[v.room],
    side = v.room === 0 ? -1.35 : 3.3;
  const walk = (from: number, to: number, pts: Spot[]) => {
    const d = pts.map((p, i) =>
        i ? Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0,
      ),
      all = d.reduce((a, b) => a + b);
    let run = 0;
    pts.forEach((p, i) =>
      keys.push([mix(from, to, (run += d[i]) / all), ...p]),
    );
  };
  const street: Spot = [-1.35, 6.5],
    door: Spot = [-1.35, 3.6],
    desk: Spot = [-3.4, 2.55],
    aisle: Spot = [side, 2.32],
    chair: Spot = [rx + 0.75, -1.55],
    sill: Spot = [rx + DOOR, -0.4];
  walk(v.at - 62, v.at - 48, [street, door, desk]);
  walk(v.at - 42, v.at - 32, [desk, [-1.35, 2.32], [sx, 2.32], [sx, sz]]);
  walk(v.at - 13, v.at, [
    [sx, sz],
    [sx, 2.32],
    aisle,
    [side, 0.25],
    [rx + DOOR, 0.25],
    sill,
    [rx + DOOR, -1.1],
    chair,
  ]);
  walk(v.end, v.end + 12, [
    chair,
    [rx + DOOR, -1.1],
    sill,
    [rx + DOOR, 0.25],
    [-1.9, 0.25],
    [-1.9, 2.55],
    desk,
  ]);
  walk(v.end + 16, v.end + 27, [desk, door, street]);
  return keys;
}

/** star: name of the only visitor who walks. Everyone else sits or stands still, out of the way. */
export async function createClinic(
  renderer: THREE.WebGLRenderer,
  { star }: { star?: string } = {},
) {
  const breathe = createBreath();
  const scene = new THREE.Scene(),
    root = new THREE.Group();
  scene.add(root);
  await breathe();
  const env = new THREE.Scene();
  env.add(
    new THREE.Mesh(
      new THREE.SphereGeometry(10, 24, 12),
      new THREE.MeshBasicMaterial({ color: "#dbe7ff", side: THREE.BackSide }),
    ),
  );
  const soft = new THREE.Mesh(
    new THREE.PlaneGeometry(9, 5),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(5, 5, 5),
      side: THREE.DoubleSide,
    }),
  );
  soft.position.set(-3, 8, 3);
  soft.lookAt(0, 0, 0);
  env.add(soft);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(env, 0.03).texture;
  pm.dispose();
  scene.environmentIntensity = 0.62;

  const pops: { g: THREE.Group; delay: number; s: Pop }[] = [],
    pop = (delay: number, ...o: THREE.Object3D[]) => {
      const g = new THREE.Group();
      g.add(...o);
      root.add(g);
      pops.push({ g, delay, s: new Pop(0, 11, 0.58) });
      return g;
    };
  await breathe();
  // ground
  const plate = new THREE.Group();
  root.add(plate);
  const flat = (
    w: number,
    d: number,
    map: THREE.Texture,
    x: number,
    y: number,
    z: number,
    color = "#ffffff",
  ) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, d),
      new THREE.MeshStandardMaterial({ map, color, roughness: 0.6 }),
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y, z);
    m.receiveShadow = true;
    return m;
  };
  const glass = new THREE.MeshStandardMaterial({
    color: "#cfe6ff",
    roughness: 0.05,
    transparent: true,
    opacity: 0.3,
    depthWrite: false,
    envMapIntensity: 1.6,
  });
  const pane = (
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
  ) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), glass);
    m.position.set(x, y + h / 2, z);
    return m;
  };
  const WHITE = "#ffffff",
    FRAME = "#24447a",
    H = 1.45;
  plate.add(
    box(13.4, 0.36, 11.2, WHITE, 0, -0.64, 1.1, 0.17),
    box(13.16, 0.2, 10.96, "#9a7a5c", 0, -0.36, 1.1, 0.09),
    box(13.2, 0.1, 11, "#93cf7c", 0, -0.2, 1.1, 0.045),
    box(12.3, 0.13, 8.4, "#f4f6fa", 0, -0.135, 0, 0.03),
  );
  plate.add(flat(12.06, 4.4, planks(), 0, 0.002, 1.84));
  const onPath = (x: number, z: number) => Math.abs(x + 1.35) < 0.86 && z < 6.7;
  const lawn = grass(-6.5, 6.5, 4.28, 6.52, 2600, onPath);
  lawn.position.y = -0.1;
  plate.add(lawn);
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 2; c++)
      plate.add(
        box(
          0.72,
          0.06,
          0.52,
          (r + c) % 2 ? "#eef1f6" : "#e2e7ef",
          -1.72 + c * 0.76,
          -0.125,
          4.55 + r * 0.57,
          0.025,
        ),
      );
  plate.add(box(1.3, 0.03, 0.55, "#0b68f7", -1.35, 0, 3.55, 0.012));
  await breathe();
  // walls. The openings are real, so the morning sun falls through them onto the floor.
  const wall: THREE.Object3D[] = [];
  const windowX = (x: number) =>
    wall.push(
      pane(1.1, 0.66, 0.03, x, 0.56, -4.08),
      box(1.2, 0.05, 0.2, FRAME, x, 0.53, -4.06, 0.015),
      box(1.2, 0.05, 0.16, FRAME, x, 1.2, -4.08, 0.015),
      box(0.05, 0.7, 0.16, FRAME, x - 0.575, 0.54, -4.08, 0.015),
      box(0.05, 0.7, 0.16, FRAME, x + 0.575, 0.54, -4.08, 0.015),
      box(0.035, 0.66, 0.08, FRAME, x, 0.56, -4.08, 0.01),
    );
  wall.push(
    box(12.2, 0.55, 0.14, WHITE, 0, 0, -4.08, 0.02),
    box(12.2, 0.24, 0.14, WHITE, 0, H - 0.24, -4.08, 0.03),
  );
  [
    [-6.1, -5.85],
    [-4.65, -1.85],
    [-0.65, 2.15],
    [3.35, 6.1],
  ].forEach(([a, b]) =>
    wall.push(box(b - a, 0.74, 0.139, WHITE, (a + b) / 2, 0.51, -4.08, 0.005)),
  );
  ROOMS.forEach((x) => windowX(x - 1.25));
  wall.push(
    box(0.14, 0.45, 8.3, WHITE, -6.03, 0, 0, 0.02),
    box(0.14, 0.2, 8.3, WHITE, -6.03, H - 0.2, 0, 0.03),
  );
  [
    [-4.15, -3.1],
    [-1.5, 0.75],
    [2.05, 2.35],
    [3.65, 4.15],
  ].forEach(([a, b]) =>
    wall.push(box(0.139, 0.84, b - a, WHITE, -6.03, 0.43, (a + b) / 2, 0.005)),
  );
  [
    [-2.3, 1.6],
    [1.4, 1.3],
    [3, 1.3],
  ].forEach(([z, w]) =>
    wall.push(
      pane(0.03, 0.8, w, -6.03, 0.45, z),
      box(0.2, 0.05, w + 0.08, FRAME, -6.01, 0.43, z, 0.015),
      box(0.16, 0.05, w + 0.08, FRAME, -6.03, 1.24, z, 0.015),
      box(0.16, 0.8, 0.05, FRAME, -6.03, 0.45, z - w / 2, 0.015),
      box(0.16, 0.8, 0.05, FRAME, -6.03, 0.45, z + w / 2, 0.015),
      box(0.08, 0.8, 0.035, FRAME, -6.03, 0.45, z, 0.01),
    ),
  );
  pop(0.1, ...wall);
  pop(
    0.2,
    box(0.14, H, 3.7, WHITE, -2, 0, -2.2),
    box(0.14, H, 3.7, WHITE, 2, 0, -2.2),
  );
  await breathe();
  // low fronts with a glass strip, so the rooms stay open to the eye
  pop(
    0.3,
    box(0.14, 0.42, 3.7, WHITE, 6.03, 0, -2.2),
    pane(0.04, 0.62, 3.6, 6.03, 0.42, -2.2),
    box(0.08, 0.04, 3.7, FRAME, 6.03, 1.04, -2.2, 0.012),
    ...ROOMS.flatMap((x) => [
      box(0.38, 0.42, 0.14, WHITE, x - 1.81, 0, -0.4),
      box(2.55, 0.42, 0.14, WHITE, x + 0.68, 0, -0.4),
      pane(2.5, 0.55, 0.03, x + 0.68, 0.42, -0.4),
      box(2.55, 0.04, 0.08, FRAME, x + 0.68, 0.96, -0.4, 0.012),
      box(0.06, 1.3, 0.12, FRAME, x - 1.63, 0, -0.4, 0.015),
      box(0.06, 1.3, 0.12, FRAME, x - 0.62, 0, -0.4, 0.015),
      box(1.07, 0.06, 0.12, FRAME, x - 1.125, 1.27, -0.4, 0.015),
    ]),
  );
  await breathe();
  // street front: glass rail, portal and awning
  const rail = (a: number, b: number) => [
    pane(b - a, 0.62, 0.03, (a + b) / 2, 0.06, 4.08),
    box(b - a, 0.06, 0.1, FRAME, (a + b) / 2, 0, 4.08, 0.015),
    box(b - a, 0.045, 0.08, FRAME, (a + b) / 2, 0.67, 4.08, 0.015),
  ];
  pop(
    0.4,
    ...rail(-6, -2.2),
    ...rail(-0.5, 6),
    box(0.09, 1.62, 0.12, FRAME, -2.15, 0, 4.08, 0.02),
    box(0.09, 1.62, 0.12, FRAME, -0.55, 0, 4.08, 0.02),
  );
  const awning = new THREE.Group();
  for (let n = 0; n < 8; n++)
    awning.add(
      box(
        0.235,
        0.05,
        0.85,
        n % 2 ? WHITE : "#0b68f7",
        -0.82 + n * 0.235,
        0,
        0,
        0.02,
      ),
    );
  awning.position.set(-1.35, 1.62, 4.38);
  awning.rotation.x = 0.26;
  pop(0.7, awning);
  const TINT = ["#c4dbff", "#ffdcc4", "#cdecdf"],
    LINE = ["#a9c8f7", "#f6c5a5", "#aedccb"],
    lamps: THREE.PointLight[] = [],
    view = new THREE.MeshStandardMaterial({
      map: screen(),
      emissive: "#ffffff",
      emissiveMap: screen(),
      emissiveIntensity: 0.35,
      roughness: 0.3,
    });
  const monitor = (x: number, y: number, z: number, r: number) => {
    const g = new THREE.Group(),
      face = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.3), view);
    face.position.set(0, 0.25, 0.021);
    g.add(
      box(0.5, 0.35, 0.035, "#16335f", 0, 0.08, 0, 0.015),
      face,
      box(0.06, 0.1, 0.04, "#c9d3e2", 0, 0, -0.01, 0.01),
      box(0.22, 0.015, 0.14, "#c9d3e2", 0, 0, 0, 0.006),
    );
    g.position.set(x, y, z);
    g.rotation.y = r;
    return g;
  };
  const doctors: THREE.Group[] = [];
  for (const [i, x] of ROOMS.entries()) {
    await breathe();
    plate.add(flat(3.86, 3.6, tiles(TINT[i], LINE[i], 9, 8), x, 0.006, -2.25));
    const accent = ["#0b68f7", "#ff7a5c", "#2fa98c"][i];
    pop(
      0.45 + i * 0.12,
      box(1.5, 0.06, 0.62, "#e3c49c", x + 0.75, 0.52, -2.45, 0.025),
      box(0.42, 0.5, 0.52, WHITE, x + 1.24, 0, -2.45, 0.03),
      box(0.3, 0.025, 0.02, accent, x + 1.24, 0.36, -2.18, 0.008),
      box(0.3, 0.025, 0.02, accent, x + 1.24, 0.2, -2.18, 0.008),
      box(0.06, 0.52, 0.5, WHITE, x + 0.06, 0, -2.45, 0.02),
      monitor(x + 1.12, 0.58, -2.5, Math.PI + 0.35),
      box(0.24, 0.02, 0.3, WHITE, x + 0.4, 0.58, -2.42, 0.006),
    );
    pop(
      0.55 + i * 0.12,
      box(0.66, 0.3, 1.5, "#dfe6f0", x - 1.25, 0.06, -3, 0.05),
      box(0.84, 0.13, 1.8, accent, x - 1.25, 0.36, -3, 0.06),
      box(0.62, 0.11, 0.4, WHITE, x - 1.25, 0.47, -3.62, 0.05),
      box(0.86, 0.035, 0.75, WHITE, x - 1.25, 0.475, -2.5, 0.015),
      box(0.5, 0.12, 0.34, "#dfe6f0", x - 1.25, 0, -1.9, 0.03),
    );
    pop(
      0.6 + i * 0.12,
      box(0.62, 0.62, 0.045, accent, x + 1.3, 0.72, -3.98, 0.02),
      box(0.36, 0.09, 0.05, WHITE, x + 1.3, 0.985, -3.96, 0.02),
      box(0.09, 0.36, 0.05, WHITE, x + 1.3, 0.85, -3.96, 0.02),
      box(0.75, 0.04, 0.2, "#e3c49c", x + 0.3, 0.95, -3.9, 0.012),
      box(0.07, 0.2, 0.12, accent, x + 0.08, 0.99, -3.9, 0.01),
      box(0.06, 0.24, 0.12, "#ffbf4d", x + 0.17, 0.99, -3.9, 0.01),
      box(0.07, 0.18, 0.12, WHITE, x + 0.26, 0.99, -3.9, 0.01),
    );
    const little = blades({ n: 9, len: 0.24, width: 0.06, lean: 0.9 });
    little.position.set(x + 0.5, 1.07, -3.9);
    pop(
      0.75 + i * 0.1,
      cyl(0.06, 0.045, 0.09, WHITE, x + 0.5, 0.99, -3.9),
      little,
    );
    const d = doctor([3, 5, 6][i], accent);
    d.position.set(x + 0.55, 0, -3.15);
    pop(0.8 + i * 0.1, d);
    doctors.push(d);
    const lamp = new THREE.PointLight("#ffd9a0", 0, 4.2, 1.6);
    lamp.position.set(x + 0.4, 1.5, -2.2);
    root.add(lamp);
    lamps.push(lamp);
  }
  await breathe();
  // reception
  const slats = Array.from({ length: 15 }, (_, n) =>
    box(0.1, 0.56, 0.05, "#e3c49c", -5.05 + n * 0.15, 0.03, 2.06, 0.018),
  );
  pop(
    0.5,
    box(2.3, 0.62, 0.58, "#0b68f7", -4, 0, 1.75, 0.04),
    ...slats,
    box(2.44, 0.07, 0.76, WHITE, -4, 0.62, 1.77, 0.03),
    monitor(-4.45, 0.69, 1.68, Math.PI - 0.2),
    cyl(0.07, 0.055, 0.12, "#ffbf4d", -3.25, 0.69, 1.85),
  );
  const clerk = person(4, "#16335f");
  clerk.position.set(-4, 0, 1.05);
  pop(0.9, clerk);
  plate.add(
    box(3.5, 0.02, 2.75, "#ffffff", 1.15, 0, 2.32, 0.009),
    box(3.26, 0.026, 2.5, "#bcd4fb", 1.15, 0, 2.32, 0.012),
  );
  pop(
    0.7,
    cyl(0.34, 0.34, 0.04, "#e3c49c", 3.15, 0.34, 1.75),
    cyl(0.035, 0.035, 0.34, FRAME, 3.15, 0, 1.75),
    cyl(0.2, 0.22, 0.025, FRAME, 3.15, 0, 1.75),
    box(0.2, 0.02, 0.27, "#ff7a5c", 3.1, 0.38, 1.72, 0.006),
  );
  for (const [i, [x, z, r]] of SEATS.entries()) {
    await breathe();
    const c = new THREE.Group(),
      tone = i % 2 ? "#ffbf4d" : "#ff7a5c",
      back = box(0.62, 0.44, 0.1, tone, 0, 0.34, -0.27, 0.048);
    back.rotation.x = -0.12;
    c.add(
      box(0.62, 0.11, 0.56, tone, 0, 0.23, 0, 0.05),
      back,
      ...[
        [-0.24, 0.2],
        [0.24, 0.2],
        [-0.24, -0.2],
        [0.24, -0.2],
      ].map(([a, b]) => cyl(0.022, 0.016, 0.24, "#c79a68", a, 0, b)),
    );
    c.position.set(x, 0, z);
    c.rotation.y = r;
    pop(0.55 + i * 0.06, c);
  }
  const sway: THREE.Object3D[] = [];
  const plant = (
    x: number,
    z: number,
    o: NonNullable<Parameters<typeof blades>[0]> & { pot?: string },
    delay: number,
  ) => {
    const g = new THREE.Group(),
      b = blades(o);
    b.position.y = 0.34;
    g.add(
      cyl(0.22, 0.16, 0.36, o.pot || WHITE, 0, 0, 0),
      cyl(0.19, 0.19, 0.01, "#6b4f3a", 0, 0.355, 0),
      b,
    );
    g.position.set(x, 0, z);
    pop(delay, g);
  };
  await breathe();
  plant(
    5.4,
    3.45,
    { n: 20, len: 1.05, width: 0.2, lean: 0.6, pot: "#ff7a5c" },
    0.8,
  );
  await breathe();
  plant(-5.5, 3.5, { n: 16, len: 1, width: 0.13, lean: 0.35 }, 0.9);
  await breathe();
  plant(5.5, 0.35, { n: 15, len: 0.8, width: 0.17, lean: 0.65 }, 1);
  await breathe();
  plant(
    -5.55,
    0.3,
    { n: 14, len: 0.75, width: 0.16, lean: 0.6, pot: "#ffbf4d" },
    1,
  );
  pop(
    0.85,
    box(0.42, 0.8, 0.4, WHITE, 4.5, 0, 0.08, 0.06),
    box(0.2, 0.14, 0.03, "#c9d3e2", 4.5, 0.5, 0.285, 0.01),
    mesh(
      new THREE.CylinderGeometry(0.15, 0.15, 0.34, 28),
      new THREE.MeshStandardMaterial({
        color: "#7fb9ff",
        roughness: 0.08,
        transparent: true,
        opacity: 0.75,
      }),
      4.5,
      0.97,
      0.08,
    ),
  );
  await breathe();
  // outside
  const put = (
    o: THREE.Object3D,
    x: number,
    z: number,
    k: number,
    delay: number,
    turn = 0,
  ) => {
    o.position.set(x, -0.12, z);
    o.scale.setScalar(k);
    o.rotation.y = turn;
    pop(delay, o);
    if (o.userData.crown) sway.push(o.userData.crown);
  };
  await breathe();
  put(oak(), 5.5, 5.5, 1.05, 1);
  await breathe();
  put(oak({ dark: "#3b8a4e", light: "#c3e07a" }), -5.6, 5.45, 0.92, 1.05, 2);
  await breathe();
  put(cypress(), 4.1, 5.85, 0.72, 1.1);
  await breathe();
  put(cypress(), 3.45, 5.95, 0.56, 1.15);
  await breathe();
  put(shrub(1.6), 1.2, 4.75, 0.85, 1);
  await breathe();
  put(shrub(1.1), 2.9, 4.72, 0.8, 1.05);
  await breathe();
  put(shrub(1.2), -3.1, 4.72, 0.8, 1);
  const flowers = new THREE.Group();
  [
    "#ff7a5c",
    "#ffbf4d",
    "#ffffff",
    "#ff9db0",
    "#ffbf4d",
    "#ff7a5c",
    "#ffffff",
    "#ff9db0",
    "#ff7a5c",
  ].forEach((c, n) => {
    const a = n * 2.4,
      r = 0.09 * Math.sqrt(n) + 0.02,
      x = Math.cos(a) * r * 2.6,
      z = Math.sin(a) * r,
      h = 0.16 + (n % 3) * 0.035;
    flowers.add(
      cyl(0.008, 0.008, h, "#4e9a58", x, 0, z),
      ball(0.045, c, x, h + 0.02, z),
    );
  });
  await breathe();
  put(flowers, -0.1, 4.85, 1.25, 1.2);
  const more = flowers.clone();
  await breathe();
  put(more, -2.6, 5.55, 1.1, 1.25, 1);
  await breathe();
  const bench = new THREE.Group();
  for (let n = 0; n < 3; n++)
    bench.add(
      box(1.3, 0.045, 0.11, "#c79a68", 0, 0.3, -0.13 + n * 0.13, 0.018),
    );
  for (let n = 0; n < 2; n++)
    bench.add(box(1.3, 0.1, 0.04, "#c79a68", 0, 0.42 + n * 0.14, -0.22, 0.018));
  bench.add(
    box(0.05, 0.62, 0.06, FRAME, -0.52, 0, -0.19, 0.015),
    box(0.05, 0.62, 0.06, FRAME, 0.52, 0, -0.19, 0.015),
    box(0.05, 0.3, 0.06, FRAME, -0.52, 0, 0.13, 0.015),
    box(0.05, 0.3, 0.06, FRAME, 0.52, 0, 0.13, 0.015),
  );
  await breathe();
  put(bench, 1.5, 5.6, 1, 1.1, 0.06);
  await breathe();
  const sign = new THREE.Group(),
    blue = mat("#0b68f7", 0.28);
  sign.add(
    box(1.35, 1.35, 0.26, blue, 0, 0.32, 0, 0.13),
    box(0.5, 0.34, 0.14, "#ffffff", 0, 0, 0),
  );
  const P = [
    [-0.64, 0],
    [-0.11, 0],
    [-0.01, 0.32],
    [0.165, -0.32],
    [0.29, 0],
    [0.64, 0],
  ].map(([x, y]) => new THREE.Vector3(x, y + 0.995, 0.13));
  for (let i = 1; i < P.length; i++)
    sign.add(
      (() => {
        const d = P[i].clone().sub(P[i - 1]),
          m = mesh(
            new THREE.CapsuleGeometry(0.045, d.length(), 6, 14),
            mat("#ffffff", 0.35),
          );
        m.position
          .copy(P[i])
          .add(P[i - 1])
          .multiplyScalar(0.5);
        m.quaternion.setFromUnitVectors(
          new THREE.Vector3(0, 1, 0),
          d.normalize(),
        );
        return m;
      })(),
    );
  sign.position.set(-4, -0.12, 5.55);
  sign.rotation.y = 0.42;
  sign.scale.setScalar(0.92);
  pop(1.15, sign);

  await breathe();
  const people = VISITS.map((v, i) => {
    const g = person(v.name === star ? 0 : i);
    g.visible = false;
    g.userData.visitor = v.name;
    root.add(g);
    return { g, keys: route(v), v, yaw: 0, fresh: true };
  }).filter((p) => !star || p.v.name === star);
  if (star)
    root.children
      .filter((o) => o.userData.visitor && o.userData.visitor !== star)
      .forEach((o) => o.removeFromParent());
  if (star) {
    const taken = people[0].v.seat,
      extra = (i: number, x: number, y: number, z: number, r: number) => {
        const g = person(i);
        g.position.set(x, y, z);
        g.rotation.y = r;
        root.add(g);
        bake(g);
      };
    const far = [5, 0].find((s) => s !== taken)!;
    extra(3, SEATS[far][0], 0.3, SEATS[far][1], SEATS[far][2]);
    extra(1, ROOMS[0] + 0.75, 0, -1.55, Math.PI);
    extra(6, ROOMS[2] + 0.75, 0, -1.55, Math.PI);
  }
  const sun = new THREE.DirectionalLight("#fff", 3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 5;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, {
    left: -9,
    right: 9,
    top: 9,
    bottom: -9,
    near: 1,
    far: 40,
  });
  scene.add(sun, sun.target);
  const nightLamps = [
      [-3.6, 1.9, 2.3],
      [1.4, 1.9, 2.2],
    ].map(([x, y, z]) => {
      const l = new THREE.PointLight("#ffcf94", 0, 7, 1.5);
      l.position.set(x, y, z);
      root.add(l);
      return l;
    }),
    moon = new THREE.Color("#8fa8ff");
  const sky = new THREE.HemisphereLight("#eef4ff", "#ffe9d6", 0.9);
  scene.add(sky);
  const SUN = (
    [
      [480, "#ffdcb0", 2.7],
      [640, "#fff6e8", 3],
      [900, "#fff3df", 3],
      [1020, "#ffd3a3", 2.7],
      [1110, "#ffb183", 1.7],
    ] as [number, string, number][]
  ).map(([t, c, k]): [number, THREE.Color, number] => [
    t,
    new THREE.Color(c),
    k,
  ]);

  for (const group of [
    plate,
    ...pops.map((p) => p.g).filter((g) => !doctors.some((d) => d.parent === g)),
    ...doctors,
    ...people.map((p) => p.g),
  ]) {
    await breathe();
    bake(group);
  }
  let born = 0;
  return {
    scene,
    root,
    dispose() {
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.geometry.dispose();
          for (const m of [o.material].flat() as THREE.MeshStandardMaterial[]) {
            m.map?.dispose();
            m.emissiveMap?.dispose();
            m.dispose();
          }
        }
      });
      scene.environment?.dispose();
      mats.clear();
    },
    ready() {
      born = 9;
      pops.forEach((p) => {
        p.s.v = p.s.t = 1;
      });
    },
    seat: (name: string) => SEATS[VISITS.find((v) => v.name === name)!.seat],
    where: (name: string, out: THREE.Vector3) =>
      out.copy(people.find((p) => p.v.name === name)!.g.position),
    anchor: (i: number) => new THREE.Vector3(ROOMS[i] + 0.2, H + 0.1, -4),
    /** t: minute of the day. dt: seconds since the last frame, for the entrance and the turning. still: everything in place at once. */
    set(t: number, dt: number, still: boolean, night = 0) {
      born += dt;
      for (const p of pops) {
        p.s.t = still || born > p.delay ? 1 : 0;
        if (still) p.s.v = 1;
        const k = Math.max(0.0001, p.s.step(dt));
        p.g.scale.set(mix(0.85, 1, clamp(k)), k, mix(0.85, 1, clamp(k)));
        p.g.visible = k > 0.01;
      }
      const k = clamp((t - 480) / 630),
        a = mix(-1.05, 1.05, k);
      sun.position.set(Math.sin(a) * 13, 5.5 + Math.cos(a) * 8, 8.5);
      let i = 0;
      while (i < SUN.length - 2 && t > SUN[i + 1][0]) i++;
      const q = clamp((t - SUN[i][0]) / (SUN[i + 1][0] - SUN[i][0]));
      sun.color.lerpColors(SUN[i][1], SUN[i + 1][1], q);
      sun.intensity = mix(SUN[i][2], SUN[i + 1][2], q);
      if (!still)
        sway.forEach((c, n) => {
          c.rotation.z = Math.sin(born * 0.9 + n * 1.7) * 0.014;
          c.rotation.x = Math.cos(born * 0.7 + n) * 0.01;
        });
      const dusk = smooth((t - 900) / 190),
        busy = [0, 0, 0];
      for (const p of people) {
        const K = p.keys,
          on = t > K[0][0] && t < K[K.length - 1][0];
        p.g.visible = on && (still || born > 1.2);
        if (!on) {
          p.fresh = true;
          continue;
        }
        let n = 1;
        while (t > K[n][0]) n++;
        const A = K[n - 1],
          B = K[n],
          f = (t - A[0]) / (B[0] - A[0] || 1),
          x = mix(A[1], B[1], f),
          z = mix(A[2], B[2], f),
          d = Math.hypot(B[1] - A[1], B[2] - A[2]);
        const edge = Math.min(
          smooth((t - K[0][0]) / 1.5),
          smooth((K[K.length - 1][0] - t) / 1.5),
        );
        const sitting = t >= p.v.at - 32 && t <= p.v.at - 13,
          inside = t >= p.v.at && t <= p.v.end;
        const yaw =
          d > 0.01
            ? Math.atan2(B[1] - A[1], B[2] - A[2])
            : sitting
              ? SEATS[p.v.seat][2]
              : Math.PI;
        const turn = Math.atan2(Math.sin(yaw - p.yaw), Math.cos(yaw - p.yaw));
        p.yaw += p.fresh || still ? turn : turn * Math.min(1, dt * 12);
        p.fresh = false;
        const hop = d > 0.01 ? Math.abs(Math.sin(f * d * 4.4)) * 0.09 : 0,
          seat = sitting
            ? 0.3 *
              Math.min(1, (t - p.v.at + 32) / 1.2, (p.v.at - 13 - t) / 1.2)
            : 0;
        p.g.position.set(x, hop + seat - (z > 4.15 ? 0.1 : 0), z);
        p.g.rotation.set(0, p.yaw, hop ? Math.sin(f * d * 4.4) * 0.05 : 0);
        p.g.scale.setScalar(Math.max(0.001, edge));
        if (inside) busy[p.v.room] = 1;
      }
      doctors.forEach((d, n) => {
        d.rotation.y = mix(-0.5, 0.15, busy[n]);
        d.position.y =
          busy[n] && !still ? Math.abs(Math.sin(born * 2.6 + n)) * 0.025 : 0;
      });
      lamps.forEach((l, n) => {
        const to =
          (busy[n] ? 5 : 0.6) * (1 - dusk) * 0.45 + dusk * (busy[n] ? 15 : 9);
        l.intensity = still ? to : mix(l.intensity, to, Math.min(1, dt * 5));
      });
      sky.intensity = mix(mix(0.95, 0.7, dusk), 0.34, night);
      scene.environmentIntensity = mix(0.62, 0.2, night);
      if (night) {
        sun.color.lerp(moon, night);
        sun.intensity = mix(sun.intensity, 0.75, night);
      }
      nightLamps.forEach((l) => (l.intensity = night * 17));
      if (night)
        lamps.forEach((l) => (l.intensity = mix(l.intensity, 13, night)));
    },
  };
}
