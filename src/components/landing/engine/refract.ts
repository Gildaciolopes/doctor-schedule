import { bend, OPTICS } from "./liquid";
import { rem } from "./util";

const NS = "http://www.w3.org/2000/svg";
let host: SVGSVGElement | null = null;
let count = 0;

type UAData = { brands: { brand: string }[] };
/** Only Chromium applies these SVG filters reliably, and to backdrops. Others get plain translucent glass. */
export const canRefract = () =>
  !!(
    navigator as Navigator & { userAgentData?: UAData }
  ).userAgentData?.brands.some((b) => b.brand === "Chromium");

/**
 * content: folds icons and labels inwards at the rim.
 * backdrop: pushes what is behind them outwards.
 * spread: splits colours along the rim. Goes over the two above.
 * pane: fold and spread in one, for whatever the page has behind an element.
 */
type Kind = "content" | "backdrop" | "spread" | "pane";

/** A small spectrum: position along the split, then how much red, green and blue it carries. Columns add up to 1. */
const SPECTRUM = [
  [1, 0.28, 0, 0],
  [0.75, 0.27, 0.02, 0],
  [0.5, 0.22, 0.11, 0],
  [0.25, 0.15, 0.2, 0.02],
  [0, 0.06, 0.34, 0.06],
  [-0.25, 0.02, 0.2, 0.15],
  [-0.5, 0, 0.11, 0.22],
  [-0.75, 0, 0.02, 0.27],
  [-1, 0, 0, 0.28],
];

/** Panes are large and get filtered again on every frame that something moves over or behind them. */
const COARSE = [
  [1, 0.7, 0.1, 0],
  [0, 0.3, 0.8, 0.3],
  [-1, 0, 0.1, 0.7],
];
const bandsOf = (kind: Kind) => (kind === "pane" ? COARSE : SPECTRUM);

const PANE_REACH = OPTICS.content.shift + OPTICS.spread;

const maps = new Map<string, string>();

/** The backdrop is pushed outwards, except in the last few points, where it folds back and closes the dark band. */
function backdropShift(depth: number) {
  const { rim, shift, edge, fold } = OPTICS.backdrop;
  const inwards = fold * bend(1 - depth / edge);
  return (inwards + shift * bend(1 - (depth + inwards) / rim)) / fold;
}

const SIDES = [-1, 1];
type Layer = "content" | "backdrop" | "along" | "pane";

/** Displacement map for a capsule or rounded rectangle: red and green hold the shift, as a fraction of the maximum. */
function drawMap(
  w: number,
  h: number,
  r: number,
  height: number,
  layer: Layer,
  detail: number,
  band = 0,
) {
  const key = [
    w,
    h,
    Math.round(r),
    Math.round(height),
    layer,
    detail,
    band,
  ].join();
  const known = maps.get(key);
  if (known) return known;
  const c = document.createElement("canvas");
  c.width = Math.round(w * detail);
  c.height = Math.round(h * detail);
  const ctx = c.getContext("2d")!;
  const img = ctx.createImageData(c.width, c.height);
  const { data } = img;
  // No shift, which is what most of the map holds.
  new Uint32Array(data.buffer).fill(0xff808080);
  const a = w / 2;
  const b = h / 2;
  const along = layer === "along";
  const rim =
    height * (layer === "backdrop" ? OPTICS.backdrop.rim : OPTICS.content.rim);
  const right = c.width - 1;
  const bottom = c.height - 1;
  const put = (i: number, j: number, dx: number, dy: number) => {
    const at = (j * c.width + i) * 4;
    data[at] = 127.5 + dx * 127.5;
    data[at + 1] = 127.5 + dy * 127.5;
  };
  // The shape is symmetric, so one corner is worked out and mirrored into the other three. Moving glass asks for new
  // maps in the middle of an animation, so this also stops at the rim and avoids Math.hypot, which is slow.
  for (let j = 0; j <= bottom >> 1; j++) {
    const y = b - (j + 0.5) / detail;
    const qy = y - b + r;
    const my = Math.max(qy, 0);
    const ey = y / (b * b);
    for (let i = 0; i <= right >> 1; i++) {
      const x = a - (i + 0.5) / detail;
      const qx = x - a + r;
      const mx = Math.max(qx, 0);
      const l = Math.sqrt(mx * mx + my * my);
      const depth = r - l - Math.min(Math.max(qx, qy), 0);
      const k = 1 - Math.max(depth, 0) / rim;
      if (k <= 0) break; // further in there is nothing to bend
      // The direction is halfway between the capsule's normal and an ellipse's, which rounds off straight edges.
      const ex = x / (a * a);
      const e = Math.sqrt(ex * ex + ey * ey) || 1;
      let nx = (l > 0 ? mx / l : qx > qy ? 1 : 0) + ex / e;
      let ny = (l > 0 ? my / l : qx > qy ? 0 : 1) + ey / e;
      const n = Math.sqrt(nx * nx + ny * ny) || 1;
      nx /= n;
      ny /= n;
      // inwards: along the normal. sideways: along its mirror, (x, y) to (y, x).
      let inwards = 0;
      let sideways = 0;
      if (along) sideways = k;
      else if (layer === "pane") {
        // Fold and one colour's drift baked together: one pass per colour instead of two stages.
        inwards = (bend(k) * OPTICS.content.shift) / PANE_REACH;
        sideways = (band * k * OPTICS.spread) / PANE_REACH;
      } else
        inwards =
          layer === "backdrop"
            ? backdropShift(depth / height)
            : bend(1 - depth / rim);
      for (const sx of SIDES) {
        for (const sy of SIDES) {
          put(
            sx < 0 ? i : right - i,
            sy < 0 ? j : bottom - j,
            sy * ny * sideways - sx * nx * inwards,
            sx * nx * sideways - sy * ny * inwards,
          );
        }
      }
    }
  }
  ctx.putImageData(img, 0, 0);
  const url = c.toDataURL();
  if (maps.size > 160) maps.clear();
  maps.set(key, url);
  return url;
}

