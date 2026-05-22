import type { IDistribution } from "../IDistribution";
import type { IRandom } from "../IRandom";

export class UniformDistribution implements IDistribution
{
    constructor(
        protected min: number,
        protected max: number
    ) {}

    sample(random: IRandom): number  {
        return this.min +
            (this.max - this.min) * random.uniform();
    }
}