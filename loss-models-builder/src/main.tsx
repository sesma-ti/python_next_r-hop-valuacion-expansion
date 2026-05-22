import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import { DistributionRegistryProvider } from './providers/DistributionRegistryProvider.tsx'
import { SerializationProvider } from './providers/SerializationProvider.tsx'
import { ModelStateProvider } from './providers/ModelStateProvider.tsx'
import { PoissonDistribution } from './domain/distribution/PoissonDistribution.ts'
import { LognormalDistribution } from './domain/distribution/LognormalDistribution.ts'
import LossModelApp from './LossModel.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <DistributionRegistryProvider>
      <SerializationProvider>
        <ModelStateProvider initialRisks={[
          { id: "riesgo1", name: "Riesgo 1", frequency: new PoissonDistribution(12), severity: LognormalDistribution.fromMeanStd(1000, 50) },
          { id: "riesgo2", name: "Riesgo 2", frequency: new PoissonDistribution(1), severity: LognormalDistribution.fromMeanStd(700, 50) }
        ]}>
          <LossModelApp />
        </ModelStateProvider>
      </SerializationProvider>
    </DistributionRegistryProvider>
  </StrictMode>,
)
