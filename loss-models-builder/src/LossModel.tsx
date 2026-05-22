import { useState, useEffect, useRef, useCallback, type JSX } from "react";

// ============================================================
// DOMAIN LAYER — Interfaces & distributions
// ============================================================

interface IRandomSource {
  uniform(): number;
}

interface ISamplable {
  sample(random: IRandomSource): number;
}

class Mulberry32Random implements IRandomSource {
  private _s: number;
  constructor(seed: number = Date.now()) { this._s = seed >>> 0; }
  uniform(): number {
    let t = (this._s += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
}

class PoissonDistribution implements ISamplable {
  constructor(public readonly lambda: number) {}
  sample(random: IRandomSource): number {
    const L = Math.exp(-this.lambda);
    let k = 0, prod = 1;
    do { k++; prod *= random.uniform(); } while (prod > L);
    return k - 1;
  }
}

class DeterministicDistribution implements ISamplable {
  constructor(public readonly value: number) {}
  sample(_random: IRandomSource): number { return this.value; }
}

class LognormalDistribution implements ISamplable {
  constructor(public readonly mu: number, public readonly sigma: number) {}

  static fromMeanStd(mean: number, std: number): LognormalDistribution {
    const mu = Math.log(mean ** 2 / Math.sqrt(std ** 2 + mean ** 2));
    const sigma = Math.sqrt(Math.log(1 + (std / mean) ** 2));
    return new LognormalDistribution(mu, sigma);
  }

  sample(random: IRandomSource): number {
    const u1 = random.uniform(), u2 = random.uniform();
    const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    return Math.exp(this.mu + this.sigma * z);
  }
}

class GammaDistribution implements ISamplable {
  constructor(public readonly alpha: number, public readonly beta: number) {}

  sample(random: IRandomSource): number {
    if (this.alpha < 1) {
      return (
        this._sampleAlphaGe1(random, { alpha: this.alpha + 1, beta: this.beta }) *
        Math.pow(random.uniform(), 1 / this.alpha)
      );
    }
    return this._sampleAlphaGe1(random, this);
  }

  private _sampleAlphaGe1(random: IRandomSource, dist: { alpha: number; beta: number }): number {
    const d = dist.alpha - 1 / 3;
    const c = 1 / Math.sqrt(9 * d);
    while (true) {
      let x!: number, v!: number;
      do {
        const u1 = random.uniform(), u2 = random.uniform();
        x = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
        v = Math.pow(1 + c * x, 3);
      } while (v <= 0);
      const u = random.uniform();
      if (u < 1 - 0.0331 * Math.pow(x, 4)) return (d * v) / dist.beta;
      if (Math.log(u) < 0.5 * x * x + d * (1 - v + Math.log(v))) return (d * v) / dist.beta;
    }
  }
}

class ParetoDistribution implements ISamplable {
  constructor(public readonly alpha: number, public readonly xm: number) {}
  sample(random: IRandomSource): number {
    const u = random.uniform();
    return this.xm / Math.pow(u, 1 / this.alpha);
  }
}

class NegativeBinomialDistribution implements ISamplable {
  constructor(public readonly r: number, public readonly p: number) {}
  sample(random: IRandomSource): number {
    const lambda = new GammaDistribution(this.r, this.p / (1 - this.p)).sample(random);
    return new PoissonDistribution(lambda).sample(random);
  }
}

class UniformDistribution implements ISamplable {
  constructor(public readonly a: number, public readonly b: number) {}
  sample(random: IRandomSource): number {
    return this.a + random.uniform() * (this.b - this.a);
  }
}

// ============================================================
// DISTRIBUTION REGISTRY — types
// ============================================================

type DistRole = "frequency" | "severity";
type DistParams = Record<string, number>;

interface ParamDescriptor {
  key: string;
  label: string;
  hint: string;
  min?: number;
  max?: number;
  step?: number;
  default: number;
}

interface DistributionDescriptor {
  type: string;
  label: string;
  roles: DistRole[];
  formula: string;
  params: ParamDescriptor[];
  construct(params: DistParams): ISamplable;
  fromParams(params: DistParams): ISamplable;
  extractParams(dist: ISamplable): DistParams;
}

interface DistributionJSON {
  type: string;
  params: DistParams;
}

// ============================================================
// DISTRIBUTION REGISTRY — entries
// ============================================================

const DISTRIBUTIONS: Record<string, DistributionDescriptor> = {
  Poisson: {
    type: "Poisson",
    label: "Poisson",
    roles: ["frequency"],
    formula: "P(X=k) = e^(-λ)·λᵏ/k! — λ = tasa media",
    params: [
      { key: "lambda", label: "Lambda (λ)", hint: "Tasa media de ocurrencias", min: 0.01, step: 0.1, default: 5 },
    ],
    construct: (p) => new PoissonDistribution(p.lambda),
    fromParams: (p) => new PoissonDistribution(p.lambda),
    extractParams: (d) => ({ lambda: (d as PoissonDistribution).lambda }),
  },
  Deterministic: {
    type: "Deterministic",
    label: "Determinística",
    roles: ["frequency", "severity"],
    formula: "X = c (constante fija)",
    params: [
      { key: "value", label: "Valor (c)", hint: "Valor constante", min: 0, step: 1, default: 1000 },
    ],
    construct: (p) => new DeterministicDistribution(p.value),
    fromParams: (p) => new DeterministicDistribution(p.value),
    extractParams: (d) => ({ value: (d as DeterministicDistribution).value }),
  },
  Lognormal: {
    type: "Lognormal",
    label: "Lognormal",
    roles: ["severity"],
    formula: "X = exp(μ + σ·Z), Z~N(0,1) — parámetros en escala log",
    params: [
      { key: "mu", label: "Media log (μ)", hint: "μ en escala logarítmica (0–15)", min: 0, step: 0.1, default: 7.3 },
      { key: "sigma", label: "Desv. log (σ)", hint: "σ en escala logarítmica (0.1–2)", min: 0.01, step: 0.05, default: 0.5 },
    ],
    construct: (p) => new LognormalDistribution(p.mu, p.sigma),
    fromParams: (p) => new LognormalDistribution(p.mu, p.sigma),
    extractParams: (d) => ({ mu: (d as LognormalDistribution).mu, sigma: (d as LognormalDistribution).sigma }),
  },
  LognormalMeanStd: {
    type: "LognormalMeanStd",
    label: "Lognormal (Media/Desvío real)",
    roles: ["severity"],
    formula: "Parámetros en escala real → convertidos a μ,σ automáticamente",
    params: [
      { key: "mean", label: "Media real", hint: "Valor esperado de X", min: 1, step: 100, default: 1500 },
      { key: "std", label: "Desvío real", hint: "Desvío estándar de X", min: 1, step: 100, default: 500 },
    ],
    construct: (p) => LognormalDistribution.fromMeanStd(p.mean, p.std),
    fromParams: (p) => LognormalDistribution.fromMeanStd(p.mean, p.std),
    extractParams: (d) => {
      const ln = d as LognormalDistribution;
      return { mean: Math.exp(ln.mu + ln.sigma ** 2 / 2), std: 500 };
    },
  },
  Gamma: {
    type: "Gamma",
    label: "Gamma",
    roles: ["severity"],
    formula: "X ~ Gamma(α, β) — forma y tasa",
    params: [
      { key: "alpha", label: "Alfa (α)", hint: "Parámetro de forma (> 0)", min: 0.1, step: 0.1, default: 2 },
      { key: "beta", label: "Beta (β)", hint: "Parámetro de tasa (> 0)", min: 0.0001, step: 0.001, default: 0.001 },
    ],
    construct: (p) => new GammaDistribution(p.alpha, p.beta),
    fromParams: (p) => new GammaDistribution(p.alpha, p.beta),
    extractParams: (d) => ({ alpha: (d as GammaDistribution).alpha, beta: (d as GammaDistribution).beta }),
  },
  Pareto: {
    type: "Pareto",
    label: "Pareto",
    roles: ["severity"],
    formula: "X = Xm / U^(1/α) — cola pesada",
    params: [
      { key: "alpha", label: "Alfa (α)", hint: "Índice de cola (> 1)", min: 1.01, step: 0.1, default: 2 },
      { key: "xm", label: "Xm (mínimo)", hint: "Valor mínimo de X", min: 1, step: 100, default: 1000 },
    ],
    construct: (p) => new ParetoDistribution(p.alpha, p.xm),
    fromParams: (p) => new ParetoDistribution(p.alpha, p.xm),
    extractParams: (d) => ({ alpha: (d as ParetoDistribution).alpha, xm: (d as ParetoDistribution).xm }),
  },
  NegativeBinomial: {
    type: "NegativeBinomial",
    label: "Binomial Negativa",
    roles: ["frequency"],
    formula: "X ~ NB(r, p) — mezcla Poisson-Gamma (sobredispersión)",
    params: [
      { key: "r", label: "r (sobredispersión)", hint: "Parámetro de dispersión (> 0)", min: 0.1, step: 0.1, default: 3 },
      { key: "p", label: "p (probabilidad)", hint: "Probabilidad de éxito (0–1)", min: 0.01, max: 0.99, step: 0.01, default: 0.3 },
    ],
    construct: (p) => new NegativeBinomialDistribution(p.r, p.p),
    fromParams: (p) => new NegativeBinomialDistribution(p.r, p.p),
    extractParams: (d) => ({ r: (d as NegativeBinomialDistribution).r, p: (d as NegativeBinomialDistribution).p }),
  },
  Uniform: {
    type: "Uniform",
    label: "Uniforme",
    roles: ["frequency", "severity"],
    formula: "X ~ U(a, b)",
    params: [
      { key: "a", label: "Mínimo (a)", hint: "Límite inferior", min: 0, step: 1, default: 0 },
      { key: "b", label: "Máximo (b)", hint: "Límite superior", min: 1, step: 1, default: 1000 },
    ],
    construct: (p) => new UniformDistribution(p.a, p.b),
    fromParams: (p) => new UniformDistribution(p.a, p.b),
    extractParams: (d) => ({ a: (d as UniformDistribution).a, b: (d as UniformDistribution).b }),
  },
};

const distForRole = (role: DistRole): DistributionDescriptor[] =>
  Object.values(DISTRIBUTIONS).filter((d) => d.roles.includes(role));

function extractDistJSON(dist: ISamplable): DistributionJSON {
  const ctorName = dist.constructor.name;
  const type = ctorName.replace("Distribution", "");
  const desc = DISTRIBUTIONS[type] ?? DISTRIBUTIONS[type + "MeanStd"];
  if (!desc) return { type: "Unknown", params: {} };
  return { type: desc.type, params: desc.extractParams(dist) };
}

function distFromJSON(obj: DistributionJSON): ISamplable {
  const desc = DISTRIBUTIONS[obj.type];
  if (!desc) throw new Error(`Unknown distribution: ${obj.type}`);
  return desc.fromParams(obj.params);
}

// ============================================================
// DOMAIN MODEL TYPES
// ============================================================

interface Risk {
  id: string;
  name: string;
  frequency: ISamplable;
  severity: ISamplable;
}

interface Model {
  id: string;
  name: string;
  sample_size: number;
  risks: Risk[];
  ran_at: string | null;
}

interface SimResults {
  n: number;
  mean: number;
  std: number;
  p50: number;
  p75: number;
  p95: number;
  p99: number;
  p999: number;
  min: number;
  max: number;
  sorted: number[];
}

interface EditingRisk {
  id: string;
  name: string;
  freqType: string;
  freqParams: DistParams;
  sevType: string;
  sevParams: DistParams;
}

type ToastType = "success" | "error";

interface Toast {
  msg: string;
  type: ToastType;
}

// ============================================================
// UTILS
// ============================================================

const fmt = (n: number): string =>
  n >= 1e9 ? (n / 1e9).toFixed(2) + "B" :
  n >= 1e6 ? (n / 1e6).toFixed(2) + "M" :
  n >= 1e3 ? (n / 1e3).toFixed(1) + "K" :
  n.toFixed(0);

const COLORS: string[] = [
  "108,99,255", "56,189,248", "52,211,153", "251,191,36",
  "248,113,113", "167,139,250", "251,146,60", "232,121,249",
];
const colorForIndex = (i: number): string => COLORS[i % COLORS.length];

const newModelId = (): string => "model_" + Math.random().toString(36).slice(2, 9);
const newRiskId = (): string => "risk_" + Math.random().toString(36).slice(2, 7);

function createEmptyModel(): Model {
  return { id: newModelId(), name: "Nuevo Modelo", sample_size: 100000, risks: [], ran_at: null };
}

function computeStats(ld: Float64Array): SimResults {
  const n = ld.length;
  const sorted = [...ld].sort((a, b) => a - b);
  const mean = sorted.reduce((s, x) => s + x, 0) / n;
  const variance = sorted.reduce((s, x) => s + (x - mean) ** 2, 0) / n;
  return {
    n, mean, std: Math.sqrt(variance),
    p50: sorted[Math.floor(n * 0.5)],
    p75: sorted[Math.floor(n * 0.75)],
    p95: sorted[Math.floor(n * 0.95)],
    p99: sorted[Math.floor(n * 0.99)],
    p999: sorted[Math.floor(n * 0.999)],
    min: sorted[0],
    max: sorted[n - 1],
    sorted,
  };
}

// ============================================================
// TOAST HOOK
// ============================================================

function useToast(): { toast: Toast | null; show: (msg: string, type?: ToastType) => void } {
  const [toast, setToast] = useState<Toast | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const show = useCallback((msg: string, type: ToastType = "success") => {
    setToast({ msg, type });
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setToast(null), 3000);
  }, []);

  return { toast, show };
}

// ============================================================
// HISTOGRAM COMPONENT
// ============================================================

interface HistogramProps {
  results: SimResults;
}

function Histogram({ results }: HistogramProps): JSX.Element {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = 220 * dpr;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.scale(dpr, dpr);

    const W = rect.width, H = 220;
    const data = results.sorted;
    const n = data.length;
    const p1 = data[Math.floor(n * 0.005)];
    const p99v = data[Math.floor(n * 0.995)];
    const bins = 80;
    const binW = (p99v - p1) / bins;
    const counts = new Array<number>(bins).fill(0);

    for (const v of data) {
      if (v < p1 || v > p99v) continue;
      const b = Math.min(Math.floor((v - p1) / binW), bins - 1);
      counts[b]++;
    }

    const maxCount = Math.max(...counts);
    const pad = { l: 60, r: 20, t: 20, b: 40 };
    const gW = W - pad.l - pad.r;
    const gH = H - pad.t - pad.b;

    ctx.clearRect(0, 0, W, H);
    ctx.strokeStyle = "#2a2a3a";
    ctx.lineWidth = 1;

    for (let i = 0; i <= 4; i++) {
      const y = pad.t + gH - (i / 4) * gH;
      ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(W - pad.r, y); ctx.stroke();
    }

    const bw = gW / bins;
    for (let i = 0; i < bins; i++) {
      const h = (counts[i] / maxCount) * gH;
      const x = pad.l + i * bw;
      const y = pad.t + gH - h;
      const pctPos = (p1 + i * binW) / results.p99;
      const alpha = 0.7 + 0.3 * (i / bins);
      ctx.fillStyle =
        pctPos > 0.99 ? `rgba(248,113,113,${alpha})` :
        pctPos > 0.95 ? `rgba(251,191,36,${alpha})` :
        `rgba(108,99,255,${alpha})`;
      ctx.fillRect(x + 1, y, Math.max(1, bw - 2), h);
    }

    const drawVarLine = (key: keyof SimResults, color: string, label: string): void => {
      const val = results[key] as number;
      if (!val || val < p1 || val > p99v) return;
      const x = pad.l + ((val - p1) / (p99v - p1)) * gW;
      ctx.strokeStyle = color; ctx.lineWidth = 1.5; ctx.setLineDash([4, 3]);
      ctx.beginPath(); ctx.moveTo(x, pad.t); ctx.lineTo(x, pad.t + gH); ctx.stroke();
      ctx.setLineDash([]); ctx.fillStyle = color;
      ctx.font = "10px JetBrains Mono, monospace";
      ctx.fillText(label, x + 3, pad.t + 14);
    };

    drawVarLine("p95", "rgba(251,191,36,0.8)", "p95");
    drawVarLine("p99", "rgba(248,113,113,0.8)", "p99");

    ctx.fillStyle = "#5a5a78"; ctx.font = "10px JetBrains Mono, monospace"; ctx.textAlign = "center";
    for (let i = 0; i <= 4; i++) {
      const val = p1 + (p99v - p1) * i / 4;
      const x = pad.l + (i / 4) * gW;
      ctx.fillText(fmt(val), x, H - 8);
    }

    ctx.textAlign = "right";
    for (let i = 0; i <= 4; i++) {
      const y = pad.t + gH - (i / 4) * gH;
      ctx.fillText(fmt(maxCount * i / 4), pad.l - 6, y + 4);
    }
  }, [results]);

  return (
    <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 12, padding: "20px 20px 16px", marginBottom: 16 }}>
      <div style={{ fontSize: 12, color: "var(--text3)", fontFamily: "var(--mono)", marginBottom: 12, letterSpacing: "0.1em", textTransform: "uppercase" }}>
        Histograma de pérdidas agregadas
      </div>
      <canvas ref={canvasRef} style={{ width: "100%", height: 220, display: "block" }} />
    </div>
  );
}

