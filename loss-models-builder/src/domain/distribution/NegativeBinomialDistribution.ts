import type { IDistribution } from "../IDistribution";
import { GammaDistribution } from "./GammaDistribution";
import { PoissonDistribution } from "./PoissonDistribution";
import type { IRandom } from "../IRandom";

export class NegativeBinomialDistribution implements IDistribution {
  constructor(
    protected r: number, 
    protected p: number) 
    {}

  sample(random: IRandom) {
    const lambda = new GammaDistribution(this.r, this.p / (1 - this.p)).sample(random);
    return new PoissonDistribution(lambda).sample(random);
  }
}