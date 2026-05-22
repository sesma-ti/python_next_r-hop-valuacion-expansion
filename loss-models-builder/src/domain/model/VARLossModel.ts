import { LossModelBase } from "../LossModelBase";

export class VARLossModel extends LossModelBase
{
    constructor(
        public id: string,
        public name: string,

    ) {
        super();
    }

    getEconomicCapital(level: number) {
        return this.getVaR(level) - this.getExpectedLoss();
    }

    getPremium(level: number, risk_profile: number = 0.5) {
        return this.getExpectedLoss() + risk_profile * this.getEconomicCapital(level);
    }

    getVaR(level: number) {
        return this.calcQuantiles(this.loss_distribution, level);
    }

    getTVaR(level: number) {
        const varL = this.getVaR(level);
        let sum = 0, count = 0;

        for (const x of this.loss_distribution) {
        if (x >= varL) {
            sum += x;
            count++;
        }
        }

        return sum / count;
    }

    getExpectedLoss(): number {
        return this.calcMean(this.loss_distribution);
    }

    private calcMean(v: Float64Array | number[]): number {
        let sum = 0;
        let count = 0;

        for (const x of v) {
        if (x !== null && x !== undefined) {
            sum += x;
            count++;
        }
        }

        return sum / count;
    }

    private calcQuantiles(arr: Float64Array | number[], q: number) {
        const sorted = [...arr].sort((a, b) => a - b);
        const pos = (sorted.length - 1) * q;
        const lower = Math.floor(pos);
        const upper = Math.ceil(pos);
        const weight = pos - lower;

        if (upper >= sorted.length) return sorted[lower];
        return sorted[lower] * (1 - weight) + sorted[upper] * weight;
    }
}