// ============================================================
// RISK FORM COMPONENT
// ============================================================

interface RiskFormProps {
  editingRisk: EditingRisk;
  isNew: boolean;
  onSave(): void;
  onCancel(): void;
  onFreqTypeChange(type: string): void;
  onSevTypeChange(type: string): void;
  onUpdateParam(role: "freq" | "sev", key: string, value: string): void;
  onUpdateField(field: keyof EditingRisk, value: string): void;
}

function RiskForm({
  editingRisk, isNew, onSave, onCancel,
  onFreqTypeChange, onSevTypeChange, onUpdateParam, onUpdateField,
}: RiskFormProps): JSX.Element {
  const freqDists = distForRole("frequency");
  const sevDists = distForRole("severity");
  const freqDesc = DISTRIBUTIONS[editingRisk.freqType];
  const sevDesc = DISTRIBUTIONS[editingRisk.sevType];

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 24 }}>
        <button className="btn btn-outline btn-sm" onClick={onCancel}>← Volver</button>
        <h2 style={{ fontSize: 18, fontWeight: 700, margin: 0 }}>{isNew ? "Agregar Riesgo" : "Editar Riesgo"}</h2>
      </div>

      <div className="card">
        <div className="card-header">
          <div className="card-icon" style={{ background: "rgba(108,99,255,0.12)", fontSize: 20 }}>🎯</div>
          <div>
            <div className="card-title">Identificación</div>
            <div className="card-subtitle">Nombre e ID del riesgo</div>
          </div>
        </div>
        <div className="form-grid">
          <div className="form-group">
            <label>Nombre del riesgo</label>
            <input type="text" placeholder="Ej: Riesgo Operacional" value={editingRisk.name}
              onChange={(e) => onUpdateField("name", e.target.value)} />
          </div>
          <div className="form-group">
            <label>ID</label>
            <input type="text" value={editingRisk.id} readOnly style={{ opacity: 0.5, cursor: "not-allowed" }} />
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div className="card-icon" style={{ background: "rgba(251,191,36,0.12)" }}>🔢</div>
          <div>
            <div className="card-title">Distribución de Frecuencia</div>
            <div className="card-subtitle">¿Cuántos eventos ocurren?</div>
          </div>
        </div>
        <div className="form-group" style={{ marginBottom: 16 }}>
          <label>Tipo de distribución</label>
          <select value={editingRisk.freqType} onChange={(e) => onFreqTypeChange(e.target.value)}>
            {freqDists.map((d) => <option key={d.type} value={d.type}>{d.label}</option>)}
          </select>
        </div>
        <div className="formula-hint">{freqDesc.formula}</div>
        <div className="params-grid" style={{ marginTop: 14 }}>
          {freqDesc.params.map((p) => (
            <div className="form-group" key={p.key}>
              <label>{p.label}</label>
              <input type="number"
                value={editingRisk.freqParams[p.key] ?? p.default}
                min={p.min ?? ""}
                max={p.max ?? ""}
                step={p.step ?? 1}
                title={p.hint}
                onChange={(e) => onUpdateParam("freq", p.key, e.target.value)}
              />
            </div>
          ))}
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div className="card-icon" style={{ background: "rgba(56,189,248,0.12)" }}>💰</div>
          <div>
            <div className="card-title">Distribución de Severidad</div>
            <div className="card-subtitle">¿Cuánto pierde por evento?</div>
          </div>
        </div>
        <div className="form-group" style={{ marginBottom: 16 }}>
          <label>Tipo de distribución</label>
          <select value={editingRisk.sevType} onChange={(e) => onSevTypeChange(e.target.value)}>
            {sevDists.map((d) => <option key={d.type} value={d.type}>{d.label}</option>)}
          </select>
        </div>
        <div className="formula-hint">{sevDesc.formula}</div>
        <div className="params-grid" style={{ marginTop: 14 }}>
          {sevDesc.params.map((p) => (
            <div className="form-group" key={p.key}>
              <label>{p.label}</label>
              <input type="number"
                value={editingRisk.sevParams[p.key] ?? p.default}
                min={p.min ?? ""}
                max={p.max ?? ""}
                step={p.step ?? 1}
                title={p.hint}
                onChange={(e) => onUpdateParam("sev", p.key, e.target.value)}
              />
            </div>
          ))}
        </div>
      </div>

      <div className="btn-group">
        <button className="btn btn-primary" onClick={onSave}>
          {isNew ? "+ Agregar al modelo" : "✓ Guardar cambios"}
        </button>
        <button className="btn btn-outline" onClick={onCancel}>Cancelar</button>
      </div>
    </div>
  );
}

