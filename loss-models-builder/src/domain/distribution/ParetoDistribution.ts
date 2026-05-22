import type { IDistribution } from "../IDistribution";
import type { IRandom } from "../IRandom";

export class ParetoDistribution implements IDistribution
{ 
  constructor(
    protected alpha: number, 
    protected xm: number) 
    {}

  sample(random: IRandom) {
    const u = random.uniform();
    return this.xm / Math.pow(u, 1 / this.alpha);
  }

}