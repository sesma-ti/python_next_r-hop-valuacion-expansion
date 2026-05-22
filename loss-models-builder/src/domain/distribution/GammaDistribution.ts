import type { IDistribution } from "../IDistribution";
import type { IRandom } from "../IRandom";

export class GammaDistribution implements IDistribution
{
    constructor(
        protected alpha: number,
        protected theta: number
    ) {}

    sample(random: IRandom): number {
        const alpha = this.alpha;
        const theta = this.theta;

        if (alpha < 1) {
            // Boosting technique
            const u = random.uniform();
            return this.sampleGamma(alpha + 1, random) * Math.pow(u, 1 / alpha) * theta;
        }

        return this.sampleGamma(alpha, random) * theta;
    }

    /**
     * Gamma(alpha, 1)
     */
    private sampleGamma(alpha: number, random: IRandom): number {
        const d = alpha - 1 / 3;
        const c = 1 / Math.sqrt(9 * d);

        while (true) {
            // Normal estándar (Box-Muller)
            const u1 = random.uniform();
            const u2 = random.uniform();
            const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);

            const v = Math.pow(1 + c * z, 3);

            if (v <= 0) continue;

            const u = random.uniform();

            if (
                u < 1 - 0.0331 * Math.pow(z, 4) ||
                Math.log(u) < 0.5 * z * z + d * (1 - v + Math.log(v))
            ) {
                return d * v;
            }
        }
    }
}