const shift = (map: string, from: string, to: string) =>
  `<feDisplacementMap in="${from}" in2="${map}" xChannelSelector="R" yChannelSelector="G" result="${to}"/>`;

function chain(kind: Kind) {
  const image = (name: string) =>
    `<feImage x="0" y="0" preserveAspectRatio="none" result="${name}"/>`;
  const pane = kind === "pane";
  const across = kind === "content" || kind === "backdrop";
  const split = !across;
  let out = "";
  if (across) out += image("across");
  if (pane) COARSE.forEach((_, i) => (out += image(`pane${i}`)));
  else if (split) out += image("along");
  out += '<feGaussianBlur in="SourceGraphic" result="soft"/>';
  if (across) out += shift("across", "soft", "bent");
  if (split) {
    bandsOf(kind).forEach(([, r, g, b], i) => {
      out += shift(pane ? `pane${i}` : "along", "soft", `d${i}`);
      out += `<feColorMatrix in="d${i}" values="${r} 0 0 0 0 0 ${g} 0 0 0 0 0 ${b} 0 0 0 0 0 1 0" result="c${i}"/>`;
      if (i)
        out += `<feComposite in="${i === 1 ? "c0" : "sum"}" in2="c${i}" operator="arithmetic" k2="1" k3="1" result="sum"/>`;
    });
  }
  return out;
}

/** Bends light through an element the way iOS 26 does. Sizes are in points. */
export function refract(
  el: HTMLElement,
  kind: Kind,
  { blur = 0 }: { blur?: number } = {},
) {
  const id = `glass-${++count}`;
  const property = kind === "pane" ? "backdropFilter" : "filter";
  const small = kind !== "pane";
  let filter: SVGFilterElement | null = null;
  let size = { w: 0, h: 0 };
  let reach = 0;
  let split = 0;
  let applied = "";

  function create() {
    if (!host) {
      host = document.createElementNS(NS, "svg");
      host.setAttribute("width", "0");
      host.setAttribute("height", "0");
      host.setAttribute("aria-hidden", "true");
      host.style.position = "absolute";
      document.body.appendChild(host);
    }
    filter = document.createElementNS(NS, "filter");
    filter.id = id;
    filter.setAttribute("color-interpolation-filters", "sRGB");
    filter.setAttribute("filterUnits", "userSpaceOnUse");
    filter.innerHTML = chain(kind);
    host.appendChild(filter);
    el.style[property] =
      kind === "pane" ? `url(#${id}) saturate(1.3)` : `url(#${id})`;
  }

  function build(w: number, h: number) {
    if (!filter) create();
    const scale = rem() / 16;
    const radius = Math.min(
      parseFloat(getComputedStyle(el).borderRadius) || 0,
      h / 2,
      w / 2,
    );
    // Large panes keep the rim of a bar instead of growing one in proportion.
    const height = small ? h : Math.min(h, 70 * scale);
    reach =
      height *
      (kind === "backdrop"
        ? OPTICS.backdrop.fold
        : kind === "pane"
          ? PANE_REACH
          : OPTICS.content.shift) *
      2;
    split = height * OPTICS.spread * 2;
    // Moving glass changes size on every frame. Rounding lets it reuse maps, which stretch fine over a few px.
    const mw = Math.round(w / 12) * 12 || w;
    const mh = Math.round(h / 4) * 4 || h;
    // The corners and the rim are rounded with it, or every single px of height would ask for a map of its own.
    const fit = mh / h;
    const detail = small ? 1.5 : 1;
    const map = (name: string) =>
      name.startsWith("pane")
        ? drawMap(
            mw,
            mh,
            radius * fit,
            height * fit,
            "pane",
            detail,
            COARSE[+name.slice(4)][0],
          )
        : drawMap(
            mw,
            mh,
            radius * fit,
            height * fit,
            name === "along"
              ? "along"
              : kind === "backdrop"
                ? "backdrop"
                : "content",
            detail,
          );
    for (const image of filter!.querySelectorAll("feImage")) {
      image.setAttribute("href", map(image.getAttribute("result")!));
      image.setAttribute("width", String(w));
      image.setAttribute("height", String(h));
    }
    const room = small ? Math.ceil(h * 0.3) : 0;
    const area = {
      x: -room,
      y: -room,
      width: w + room * 2,
      height: h + room * 2,
    };
    for (const [k, v] of Object.entries(area))
      filter!.setAttribute(k, String(v));
    filter!
      .querySelector("feGaussianBlur")!
      .setAttribute("stdDeviation", String(blur * scale));
  }

  return {
    /** Call when the size or the strength (0 to 1) changes. */
    update(strength = 1) {
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      if (!canRefract() || !w || !h) return;
      if (!filter || w !== size.w || h !== size.h) {
        size = { w, h };
        build(w, h);
      }
      const next = `${reach} ${split} ${strength.toFixed(3)}`;
      if (next === applied) return;
      applied = next;
      filter!.querySelectorAll("feDisplacementMap").forEach((d) => {
        const along = d.getAttribute("in2") === "along";
        const band = along
          ? SPECTRUM[+d.getAttribute("result")!.slice(1)][0]
          : 1;
        d.setAttribute(
          "scale",
          String((along ? split * band : reach) * strength),
        );
      });
    },
    remove() {
      filter?.remove();
      filter = null;
      size = { w: 0, h: 0 };
      applied = "";
      el.style[property] = "";
    },
  };
}
