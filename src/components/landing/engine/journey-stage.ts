// The camera that follows one patient through the miniature. Loaded on demand: it brings in three.
import * as THREE from "three";

import { PATIENT, STEPS } from "../content/journey";
import { createClinic } from "./clinic";
import { mix } from "./util";

export async function createJourneyStage() {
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
  renderer.toneMappingExposure = 0.96;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.setClearColor(0x071a38, 0);
  const clinic = await createClinic(renderer, { star: PATIENT });
  clinic.ready();
  const camera = new THREE.PerspectiveCamera(24, 1, 0.5, 120);
  await renderer.compileAsync(clinic.scene, camera);
  const target = new THREE.Vector3();
  const she = new THREE.Vector3();
  const seat = clinic.seat(PATIENT);
  const cams = STEPS.map(({ cam }) =>
    cam.seat
      ? {
          ...cam,
          at: [seat[0] - 0.2, 0.45, seat[1] + (seat[1] > 2.3 ? -0.3 : 0.2)],
        }
      : cam,
  );
  let narrow = false;
  let wide = 1;

  return {
    canvas,
    size(quality: number) {
      const W = canvas.clientWidth;
      const H = canvas.clientHeight;
      if (!W || !H) return;
      narrow = W <= 820;
      wide = narrow
        ? Math.max(1, (0.73 * H) / W) * 1.35
        : Math.max(1, (1.5 * H) / W);
      renderer.setPixelRatio(
        Math.min(
          devicePixelRatio || 1,
          2,
          Math.sqrt((3e6 * quality) / (W * H)),
        ),
      );
      renderer.setSize(W, H, false);
      camera.aspect = W / H;
      camera.setViewOffset(
        W,
        H,
        narrow ? 0 : -W * 0.17,
        narrow ? H * 0.2 : 0,
        W,
        H,
      );
    },
    /** From step a to the next, k of the way, at a minute of the day. */
    render(a: number, k: number, minute: number, dt: number) {
      const A = cams[a];
      const B = cams[a + 1];
      const arc = Math.sin(Math.PI * k);
      clinic.set(minute, dt, false);
      clinic.where(PATIENT, she);
      target.set(
        mix(A.at[0], B.at[0], k),
        mix(A.at[1], B.at[1], k),
        mix(A.at[2], B.at[2], k),
      );
      if (narrow) target.z += mix(A.tall ?? 0, B.tall ?? 0, k);
      // While she walks, the camera leans towards her.
      target.x = mix(target.x, she.x, arc * 0.55);
      target.z = mix(target.z, she.z, arc * 0.55);
      const h = (mix(A.h, B.h, k) + arc * 0.9) * wide;
      const yaw = mix(A.yaw, B.yaw, k);
      const pitch = mix(A.pitch, B.pitch, k);
      const d = h / (2 * Math.tan((camera.fov * Math.PI) / 360));
      camera.position.set(
        target.x + Math.sin(yaw) * Math.cos(pitch) * d,
        target.y + Math.sin(pitch) * d,
        target.z + Math.cos(yaw) * Math.cos(pitch) * d,
      );
      camera.lookAt(target);
      renderer.render(clinic.scene, camera);
    },
    dispose() {
      clinic.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
export type JourneyStage = NonNullable<
  Awaited<ReturnType<typeof createJourneyStage>>
>;
