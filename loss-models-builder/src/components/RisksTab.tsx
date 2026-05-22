import type { RiskBase } from "../domain";
import { useModelState } from "../hooks/useModelState"
import { useSerialization } from "../hooks/useSerialization";
import { colorForIndex } from "../utils/colorForIndex";
import { escHtml } from "../utils/escHtml";

export function RisksTab() {
    const modelState = useModelState();
    const serialization = useSerialization();

    if (modelState?.state.model.getCurrentRisks().length == 0)
        return (
            <div className="empty-state">
            <div className="empty-state-icon">⚡</div>
            <div className="empty-state-title">Sin riesgos en el modelo</div>
            <div className="empty-state-sub">Hacé click en "Agregar Riesgo" en el panel izquierdo<br />para comenzar a construir tu modelo de pérdidas.</div>
            <br />
            <button className="btn btn-primary">+ Agregar primer riesgo</button>
            </div>
        )

    const riskTemplate = (r: RiskBase, i: number) => {
        const fj = serialization.extractDistJSON(r.frequency);
        const sj = serialization.extractDistJSON(r.severity);

        return (
            <div className="card">
            <div className="card-header">
                <div className="card-icon" style={{ background: `rgba(${colorForIndex(i)},0.12)` }}>
                <div className="risk-dot color-${i % 8}" style={{ width: '12px', height: '12px' }}></div>
                </div>
                <div>
                <div className="card-title">{escHtml(r.name)}</div>
                <div className="card-subtitle">{r.id}</div>
                </div>
                <div style={{ marginLeft: 'auto', display: 'flex', gap: '8px' }}>
                <button className="btn btn-outline btn-sm">Editar</button>
                <button className="btn btn-danger-outline btn-sm">Eliminar</button>
                </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                <div className="dist-section">
                <div className="dist-section-header">
                    <span className="dist-type-badge dist-freq">FRECUENCIA</span>
                    <span className="dist-section-title">{fj.type}</span>
                </div>
                <div style={{ fontFamily: 'var(--mono)', fontSize: '12px', color: 'var(--text2)' }}>
                    {
                        Object.entries(fj.params).map(([k, v]: [string, any]) => (
                            <span style={{ marginRight: '5px' }}>
                                <span style={{ color: 'var(--text3', marginRight: '5px' }}>{k}:</span>
                                {typeof v === 'number' ? v.toFixed(4) : v} | 
                            </span>
                        ))
                    }
                </div>
                </div>
                <div className="dist-section">
                <div className="dist-section-header">
                    <span className="dist-type-badge dist-sev">SEVERIDAD</span>
                    <span className="dist-section-title">{sj.type}</span>
                </div>
                <div style={{ fontFamily: 'var(--mono)', fontSize: '12px', color: 'var(--text2)' }}>
                    {
                        Object.entries(sj.params).map(([k, v]: [string, any]) => (
                            <span style={{ marginRight: '5px' }}>
                                <span style={{ color: 'var(--text3', marginRight: '5px' }}>{k}:</span>
                                {typeof v === 'number' ? v.toFixed(4) : v} | 
                            </span>
                        ))
                    }
                </div>
                </div>
            </div>
            </div>
        )
    }

    return modelState?.state.model.getCurrentRisks().map(riskTemplate);
}