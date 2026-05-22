import { useContext } from "react";
import { DistributionRegistryContext } from "../context/DistributionRegistryContext";

export function useDistributionRegistry() {
    const ctx = useContext(DistributionRegistryContext);

    return ctx;
}