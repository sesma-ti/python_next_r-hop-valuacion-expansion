import { VARLossModel } from "../domain/model/VARLossModel";
import { Risk } from "../domain/risk/Risk";
import React, { useReducer, createContext, useContext } from "react";

// ── Types ────────────────────────────────────────────────────────────────────

export type Tab = 'risks' | 'results' | 'json';

export interface ModelState {
    model:        VARLossModel;
    activeRiskId: string | null;
    currentTab:   Tab;
    running:      boolean;
    editingRisk:  Risk | null;
    isNewRisk:    boolean;
    results:      any | null;
}

export type ModelAction =
    | { type: 'SET_MODEL';         payload: VARLossModel }
    | { type: 'SET_ACTIVE_RISK';   payload: string | null }
    | { type: 'SET_TAB';           payload: Tab }
    | { type: 'SET_RUNNING';       payload: boolean }
    | { type: 'SET_EDITING_RISK';  payload: { risk: Risk | null; isNew: boolean } }
    | { type: 'SET_RESULTS';       payload: any | null }
    | { type: 'RESET' }
    | { type: 'DELETE_RISK';       payload: string }
    | { type: 'NEW_EMPTY_MODEL' }
    | { type: 'UPDATE_MODEL_NAME'; payload: string }

export interface ModelContextValue {
    state:    ModelState;
    dispatch: React.Dispatch<ModelAction>;
    // Acciones de alto nivel (evitan dispatch manual en los componentes)
    setModel:       (model: VARLossModel)                    => void;
    setActiveRisk:  (id: string | null)                      => void;
    setTab:         (tab: Tab)                               => void;
    setRunning:     (running: boolean)                       => void;
    setEditingRisk: (risk: Risk | null, isNew?: boolean)     => void;
    setResults:     (results: any | null)                    => void;
    reset:          ()                                       => void;
}

// ── Initial state ────────────────────────────────────────────────────────────

export const ModelInitialState: ModelState = {
    model:        new VARLossModel("", ""),
    activeRiskId: null,
    currentTab:   'risks',
    running:      false,
    editingRisk:  null,
    isNewRisk:    false,
    results:      null,
};

const newEmptyModel = (modelState: ModelContextValue) => {
    modelState?.setModel(new VARLossModel("nuevo", "Nuevo modelo"))
    modelState?.setResults(null)
    modelState?.setEditingRisk(null)
    modelState?.setTab("risks")
}

// ── Reducer ──────────────────────────────────────────────────────────────────

export function ModelReducer(state: ModelState, action: ModelAction): ModelState {
    switch (action.type) {
        case 'SET_MODEL':
            return { ...state, model: action.payload };
        case 'SET_ACTIVE_RISK':
            return { ...state, activeRiskId: action.payload };
        case 'SET_TAB':
            return { ...state, currentTab: action.payload };
        case 'SET_RUNNING':
            return { ...state, running: action.payload };
        case 'SET_EDITING_RISK':
            return { ...state, editingRisk: action.payload.risk, isNewRisk: action.payload.isNew };
        case 'SET_RESULTS':
            return { ...state, results: action.payload };
        case 'RESET':
            return ModelInitialState;
        case 'DELETE_RISK':
            return ModelInitialState;
        case 'NEW_EMPTY_MODEL':
            return ModelInitialState;
        case 'UPDATE_MODEL_NAME':
            if (state !== null) {
                const model = state.model
                model.name = action.payload
                return {...state, model }
            }
            return ModelInitialState;
        default:
            return state;
    }
}

// ── Context ──────────────────────────────────────────────────────────────────

export const ModelStateContext = createContext<ModelContextValue | null>(null);
