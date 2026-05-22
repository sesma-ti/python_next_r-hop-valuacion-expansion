import type { IRandom } from "./IRandom";

export interface IDistribution 
{
    sample(random: IRandom): number;
}