import React from "react";
import { VARModelSerializationService } from "../services/VARModelSerializationService";
import { DistributionRegistry } from "../services/DistributionRegistry";

export const SerializationContext = React.createContext<VARModelSerializationService>(new VARModelSerializationService(new DistributionRegistry()))