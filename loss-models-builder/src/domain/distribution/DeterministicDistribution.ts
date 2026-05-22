import type { IDistribution } from "../IDistribution";
import type { IRandom } from "../IRandom";

export class DeterministicDistribution implements IDistribution
{
    constructor(
        protected value: number
    ) {}

    sample(random: IRandom): number {
        return this.value;
    }
}