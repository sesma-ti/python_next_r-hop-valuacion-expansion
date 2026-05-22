import { useModelState } from "../hooks/useModelState";
import { useSerialization } from "../hooks/useSerialization";

export function Sidebar() {
    const modelState = useModelState();
    const serialization = useSerialization();

    const handleEditRisk = (id: string): void => {
      const risk = modelState?.state.model.getCurrentRisks().find((r) => r.id === id);
      if (!risk) return;
      const fj = serialization.extractDistJSON(risk.frequency);
      const sj = serialization.extractDistJSON(risk.severity);
      modelState?.setEditingRisk(risk)
      modelState?.setTab("risks")
    };
    
    const currentRisks = modelState?.state.model.getCurrentRisks();

    if (!currentRisks || currentRisks.length == 0) 
        return (
            <div className="empty-state" style={{ padding: "24px 0", textAlign: "left" }}>
                <div style={{ fontSize: "12px", color: "var(--text3)" }}>Sin riesgos. Agregá uno →</div>
            </div>
        )

    return currentRisks.map((r, i) => (
      <div key={i} className={`risk-item-sidebar ${modelState?.state.activeRiskId === r.id ? 'active' : ''}`}>
        <div className={`risk-dot color-${i % 8}`}></div>
        <div className="risk-item-info">
          <div className="risk-item-name">{serialization.escHtml(r.name)}</div>
          <div className="risk-item-sub">F: {serialization.extractDistJSON(r.frequency).type} | S: {serialization.extractDistJSON(r.severity).type}</div>
        </div>
        <button className="risk-delete-btn" onClick={(e) => {
          modelState?.dispatch({
            type: "DELETE_RISK",
            payload: r.id
          })
        }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>
          </svg>
        </button>
      </div>
    ));
}