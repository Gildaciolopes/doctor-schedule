// The 3D picture shared by the hero and the closing section. Loaded on demand: it brings in three.
import * as THREE from "three";

import { CLOSE } from "../content/day";
import { createClinic } from "./clinic";
import { createRibbon } from "./ribbon";
import { clamp, Pop } from "./util";

/** Returns null when WebGL is not available. */
export async function createHeroStage() {
  const canvas = document.createElement("canvas");
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
  } catch {
    return null;
  }
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 0.98;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.autoClear = false;
  renderer.setClearColor(0xffffff, 0);
  const ribbon = createRibbon();
  const clinic = await createClinic(renderer);
  const camera = new THREE.PerspectiveCamera(17, 1, 1, 200);
  // Off the main thread where the browser can, so the page keeps answering.
  await Promise.all([
    renderer.compileAsync(ribbon.scene, ribbon.camera),
    renderer.compileAsync(clinic.scene, camera),
  ]);
  const anchors = [0, 1, 2].map(clinic.anchor);
  const v = new THREE.Vector3();
  const spin = new Pop(0, 7, 0.8);
  const lean = new Pop(0, 5, 1);
  const nod = new Pop(0, 5, 1);
  let W = 1;
  let H = 1;
  let distance = 60;
  const zoom = (pxPerUnit: number) => {
    distance = H / (2 * Math.tan((camera.fov * Math.PI) / 360) * pxPerUnit);
  };

  return {
    canvas,
    spin,
    lean,
    nod,
    /** words: the block of text the model must stay clear of. */
    size(words: HTMLElement, closing: boolean, quality: number) {
      W = canvas.clientWidth;
      H = canvas.clientHeight;
      if (!W || !H) return;
      const narrow = W <= 820;
      const a = W / H;
      const low = words.offsetTop + words.offsetHeight;
      renderer.setPixelRatio(
        Math.min(
          devicePixelRatio || 1,
          2,
          Math.sqrt((3.2e6 * quality) / (W * H)),
        ),
      );
      renderer.setSize(W, H, false);
      camera.aspect = a;
      ribbon.size(a, narrow);
      if (closing) {
        const free = H - low;
        zoom(
          Math.min((W * (narrow ? 1.02 : 0.8)) / 16.6, (free * 1.06) / 11.2),
        );
        camera.setViewOffset(
          W,
          H,
          0,
          H / 2 - (low + free * 0.5 + (narrow ? 0 : 6)),
          W,
          H,
        );
        ribbon.sweep(0, [
          [-a - 0.5, -0.05],
          [-a * 0.45, -0.62],
          [a * 0.35, -0.3],
          [a + 0.5, -0.75],
        ]);
        ribbon.sweep(1, [
          [-a - 0.5, -0.75],
          [-a * 0.2, -0.35],
          [a * 0.5, -0.7],
          [a + 0.5, 0],
        ]);
      } else {
        // Right of the words on desktop, under them on phones.
        const cx = narrow ? W / 2 : W * 0.71;
        const cy = narrow ? (low + H - 118) / 2 + 16 : H * 0.475;
        zoom(
          Math.min(
            (W * (narrow ? 0.99 : 0.545)) / 16.6,
            (narrow ? H - 150 - low : H * 0.7) / 11.2,
          ),
        );
        camera.setViewOffset(W, H, W / 2 - cx, H / 2 - cy, W, H);
      }
    },
    render(
      minute: number,
      dt: number,
      time: number,
      calm: boolean,
      closing: boolean,
    ) {
      clinic.set(minute, dt, calm, closing ? 1 : 0);
      ribbon.set(closing ? CLOSE : minute, calm ? 4 : time);
      const yaw = 0.56 + (calm ? 0 : spin.step(dt) + lean.step(dt));
      const pitch = 0.62 + (calm ? 0 : nod.step(dt));
      const flat = Math.cos(pitch) * distance;
      camera.position.set(
        Math.sin(yaw) * flat,
        Math.sin(pitch) * distance,
        Math.cos(yaw) * flat + 0.6,
      );
      camera.lookAt(0, 0, 0.6);
      camera.updateMatrixWorld();
      renderer.clear();
      renderer.render(ribbon.scene, ribbon.camera);
      renderer.clearDepth();
      renderer.render(clinic.scene, camera);
    },
    /** Puts the label of each room over its wall. */
    label(tag: HTMLElement, i: number, time: number, calm: boolean) {
      const w = tag.offsetWidth;
      v.copy(anchors[i]).project(camera);
      const x = clamp((v.x * 0.5 + 0.5) * W - w / 2, 4, W - w - 4);
      const y = (-v.y * 0.5 + 0.5) * H - tag.offsetHeight - 6;
      tag.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
      tag.style.opacity = String(calm ? 1 : clamp((time - 1.1 - i * 0.12) * 4));
    },
    dispose() {
      ribbon.dispose();
      clinic.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
export type HeroStage = NonNullable<
  Awaited<ReturnType<typeof createHeroStage>>
>;
