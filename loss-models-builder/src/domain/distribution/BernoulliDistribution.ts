import type { IDistribution } from "../IDistribution";
import type { IRandom } from "../IRandom";

export class BernoulliDistribution implements IDistribution
{
    constructor(
        protected p: number
    ) {}

    sample(random: IRandom): number {
        return random.uniform() < this.p ? 1 : 0;
    }
}