import { DistributionRegistry } from "../services/DistributionRegistry";
import { DeterministicDistribution, GammaDistribution, LognormalDistribution, NegativeBinomialDistribution, ParetoDistribution, PoissonDistribution, UniformDistribution } from "../domain/distribution"

export const distributionRegistry = (new DistributionRegistry())
    .register({
    type: 'Poisson',
    label: 'Poisson',
    roles: ['frequency'],
    formula: 'P(X=k) = e^(-λ)·λᵏ/k! — λ = tasa media',
    params: [
        { key: 'lambda', label: 'Lambda (λ)', hint: 'Tasa media de ocurrencias', min: 0.01, step: 0.1, default: 5 }
    ],
    construct: p => new PoissonDistribution(p.lambda),
    matches: p => p instanceof PoissonDistribution,
    fromParams: p => new PoissonDistribution(p.lambda),
    extractParams: d => ({ lambda: d.lambda }),
    })
    .register({
    type: 'Deterministic',
    label: 'Determinística',
    roles: ['frequency', 'severity'],
    formula: 'X = c (constante fija)',
    params: [
        { key: 'value', label: 'Valor (c)', hint: 'Valor constante', min: 0, step: 1, default: 1000 }
    ],
    construct: p => new DeterministicDistribution(p.value),
    matches: p => p instanceof DeterministicDistribution,
    fromParams: p => new DeterministicDistribution(p.value),
    extractParams: d => ({ value: d.value }),
    })
    .register({
    type: 'Lognormal',
    label: 'Lognormal',
    roles: ['severity'],
    formula: 'X = exp(μ + σ·Z), Z~N(0,1) — parámetros en escala log',
    params: [
        { key: 'mu',    label: 'Media log (μ)',    hint: 'μ en escala logarítmica (0–15)', min: 0, step: 0.1, default: 7.3 },
        { key: 'sigma', label: 'Desv. log (σ)',    hint: 'σ en escala logarítmica (0.1–2)', min: 0.01, step: 0.05, default: 0.5 }
    ],
    construct: p => new LognormalDistribution(p.mu, p.sigma),
    matches: p => p instanceof LognormalDistribution,
    fromParams: p => new LognormalDistribution(p.mu, p.sigma),
    extractParams: d => ({ mu: d.mu, sigma: d.sigma }),
    })
    .register({
    type: 'LognormalMeanStd',
    label: 'Lognormal (Media/Desvío real)',
    roles: ['severity'],
    formula: 'Parámetros en escala real → convertidos a μ,σ automáticamente',
    params: [
        { key: 'mean', label: 'Media real',   hint: 'Valor esperado de X', min: 1, step: 100, default: 1500 },
        { key: 'std',  label: 'Desvío real',  hint: 'Desvío estándar de X', min: 1, step: 100, default: 500 }
    ],
    construct: p => LognormalDistribution.fromMeanStd(p.mean, p.std),
    matches: p => p instanceof LognormalDistribution,
    fromParams: p => LognormalDistribution.fromMeanStd(p.mean, p.std),
    extractParams: d => ({ mean: Math.exp(d.mu + d.sigma**2/2), std: 500 }), // approx
    })
    .register({
    type: 'Gamma',
    label: 'Gamma',
    roles: ['severity'],
    formula: 'X ~ Gamma(α, β) — forma y tasa',
    params: [
        { key: 'alpha', label: 'Alfa (α)', hint: 'Parámetro de forma (> 0)', min: 0.1, step: 0.1, default: 2 },
        { key: 'beta',  label: 'Beta (β)', hint: 'Parámetro de tasa (> 0)', min: 0.0001, step: 0.001, default: 0.001 }
    ],
    construct: p => new GammaDistribution(p.alpha, p.beta),
    matches: p => p instanceof GammaDistribution,
    fromParams: p => new GammaDistribution(p.alpha, p.beta),
    extractParams: d => ({ alpha: d.alpha, beta: d.beta }),
    })
    .register({
    type: 'Pareto',
    label: 'Pareto',
    roles: ['severity'],
    formula: 'X = Xm / U^(1/α) — cola pesada',
    params: [
        { key: 'alpha', label: 'Alfa (α)', hint: 'Índice de cola (> 1)', min: 1.01, step: 0.1, default: 2 },
        { key: 'xm',    label: 'Xm (mínimo)', hint: 'Valor mínimo de X', min: 1, step: 100, default: 1000 }
    ],
    construct: p => new ParetoDistribution(p.alpha, p.xm),
    matches: p => p instanceof ParetoDistribution,
    fromParams: p => new ParetoDistribution(p.alpha, p.xm),
    extractParams: d => ({ alpha: d.alpha, xm: d.xm }),
    })
    .register({
    type: 'NegativeBinomial',
    label: 'Binomial Negativa',
    roles: ['frequency'],
    formula: 'X ~ NB(r, p) — mezcla Poisson-Gamma (sobredispersión)',
    params: [
        { key: 'r', label: 'r (sobredispersión)', hint: 'Parámetro de dispersión (> 0)', min: 0.1, step: 0.1, default: 3 },
        { key: 'p', label: 'p (probabilidad)',    hint: 'Probabilidad de éxito (0–1)', min: 0.01, max: 0.99, step: 0.01, default: 0.3 }
    ],
    construct: p => new NegativeBinomialDistribution(p.r, p.p),
    matches: p => p instanceof NegativeBinomialDistribution,
    fromParams: p => new NegativeBinomialDistribution(p.r, p.p),
    extractParams: d => ({ r: d.r, p: d.p }),
    })
    .register({
    type: 'Uniform',
    label: 'Uniforme',
    roles: ['frequency', 'severity'],
    formula: 'X ~ U(a, b)',
    params: [
        { key: 'a', label: 'Mínimo (a)', hint: 'Límite inferior', min: 0, step: 1, default: 0 },
        { key: 'b', label: 'Máximo (b)', hint: 'Límite superior', min: 1, step: 1, default: 1000 }
    ],
    construct: p => new UniformDistribution(p.a, p.b),
    matches: p => p instanceof UniformDistribution,
    fromParams: p => new UniformDistribution(p.a, p.b),
    extractParams: d => ({ a: d.a, b: d.b }),
    })
