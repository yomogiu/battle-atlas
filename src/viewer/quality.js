// Scale the backing bitmap only. Camera and label positions use CSS pixels.
// Start conservatively on small devices, then adapt to observed draw costs.
export function createQuality({ hardwareConcurrency, deviceMemory } = {}) {
  const limited = [hardwareConcurrency, deviceMemory].some((value) => value > 0 && value <= 4);
  let level = limited ? 1 : 0;
  let slow = 0,
    fast = 0;
  return {
    get reduced() {
      return level > 0;
    },
    sample(milliseconds) {
      // Allow occasional stalls in a ~33 ms frame budget. Require much more
      // headroom to increase resolution than to decrease it.
      slow = milliseconds > 25 ? slow + 1 : Math.max(0, slow - 1);
      fast = milliseconds < 14 ? fast + 1 : 0;
      if (slow >= 5 && level < 2) level++;
      else if (fast >= 60 && level > 0) level--;
      else return false;
      slow = fast = 0;
      return true;
    },
    pixelSize(width, height, playing, moving) {
      const base = Math.max(1.25, Math.min(width / 940, 2.2), Math.sqrt((width * height) / 1100000));
      const motion = playing || moving ? base * (1 + level * 0.25) : base;
      return moving ? Math.max(2.25, motion) : motion;
    },
  };
}
