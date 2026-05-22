export type DistributionRegistryEntry = {
    type: string,
    label: string,
    roles: string[],
    formula: string,
    params: any[],
    construct: (p: any) => any,
    matches: (p: any) => boolean,
    fromParams: (p: any) => any,
    extractParams: (p: any) => any
}

export class DistributionRegistry 
{
    private _registry = new Map<string, DistributionRegistryEntry>();

    public register(entry: DistributionRegistryEntry) {
        this._registry.set(entry.type, entry);

        return this;
    }

    public get(type: string) { 
        return this._registry.get(type); 
    }

    public all() { 
        return this._registry.values();
    }

    public forRole(role: string) { 
        const out: DistributionRegistryEntry[] = [];
        for (const el of this.all()) {
            if (el.roles.includes(role)) {
                out.push(el)
            }
        }

        return out;
    }

    public fromJSON(obj: DistributionRegistryEntry) {
        const desc = this._registry.get(obj.type)
        
        if (!desc) throw new Error(`Unknown distribution: ${obj.type}`);

        return desc.fromParams(obj.params);
    }

    public toJSON(type: string, params: any[]) { 
        return { type, params }; 
    }
}