import type { IRandom } from "../IRandom";

export class Mulberry32Random implements IRandom {
  private seed: number;

  constructor(seed: number) {
    this.seed = seed >>> 0;
  }

  uniform(): number {
    let t = this.seed += 0x6D2B79F5;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
}
