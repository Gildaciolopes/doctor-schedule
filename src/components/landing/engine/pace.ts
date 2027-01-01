import { mix } from "./util";

/** Watches the time between frames and asks for a smaller picture when the graphics chip cannot keep up. */
export function createPace() {
  let slow = 0;
  let frames = 0;
  return {
    quality: 1,
    /** True when the picture has to be resized. */
    tick(ms: number) {
      if (ms > 250 || ++frames < 60) return false;
      slow = mix(slow || ms, ms, 0.05);
      if (frames < 150 || slow < 23 || this.quality < 0.25) return false;
      this.quality *= 0.7;
      frames = 0;
      slow = 0;
      return true;
    },
  };
}
