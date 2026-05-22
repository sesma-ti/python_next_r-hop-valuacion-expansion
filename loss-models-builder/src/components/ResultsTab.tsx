import { useModelState } from "../hooks/useModelState"

export function ResultsTab() {
    const modelState = useModelState();

    if (!modelState?.state.results)
        return (
            <div className="empty-state">
            <div className="empty-state-icon">📊</div>
            <div className="empty-state-title">Sin resultados todavía</div>
            <div className="empty-state-sub">Ejecutá el modelo desde el panel izquierdo<br />para ver la distribución de pérdidas.</div>
            </div>
        )

    const r = modelState?.state.results;
    const fmt = (n: any) => n >= 1e9 ? (n/1e9).toFixed(2)+'B' : n >= 1e6 ? (n/1e6).toFixed(2)+'M' : n >= 1e3 ? (n/1e3).toFixed(1)+'K' : n.toFixed(0);
   
    return (
        <div>ResultsTab</div>
    )
}