// ============================================================
// RISKS TAB
// ============================================================

interface RisksTabProps {
  risks: Risk[];
  onAddRisk(): void;
  onEditRisk(id: string): void;
  onDeleteRisk(id: string): void;
}

function RisksTab({ risks, onAddRisk, onEditRisk, onDeleteRisk }: RisksTabProps): JSX.Element {
  if (risks.length === 0) {
    return (
      <div className="empty-state">
        <div className="empty-state-icon">⚡</div>
        <div className="empty-state-title">Sin riesgos en el modelo</div>
        <div className="empty-state-sub">
          Hacé click en "Agregar Riesgo" en el panel izquierdo<br />
          para comenzar a construir tu modelo de pérdidas.
        </div>
        <br />
        <button className="btn btn-primary" onClick={onAddRisk}>+ Agregar primer riesgo</button>
      </div>
    );
  }

  return (
    <>
      {risks.map((r, i) => {
        const fj = extractDistJSON(r.frequency);
        const sj = extractDistJSON(r.severity);
        return (
          <div className="card" key={r.id}>
            <div className="card-header">
              <div className="card-icon" style={{ background: `rgba(${colorForIndex(i)},0.12)` }}>
                <div className={`risk-dot color-${i % 8}`} style={{ width: 12, height: 12 }} />
              </div>
              <div>
                <div className="card-title">{r.name}</div>
                <div className="card-subtitle">{r.id}</div>
              </div>
              <div style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
                <button className="btn btn-outline btn-sm" onClick={() => onEditRisk(r.id)}>Editar</button>
                <button className="btn btn-danger-outline btn-sm" onClick={() => onDeleteRisk(r.id)}>Eliminar</button>
              </div>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
              {([["dist-freq", "FRECUENCIA", fj], ["dist-sev", "SEVERIDAD", sj]] as const).map(([cls, label, dj]) => (
                <div className="dist-section" key={label}>
                  <div className="dist-section-header">
                    <span className={`dist-type-badge ${cls}`}>{label}</span>
                    <span className="dist-section-title">{dj.type}</span>
                  </div>
                  <div style={{ fontFamily: "var(--mono)", fontSize: 12, color: "var(--text2)" }}>
                    {Object.entries(dj.params).map(([k, v]) => (
                      <span key={k} style={{ marginRight: 12 }}>
                        <span style={{ color: "var(--text3)" }}>{k}:</span>{" "}
                        {typeof v === "number" ? v.toFixed(4) : String(v)}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </>
  );
}

// ============================================================
// RESULTS TAB
// ============================================================

interface ResultsTabProps {
  results: SimResults | null;
  ranAt: string | null;
  onRerun(): void;
}

function ResultsTab({ results, ranAt, onRerun }: ResultsTabProps): JSX.Element {
  if (!results) {
    return (
      <div className="empty-state">
        <div className="empty-state-icon">📊</div>
        <div className="empty-state-title">Sin resultados todavía</div>
        <div className="empty-state-sub">
          Ejecutá el modelo desde el panel izquierdo<br />
          para ver la distribución de pérdidas.
        </div>
      </div>
    );
  }

  const r = results;
  const stats: Array<{ label: string; value: string; cls: string }> = [
    { label: "Media",          value: fmt(r.mean),  cls: "accent" },
    { label: "Desvío Estándar",value: fmt(r.std),   cls: "" },
    { label: "Mediana (p50)",  value: fmt(r.p50),   cls: "" },
    { label: "VaR 95%",        value: fmt(r.p95),   cls: "warn" },
    { label: "VaR 99%",        value: fmt(r.p99),   cls: "warn" },
    { label: "VaR 99.9%",      value: fmt(r.p999),  cls: "danger" },
    { label: "Mínimo",         value: fmt(r.min),   cls: "" },
    { label: "Máximo",         value: fmt(r.max),   cls: "" },
  ];

  return (
    <>
      <div className="results-header">
        <div>
          <div style={{ fontSize: 18, fontWeight: 700 }}>Distribución de Pérdidas</div>
          <div style={{ fontSize: 12, color: "var(--text3)", fontFamily: "var(--mono)", marginTop: 4 }}>
            N = {r.n.toLocaleString()} · Ejecutado:{" "}
            {ranAt ? new Date(ranAt).toLocaleString("es") : ""}
          </div>
        </div>
        <button className="btn btn-outline btn-sm" onClick={onRerun}>↺ Re-ejecutar</button>
      </div>

      <div className="stat-grid">
        {stats.map((s) => (
          <div className="stat-card" key={s.label}>
            <div className="stat-label">{s.label}</div>
            <div className={`stat-value ${s.cls}`}>{s.value}</div>
          </div>
        ))}
      </div>

      <Histogram results={results} />

      <div className="card">
        <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 12 }}>Percentiles clave</div>
        <table style={{ width: "100%", fontFamily: "var(--mono)", fontSize: 12, borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ color: "var(--text3)" }}>
              <th style={{ textAlign: "left", padding: "6px 0", borderBottom: "1px solid var(--border)" }}>Percentil</th>
              <th style={{ textAlign: "right", padding: "6px 0", borderBottom: "1px solid var(--border)" }}>Valor</th>
            </tr>
          </thead>
          <tbody>
            {[50, 75, 90, 95, 99, 99.5, 99.9].map((pct) => {
              const idx = Math.floor(r.n * pct / 100);
              const val = r.sorted[Math.min(idx, r.n - 1)];
              return (
                <tr key={pct}>
                  <td style={{ padding: "8px 0", borderBottom: "1px solid var(--border)", color: "var(--text2)" }}>
                    p{pct}
                  </td>
                  <td style={{ textAlign: "right", padding: "8px 0", borderBottom: "1px solid var(--border)", color: "var(--text)" }}>
                    {fmt(val)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}

// ============================================================
// JSON TAB
// ============================================================

interface ModelJSON {
  id: string;
  name: string;
  sample_size: number;
  risks: Array<{ id: string; name: string; frequency: DistributionJSON; severity: DistributionJSON }>;
  ran_at: string | null;
}

interface JSONTabProps {
  model: Model;
  onImport(text: string): void;
}

function JSONTab({ model, onImport }: JSONTabProps): JSX.Element {
  const [importText, setImportText] = useState<string>("");

  const modelJSON: ModelJSON = {
    id: model.id,
    name: model.name,
    sample_size: model.sample_size,
    risks: model.risks.map((r) => ({
      id: r.id,
      name: r.name,
      frequency: extractDistJSON(r.frequency),
      severity: extractDistJSON(r.severity),
    })),
    ran_at: model.ran_at,
  };

  const jsonStr = JSON.stringify(modelJSON, null, 2);

  const highlighted = jsonStr
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"([^"]+)":/g, '<span class="json-key">"$1"</span>:')
    .replace(/: "([^"]*)"/g, ': <span class="json-str">"$1"</span>')
    .replace(/: (-?\d+\.?\d*)/g, ': <span class="json-num">$1</span>')
    .replace(/: (true|false)/g, ': <span class="json-bool">$1</span>');

  const handleExport = (): void => {
    const blob = new Blob([jsonStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = (model.name || "model").replace(/\s/g, "_") + ".json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopy = (): void => { void navigator.clipboard.writeText(jsonStr); };

  return (
    <div className="json-container">
      <div className="json-toolbar">
        <span className="json-toolbar-title">SERIALIZACIÓN DEL MODELO</span>
        <div style={{ display: "flex", gap: 8 }}>
          <button className="btn btn-outline btn-sm" onClick={handleCopy}>Copiar</button>
          <button className="btn btn-success btn-sm" onClick={handleExport}>↓ Exportar .json</button>
        </div>
      </div>
      <div className="json-body">
        <pre dangerouslySetInnerHTML={{ __html: highlighted }} />
      </div>
      <div className="json-import-area">
        <div style={{ fontSize: 11, color: "var(--text3)", fontFamily: "var(--mono)", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 10 }}>
          Importar modelo desde JSON
        </div>
        <textarea
          value={importText}
          onChange={(e) => setImportText(e.target.value)}
          placeholder="Pegá aquí el JSON de un modelo previamente exportado..."
        />
        <button className="btn btn-primary btn-sm" style={{ marginTop: 10 }} onClick={() => onImport(importText)}>
          ↑ Importar modelo
        </button>
      </div>
    </div>
  );
}

// ============================================================
// MAIN APP COMPONENT
// ============================================================

type TabId = "risks" | "results" | "json";

const TABS: Array<{ id: TabId; label: string }> = [
  { id: "risks",   label: "Riesgos" },
  { id: "results", label: "Resultados" },
  { id: "json",    label: "JSON" },
];

export default function LossModelApp(): JSX.Element {
  const [model, setModel] = useState<Model>(createEmptyModel);
  const [results, setResults] = useState<SimResults | null>(null);
  const [currentTab, setCurrentTab] = useState<TabId>("risks");
  const [editingRisk, setEditingRisk] = useState<EditingRisk | null>(null);
  const [isNewRisk, setIsNewRisk] = useState<boolean>(false);
  const [running, setRunning] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const { toast, show: showToast } = useToast();

  // ── Handlers ────────────────────────────────────────────

  const handleNewModel = (): void => {
    setModel(createEmptyModel());
    setResults(null);
    setEditingRisk(null);
    setCurrentTab("risks");
    showToast("Nuevo modelo creado", "success");
  };

  const handleShowAddRisk = (): void => {
    setEditingRisk({
      id: newRiskId(), name: "",
      freqType: "Poisson", freqParams: { lambda: 5 },
      sevType: "LognormalMeanStd", sevParams: { mean: 1500, std: 500 },
    });
    setIsNewRisk(true);
    setCurrentTab("risks");
  };

  const handleEditRisk = (id: string): void => {
    const risk = model.risks.find((r) => r.id === id);
    if (!risk) return;
    const fj = extractDistJSON(risk.frequency);
    const sj = extractDistJSON(risk.severity);
    setEditingRisk({
      id: risk.id, name: risk.name,
      freqType: fj.type, freqParams: { ...fj.params },
      sevType: sj.type,  sevParams: { ...sj.params },
    });
    setIsNewRisk(false);
    setCurrentTab("risks");
  };

  const handleSaveRisk = (): void => {
    if (!editingRisk) return;
    if (!editingRisk.name.trim()) { showToast("Ingresá un nombre para el riesgo", "error"); return; }

    const freqDesc = DISTRIBUTIONS[editingRisk.freqType];
    const sevDesc  = DISTRIBUTIONS[editingRisk.sevType];
    const risk: Risk = {
      id: editingRisk.id, name: editingRisk.name,
      frequency: freqDesc.construct(editingRisk.freqParams),
      severity:  sevDesc.construct(editingRisk.sevParams),
    };

    setModel((prev) => ({
      ...prev,
      risks: isNewRisk
        ? [...prev.risks, risk]
        : prev.risks.map((r) => r.id === risk.id ? risk : r),
    }));
    setEditingRisk(null);
    showToast(isNewRisk ? "Riesgo agregado" : "Riesgo actualizado", "success");
  };

  const handleDeleteRisk = (id: string): void => {
    setModel((prev) => ({ ...prev, risks: prev.risks.filter((r) => r.id !== id) }));
    showToast("Riesgo eliminado", "success");
  };

  const handleFreqTypeChange = (type: string): void => {
    const desc = DISTRIBUTIONS[type];
    const defaults: DistParams = {};
    desc.params.forEach((p) => { defaults[p.key] = p.default; });
    setEditingRisk((prev) => prev ? { ...prev, freqType: type, freqParams: defaults } : prev);
  };

  const handleSevTypeChange = (type: string): void => {
    const desc = DISTRIBUTIONS[type];
    const defaults: DistParams = {};
    desc.params.forEach((p) => { defaults[p.key] = p.default; });
    setEditingRisk((prev) => prev ? { ...prev, sevType: type, sevParams: defaults } : prev);
  };

  const handleUpdateParam = (role: "freq" | "sev", key: string, value: string): void => {
    const num = parseFloat(value);
    const val: number | string = isNaN(num) ? value : num;
    setEditingRisk((prev) => {
      if (!prev) return prev;
      return role === "freq"
        ? { ...prev, freqParams: { ...prev.freqParams, [key]: val as number } }
        : { ...prev, sevParams: { ...prev.sevParams, [key]: val as number } };
    });
  };

  const handleRunModel = (): void => {
    if (model.risks.length === 0) { showToast("Agregá al menos un riesgo antes de ejecutar", "error"); return; }
    if (running) return;
    setRunning(true);
    setProgress(0);

    setTimeout(() => {
      const random = new Mulberry32Random(Date.now());
      const n = model.sample_size;
      const ld = new Float64Array(n);
      let i = 0;
      const chunkSize = 5000;

      const runChunk = (): void => {
        const end = Math.min(i + chunkSize, n);
        for (; i < end; i++) {
          let total = 0;
          for (const risk of model.risks) {
            const freq = Math.round(risk.frequency.sample(random));
            for (let j = 0; j < freq; j++) total += risk.severity.sample(random);
          }
          ld[i] = total;
        }
        setProgress(i / n);
        if (i < n) {
          setTimeout(runChunk, 0);
        } else {
          const ranAt = new Date().toISOString();
          setModel((prev) => ({ ...prev, ran_at: ranAt }));
          setResults(computeStats(ld));
          setRunning(false);
          setProgress(0);
          setCurrentTab("results");
          showToast("Simulación completada", "success");
        }
      };

      runChunk();
    }, 50);
  };

  const handleImportJSON = (text: string): void => {
    try {
      const obj = JSON.parse(text) as ModelJSON;
      const risks: Risk[] = (obj.risks ?? []).map((r) => ({
        id: r.id, name: r.name,
        frequency: distFromJSON(r.frequency),
        severity:  distFromJSON(r.severity),
      }));
      setModel({
        id: obj.id ?? newModelId(),
        name: obj.name ?? "Modelo importado",
        sample_size: obj.sample_size ?? 100000,
        risks,
        ran_at: obj.ran_at ?? null,
      });
      setResults(null);
      setEditingRisk(null);
      setCurrentTab("risks");
      showToast("Modelo importado correctamente", "success");
    } catch (e) {
      showToast("JSON inválido: " + (e as Error).message, "error");
    }
  };

  // ── Render ───────────────────────────────────────────────

  return (
    <>
      <style>{CSS}</style>
      <div className="app">

        {/* HEADER */}
        <header>
          <div className="logo">MPA</div>
          <div className="header-title">Modelo de Pérdidas Agregadas</div>
          <div className="header-actions">
            <span className="badge">N = {model.sample_size.toLocaleString()}</span>
            <button className="btn btn-outline btn-sm" onClick={handleNewModel}>+ Nuevo Modelo</button>
          </div>
        </header>

        {/* SIDEBAR */}
        <aside className="sidebar">
          <div className="sidebar-section">
            <div className="sidebar-label">Modelo</div>
            <div className="model-info">
              <input
                className="model-name-input"
                type="text"
                placeholder="Nombre del modelo..."
                value={model.name}
                onChange={(e) => setModel((prev) => ({ ...prev, name: e.target.value }))}
              />
              <div className="model-id">{model.id}</div>
            </div>
          </div>

          <div className="sidebar-section">
            <div className="sidebar-label">Riesgos</div>
            <div>
              {model.risks.length === 0 ? (
                <div style={{ fontSize: 12, color: "var(--text3)", padding: "4px 0 12px" }}>Sin riesgos agregados.</div>
              ) : (
                model.risks.map((r, i) => {
                  const fj = extractDistJSON(r.frequency);
                  const sj = extractDistJSON(r.severity);
                  return (
                    <div key={r.id} className="risk-item-sidebar" onClick={() => handleEditRisk(r.id)}>
                      <div className={`risk-dot color-${i % 8}`} />
                      <div className="risk-item-info">
                        <div className="risk-item-name">{r.name}</div>
                        <div className="risk-item-sub">{fj.type} / {sj.type}</div>
                      </div>
                      <button
                        className="risk-delete-btn"
                        onClick={(e) => { e.stopPropagation(); handleDeleteRisk(r.id); }}
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" />
                        </svg>
                      </button>
                    </div>
                  );
                })
              )}
            </div>
            <button className="btn btn-primary" style={{ width: "100%", justifyContent: "center" }} onClick={handleShowAddRisk}>
              + Agregar Riesgo
            </button>
          </div>

          <div className="sidebar-section">
            <div className="sidebar-label">Simulación</div>
            <div className="form-group">
              <label>Tamaño de muestra</label>
              <select
                value={model.sample_size}
                onChange={(e) => setModel((prev) => ({ ...prev, sample_size: +e.target.value }))}
              >
                <option value={10000}>10,000</option>
                <option value={50000}>50,000</option>
                <option value={100000}>100,000</option>
                <option value={500000}>500,000</option>
              </select>
            </div>
            <button
              className="btn btn-success"
              style={{ width: "100%", justifyContent: "center", marginTop: 12 }}
              onClick={handleRunModel}
            >
              ▶ Ejecutar Modelo
            </button>
            {running && (
              <div className="progress-bar">
                <div className="progress-fill" style={{ width: `${(progress * 100).toFixed(0)}%` }} />
              </div>
            )}
          </div>
        </aside>

        {/* MAIN */}
        <main className="main">
          {editingRisk ? (
            <RiskForm
              editingRisk={editingRisk}
              isNew={isNewRisk}
              onSave={handleSaveRisk}
              onCancel={() => setEditingRisk(null)}
              onFreqTypeChange={handleFreqTypeChange}
              onSevTypeChange={handleSevTypeChange}
              onUpdateParam={handleUpdateParam}
              onUpdateField={(f, v) => setEditingRisk((prev) => prev ? { ...prev, [f]: v } : prev)}
            />
          ) : (
            <>
              <div className="tabs">
                {TABS.map((tab) => (
                  <button
                    key={tab.id}
                    className={`tab-btn ${currentTab === tab.id ? "active" : ""}`}
                    onClick={() => setCurrentTab(tab.id)}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              {currentTab === "risks"   && <RisksTab risks={model.risks} onAddRisk={handleShowAddRisk} onEditRisk={handleEditRisk} onDeleteRisk={handleDeleteRisk} />}
              {currentTab === "results" && <ResultsTab results={results} ranAt={model.ran_at} onRerun={handleRunModel} />}
              {currentTab === "json"    && <JSONTab model={model} onImport={handleImportJSON} />}
            </>
          )}
        </main>
      </div>

      {/* TOAST */}
      {toast && (
        <div className={`toast ${toast.type} show`}>
          {toast.type === "success" ? "✓ " : "✕ "}{toast.msg}
        </div>
      )}
    </>
  );
}

// ============================================================
// CSS
// ============================================================
const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;500;600;700;800&family=JetBrains+Mono:wght@300;400;500&display=swap');

  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  :root {
    --bg: #0d0d14;
    --surface: #13131e;
    --surface2: #1a1a2a;
    --border: #22223a;
    --text: #e8e8f0;
    --text2: #9090b0;
    --text3: #50506a;
    --accent: #6c63ff;
    --accent2: #38bdf8;
    --success: #34d399;
    --warn: #fbbf24;
    --danger: #f87171;
    --mono: 'JetBrains Mono', monospace;
    --sans: 'Syne', sans-serif;
    --radius: 10px;
  }

  body { background: var(--bg); color: var(--text); font-family: var(--sans); min-height: 100vh; }

  .app {
    display: grid;
    grid-template-rows: 56px 1fr;
    grid-template-columns: 260px 1fr;
    grid-template-areas: "header header" "sidebar main";
    min-height: 100vh;
  }

  header {
    grid-area: header; display: flex; align-items: center; gap: 16px;
    padding: 0 24px; background: var(--surface);
    border-bottom: 1px solid var(--border); position: sticky; top: 0; z-index: 100;
  }

  .logo {
    font-family: var(--sans); font-weight: 800; font-size: 16px;
    letter-spacing: 0.15em; color: var(--accent);
    background: rgba(108,99,255,0.12); padding: 4px 10px; border-radius: 6px;
  }

  .header-title { font-size: 14px; font-weight: 600; color: var(--text2); letter-spacing: 0.02em; }
  .header-actions { margin-left: auto; display: flex; align-items: center; gap: 12px; }

  .badge {
    font-family: var(--mono); font-size: 11px; color: var(--accent2);
    background: rgba(56,189,248,0.1); padding: 3px 10px; border-radius: 20px;
    border: 1px solid rgba(56,189,248,0.2);
  }

  .sidebar {
    grid-area: sidebar; background: var(--surface); border-right: 1px solid var(--border);
    padding: 20px 16px; overflow-y: auto; display: flex; flex-direction: column; gap: 24px;
  }

  .sidebar-section { display: flex; flex-direction: column; gap: 10px; }
  .sidebar-label { font-size: 10px; font-weight: 700; letter-spacing: 0.15em; text-transform: uppercase; color: var(--text3); }
  .model-info { display: flex; flex-direction: column; gap: 4px; }

  .model-name-input {
    background: var(--surface2); border: 1px solid var(--border); border-radius: var(--radius);
    color: var(--text); font-family: var(--sans); font-size: 13px; padding: 8px 10px;
    outline: none; width: 100%; transition: border-color 0.2s;
  }
  .model-name-input:focus { border-color: var(--accent); }
  .model-id { font-family: var(--mono); font-size: 10px; color: var(--text3); padding: 2px 4px; }

  .risk-item-sidebar {
    display: flex; align-items: center; gap: 8px; padding: 8px 10px; border-radius: 8px;
    cursor: pointer; transition: background 0.15s; margin-bottom: 4px; border: 1px solid transparent;
  }
  .risk-item-sidebar:hover { background: var(--surface2); }
  .risk-item-sidebar.active { background: rgba(108,99,255,0.08); border-color: rgba(108,99,255,0.25); }

  .risk-item-info { flex: 1; min-width: 0; }
  .risk-item-name { font-size: 12px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .risk-item-sub { font-size: 10px; color: var(--text3); font-family: var(--mono); margin-top: 2px; }

  .risk-delete-btn {
    background: none; border: none; cursor: pointer; color: var(--text3); padding: 2px;
    border-radius: 4px; display: flex; align-items: center; justify-content: center; transition: color 0.15s;
  }
  .risk-delete-btn:hover { color: var(--danger); }

  .main { grid-area: main; padding: 24px; overflow-y: auto; }

  .tabs { display: flex; gap: 4px; margin-bottom: 20px; border-bottom: 1px solid var(--border); }
  .tab-btn {
    background: none; border: none; border-bottom: 2px solid transparent;
    color: var(--text3); cursor: pointer; font-family: var(--sans); font-size: 13px;
    font-weight: 600; padding: 8px 16px; transition: all 0.2s; margin-bottom: -1px;
  }
  .tab-btn:hover { color: var(--text2); }
  .tab-btn.active { color: var(--accent); border-bottom-color: var(--accent); }

  .card { background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 20px; margin-bottom: 16px; }
  .card-header { display: flex; align-items: flex-start; gap: 12px; margin-bottom: 16px; }
  .card-icon { width: 36px; height: 36px; border-radius: 8px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
  .card-title { font-size: 14px; font-weight: 700; }
  .card-subtitle { font-size: 11px; color: var(--text3); margin-top: 2px; font-family: var(--mono); }

  .form-group { display: flex; flex-direction: column; gap: 6px; }
  .form-group label { font-size: 11px; font-weight: 600; color: var(--text2); letter-spacing: 0.05em; text-transform: uppercase; }
  .form-group input, .form-group select, textarea {
    background: var(--surface2); border: 1px solid var(--border); border-radius: 8px;
    color: var(--text); font-family: var(--mono); font-size: 13px; padding: 8px 10px;
    outline: none; width: 100%; transition: border-color 0.2s;
  }
  .form-group input:focus, .form-group select:focus, textarea:focus { border-color: var(--accent); }

  .form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
  .params-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); gap: 12px; }

  .formula-hint {
    font-family: var(--mono); font-size: 11px; color: var(--accent2);
    background: rgba(56,189,248,0.06); border: 1px solid rgba(56,189,248,0.15);
    border-radius: 6px; padding: 8px 12px;
  }

  .btn {
    display: inline-flex; align-items: center; gap: 6px; border: none; border-radius: 8px;
    cursor: pointer; font-family: var(--sans); font-size: 13px; font-weight: 600;
    padding: 9px 16px; transition: all 0.15s;
  }
  .btn-sm { font-size: 12px; padding: 6px 12px; }
  .btn-primary { background: var(--accent); color: #fff; }
  .btn-primary:hover { background: #7c74ff; }
  .btn-outline { background: transparent; border: 1px solid var(--border); color: var(--text2); }
  .btn-outline:hover { border-color: var(--accent); color: var(--accent); }
  .btn-success { background: var(--success); color: #000; }
  .btn-success:hover { background: #4de0a8; }
  .btn-danger-outline { background: transparent; border: 1px solid rgba(248,113,113,0.3); color: var(--danger); }
  .btn-danger-outline:hover { background: rgba(248,113,113,0.08); }
  .btn-group { display: flex; gap: 10px; margin-top: 8px; }

  .progress-bar { width: 100%; height: 4px; background: var(--surface2); border-radius: 2px; margin-top: 10px; overflow: hidden; }
  .progress-fill { height: 100%; background: var(--accent); transition: width 0.1s; }

  .dist-section { background: var(--surface2); border: 1px solid var(--border); border-radius: 8px; padding: 12px; }
  .dist-section-header { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; }
  .dist-section-title { font-size: 12px; font-weight: 600; }
  .dist-type-badge { font-size: 9px; font-weight: 700; letter-spacing: 0.1em; padding: 2px 6px; border-radius: 4px; }
  .dist-freq { background: rgba(251,191,36,0.15); color: var(--warn); }
  .dist-sev  { background: rgba(56,189,248,0.15); color: var(--accent2); }

  .stat-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 16px; }
  .stat-card { background: var(--surface); border: 1px solid var(--border); border-radius: 10px; padding: 14px 16px; }
  .stat-label { font-size: 11px; color: var(--text3); font-weight: 600; letter-spacing: 0.05em; text-transform: uppercase; margin-bottom: 6px; }
  .stat-value { font-family: var(--mono); font-size: 18px; font-weight: 500; }
  .stat-value.accent { color: var(--accent); }
  .stat-value.warn   { color: var(--warn); }
  .stat-value.danger { color: var(--danger); }

  .results-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 20px; }

  .empty-state {
    display: flex; flex-direction: column; align-items: center;
    justify-content: center; padding: 80px 20px; text-align: center;
  }
  .empty-state-icon  { font-size: 48px; margin-bottom: 16px; }
  .empty-state-title { font-size: 18px; font-weight: 700; margin-bottom: 8px; }
  .empty-state-sub   { font-size: 13px; color: var(--text3); line-height: 1.6; }

  .json-container { display: flex; flex-direction: column; }
  .json-toolbar {
    display: flex; justify-content: space-between; align-items: center;
    background: var(--surface); border: 1px solid var(--border);
    border-radius: 10px 10px 0 0; padding: 10px 16px;
  }
  .json-toolbar-title { font-family: var(--mono); font-size: 10px; color: var(--text3); letter-spacing: 0.15em; text-transform: uppercase; }
  .json-body {
    background: var(--surface); border: 1px solid var(--border); border-top: none;
    padding: 16px; overflow-x: auto; max-height: 400px; overflow-y: auto;
  }
  .json-body pre { font-family: var(--mono); font-size: 12px; line-height: 1.6; color: var(--text2); }
  .json-key  { color: var(--accent); }
  .json-str  { color: var(--success); }
  .json-num  { color: var(--warn); }
  .json-bool { color: var(--accent2); }
  .json-import-area {
    background: var(--surface); border: 1px solid var(--border);
    border-top: none; border-radius: 0 0 10px 10px; padding: 16px;
  }
  .json-import-area textarea { width: 100%; height: 100px; resize: vertical; font-family: var(--mono); font-size: 12px; }

  .risk-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
  .color-0 { background: rgb(108,99,255); }
  .color-1 { background: rgb(56,189,248); }
  .color-2 { background: rgb(52,211,153); }
  .color-3 { background: rgb(251,191,36); }
  .color-4 { background: rgb(248,113,113); }
  .color-5 { background: rgb(167,139,250); }
  .color-6 { background: rgb(251,146,60); }
  .color-7 { background: rgb(232,121,249); }

  .toast {
    position: fixed; bottom: 24px; right: 24px;
    background: var(--surface); border: 1px solid var(--border);
    border-radius: 10px; padding: 12px 18px; font-size: 13px; font-weight: 500;
    z-index: 1000; transform: translateY(16px); opacity: 0;
    transition: all 0.25s; pointer-events: none;
  }
  .toast.show    { transform: translateY(0); opacity: 1; }
  .toast.success { border-color: rgba(52,211,153,0.4); color: var(--success); }
  .toast.error   { border-color: rgba(248,113,113,0.4); color: var(--danger); }

  @media (max-width: 900px) {
    .app { grid-template-columns: 1fr; grid-template-areas: "header" "main"; }
    .sidebar { display: none; }
    .stat-grid { grid-template-columns: repeat(2, 1fr); }
  }
`;
