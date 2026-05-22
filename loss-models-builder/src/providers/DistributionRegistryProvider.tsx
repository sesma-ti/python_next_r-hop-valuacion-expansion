import type { ReactNode } from "react";
import { distributionRegistry } from "../consts/distributionRegistry";
import { DistributionRegistryContext } from "../context/DistributionRegistryContext";

export function DistributionRegistryProvider({ children }: { children: ReactNode }) {
  return <DistributionRegistryContext.Provider value={distributionRegistry}>{children}</DistributionRegistryContext.Provider>
}