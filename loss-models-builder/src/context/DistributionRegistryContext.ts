import React from "react";
import { DistributionRegistry } from "../services/DistributionRegistry";

export const DistributionRegistryContext = React.createContext(new DistributionRegistry());
