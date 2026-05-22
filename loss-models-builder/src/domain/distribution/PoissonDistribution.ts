import type { IDistribution } from "../IDistribution";
import type { IRandom } from "../IRandom";

export class PoissonDistribution implements IDistribution
{
    constructor(
        protected lambda: number
    ) {}

    sample(random: IRandom): number {
        const L = Math.exp(-this.lambda);
        let k = 0;
        let prod = 1;

        do {
            k++;
            prod *= random.uniform();
        } while (prod > L);

        return k - 1;
    }
}