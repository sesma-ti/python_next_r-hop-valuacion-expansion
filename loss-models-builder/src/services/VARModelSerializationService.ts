import type { DistributionRegistry } from "./DistributionRegistry";
import { VARLossModel } from "../domain/model/VARLossModel"
import { Risk } from "../domain/risk/Risk"

export class VARModelSerializationService
{
    constructor(
        private _registry: DistributionRegistry
    ) {}

    toJSON(model: VARLossModel) {
        return {
            id: model.id,
            name: model.name,
            sample_size: model.getSampleSize(),
            risks: model.getCurrentRisks().map(r => ({
                id: r.id,
                name: r.name,
                frequency: this.extractDistJSON(r.frequency),
                severity: this.extractDistJSON(r.severity),
            })),
            ran_at: model.getLastRunTimestamp(),
        };
    }

    fromJSON(obj: any) {
        const m = new VARLossModel(obj.id, obj.name);
        m.withSampleSize(obj.sample_size || 100000);
        m.setLastRunTimestamp(obj.ran_at || null);
        m.withRiskList((obj.risks || []).map((r: any) => new Risk({
            id: r.id,
            name: r.name,
            frequency: this._registry.fromJSON(r.frequency),
            severity: this._registry.fromJSON(r.severity),
        })));
        return m;
    }

    extractDistJSON(dist: any) {
        // Busca en el registry el descriptor cuyo constructor coincide con la instancia
        for (const desc of this._registry.all()) {
            if (desc.matches(dist)) {
                return { type: desc.type, params: desc.extractParams(dist) };
            }
        }

        return { type: 'Unknown', params: {} };
    }

    escHtml(s: any) {
        return String(s)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }
}