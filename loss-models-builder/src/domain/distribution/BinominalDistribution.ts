import type { IDistribution } from "../IDistribution";
import type { IRandom } from "../IRandom";

export class BinominalDistribution implements IDistribution
{
    constructor(
        protected n: number,
        protected p: number
    ) {}

    sample(random: IRandom): number {
        let count = 0;

        for (let i = 0; i < this.n; i++) {
            if (random.uniform() < this.p) {
                count++;
            }
        }

        return count;
    }
}