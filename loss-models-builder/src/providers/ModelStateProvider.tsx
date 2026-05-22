import { useReducer } from "react";
import { ModelInitialState, ModelReducer, ModelStateContext, type ModelContextValue } from "../context/ModelStateContext";
import type { RiskBase } from "../domain";

export function ModelStateProvider({ initialRisks, children }: { initialRisks?: RiskBase[], children: React.ReactNode }) {
    const [state, dispatch] = useReducer(ModelReducer, ModelInitialState);

    if (initialRisks)
        state.model.withRiskList(initialRisks)

    const value: ModelContextValue = {
        state,
        dispatch,
        setModel:       (model)             => dispatch({ type: 'SET_MODEL',        payload: model }),
        setActiveRisk:  (id)                => dispatch({ type: 'SET_ACTIVE_RISK',  payload: id }),
        setTab:         (tab)               => dispatch({ type: 'SET_TAB',          payload: tab }),
        setRunning:     (running)           => dispatch({ type: 'SET_RUNNING',      payload: running }),
        setEditingRisk: (risk, isNew = false) => dispatch({ type: 'SET_EDITING_RISK', payload: { risk, isNew } }),
        setResults:     (results)           => dispatch({ type: 'SET_RESULTS',      payload: results }),
        reset:          ()                  => dispatch({ type: 'RESET' }),
    };

    return (
        <ModelStateContext.Provider value={value}>
            {children}
        </ModelStateContext.Provider>
    );
}
