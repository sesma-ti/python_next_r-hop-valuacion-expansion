import type { ReactNode } from "react";
import { SerializationContext } from "../context/SerializationContext";
import { useDistributionRegistry } from "../hooks/useDistributionRegistry";
import { VARModelSerializationService } from "../services/VARModelSerializationService";

export function SerializationProvider({ children }: { children: ReactNode }) {
    const registry = useDistributionRegistry();

    return <SerializationContext.Provider value={new VARModelSerializationService(registry)}>{children}</SerializationContext.Provider>
}