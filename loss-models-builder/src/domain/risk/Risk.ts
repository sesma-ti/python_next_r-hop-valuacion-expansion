import type { IDistribution } from "../IDistribution";
import { RiskBase } from "../RiskBase";

export type RiskArgs = {
    id: string,
    name: string,
    frequency: IDistribution,
    severity: IDistribution
}

export class Risk extends RiskBase {
    constructor(args: RiskArgs) {
        super(args.id, args.name, args.frequency, args.severity);
    }
}