import type { IRandom } from "./IRandom";
import { Mulberry32Random } from "./random/Mulberry32Random";
import { RiskBase } from "./RiskBase";

export abstract class LossModelBase
{
    protected sample_size: number = 100000;
    protected random: IRandom;
    protected loss_distribution: Float64Array;
    protected risks: RiskBase[] = [];
    protected last_run_timestamp: number = Date.now();

    constructor() {
        this.random = new Mulberry32Random(123);
        this.loss_distribution = new Float64Array(this.sample_size);
    }

    public addRisk(risk: RiskBase): this {
        this.risks.push(risk);

        return this;
    }

    public removeRiskById(riskId: string): this {
        this.risks = this.risks.filter(x => x.id !== riskId);

        return this;
    }

    public addManyRisks(risks: RiskBase[]): this {
        this.risks.concat(risks);

        return this;
    }

    public withRiskList(risks: RiskBase[]): this {
        this.risks = risks;

        return this;
    }

    public withSampleSize(size: number): this
    {
        this.sample_size = size;
        this.loss_distribution = new Float64Array(size);

        return this;
    }

    public withRandom(random: IRandom): this
    {
        this.random = random;

        return this;
    }

    public run(): this
    {
        for (let i = 0; i < this.sample_size; i++) {
            let total_loss = 0;
            
            for (const risk of this.risks) {
                const frequency = risk.frequency.sample(this.random);

                for (let j = 0; j < frequency; j++) {
                    total_loss += risk.severity.sample(this.random);
                }
            }

            this.loss_distribution[i] = total_loss;
        }

        this.last_run_timestamp = Date.now()
        return this;
    }

    public getLossDistribution(): Float64Array
    {
        return this.loss_distribution;
    }

    public getCurrentRisks(): RiskBase[]
    {
        return this.risks;
    }

    public getSampleSize(): number
    {
        return this.sample_size
    }
    
    public getLastRunTimestamp(): number
    {
        return this.last_run_timestamp;
    }

    public setLastRunTimestamp(value: number)
    {
        this.last_run_timestamp = value;
    }
}