import './App.css'
import { MainView } from './components/MainView'
import { Sidebar } from './components/Sidebar'
import { VARLossModel } from './domain/model';
import { useModelState } from './hooks/useModelState';
import { useToast } from './utils/toast';

function App() {
  const modelState = useModelState();
  const { toast, show: showToast } = useToast();

  const handleNewModel = () => {
    modelState?.dispatch({ type: "NEW_EMPTY_MODEL" })
    showToast("Nuevo modelo creado", "success");
  }

  const handleShowAddRisk = () => {
    
  }

  return (
    <>
      <div className="app" id="app">
        <header>
          <div className="logo">MPA</div>
          <div className="header-title">Modelo de Pérdidas Agregadas</div>
          <div className="header-actions">
            <span className="badge" id="sample-badge">N = {modelState?.state.model.getSampleSize()}</span>
            <button className="btn btn-outline btn-sm" onClick={handleNewModel}>+ Nuevo Modelo</button>
          </div>
        </header>

        <aside className="sidebar">

          <div className="sidebar-section">
            <div className="sidebar-label">Modelo</div>
            <div className="model-info">
              <input className="model-name-input" type="text" id="model-name" placeholder="Nombre del modelo..." value={modelState?.state.model.name} onChange={(e) => {
                modelState?.dispatch({
                  type: "UPDATE_MODEL_NAME",
                  payload: e.target.value
                })
              }} />
              <div className="model-id" id="model-id-display">{modelState?.state.model.id}</div>
            </div>
          </div>

          <div className="sidebar-section">
            <div className="sidebar-label">Riesgos</div>
            <div id="risk-list-sidebar">
              <Sidebar />
            </div>
            <button className="btn btn-primary" style={{ width: "100%", justifyContent: "center" }} onClick={handleShowAddRisk}>
              + Agregar Riesgo
            </button>
          </div>

          <div className="sidebar-section">
            <div className="sidebar-label">Simulación</div>
            <div className="form-group">
              <label>Tamaño de muestra</label>
              <select id="sample-size-select" defaultValue={100000}>
                <option value="10000">10,000</option>
                <option value="50000">50,000</option>
                <option value="100000">100,000</option>
                <option value="500000">500,000</option>
              </select>
            </div>
            <button className="btn btn-success" style={{width: "100%", justifyContent: "center", marginTop: "12px"}}>
              ▶ Ejecutar Modelo
            </button>
            <div className="progress-bar" id="progress-bar" style={{ display: "none" }}>
              <div className="progress-fill" id="progress-fill" style={{width:"0%"}}></div>
            </div>
          </div>
        </aside>
        <main className="main" id="main-content">
          <div id="view-container">
            <MainView />
          </div>
        </main>
      </div>
      {toast && (
        <div className={`toast ${toast.type} show`}>
          {toast.type === "success" ? "✓ " : "✕ "}{toast.msg}
        </div>
      )}
    </>
  )
}

export default App
