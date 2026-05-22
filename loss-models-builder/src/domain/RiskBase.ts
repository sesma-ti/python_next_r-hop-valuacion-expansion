import type { IDistribution } from "./IDistribution";

export abstract class RiskBase
{
    constructor(
        public readonly id: string,
        public readonly name: string,
        public readonly frequency: IDistribution,
        public readonly severity: IDistribution
    ) {}
}