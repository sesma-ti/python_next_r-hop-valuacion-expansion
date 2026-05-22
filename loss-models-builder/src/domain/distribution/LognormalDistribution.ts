import type { IDistribution } from "../IDistribution";
import type { IRandom } from "../IRandom";

export class LognormalDistribution implements IDistribution
{
    constructor(
        protected mu: number,
        protected sigma: number = 1
    ) {}

    static fromMeanStd(mean: number, std: number): LognormalDistribution {
        const mu = Math.log(mean ** 2 / Math.sqrt(std ** 2 + mean ** 2));
        const sigma = Math.sqrt(Math.log(1 + (std / mean) ** 2));
        return new LognormalDistribution(mu, sigma);
    }

    sample(random: IRandom): number {
        // Box-Muller para N(0,1)
        const u1 = random.uniform();
        const u2 = random.uniform();
        const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);

        // Lognormal
        return Math.exp(this.mu + this.sigma * z);
    }
}