import { useMemo, type ReactNode } from "react";
import { useModelState } from "../hooks/useModelState";
import { RisksTab } from "./RisksTab";
import { ResultsTab } from "./ResultsTab";
import { JsonTab } from "./JsonTab";

export function MainView()
{
    const modelState = useModelState();

    const CurrentTab = useMemo<ReactNode>(() => {
        if (modelState?.state.currentTab === "risks") return <RisksTab />
        else if (modelState?.state.currentTab === "results") return <ResultsTab />
        else return <JsonTab />
        
    }, [modelState])

    return (
        <>
            <div className="tabs">
                <button onClick={() => modelState?.setTab("risks")} className={`tab-btn ${modelState?.state.currentTab === 'risks' ? 'active' : ''}`}>Riesgos</button>
                <button onClick={() => modelState?.setTab("results")} className={`tab-btn ${modelState?.state.currentTab === 'results' ? 'active' : ''}`}>Resultados</button>
                <button onClick={() => modelState?.setTab("json")} className={`tab-btn ${modelState?.state.currentTab === 'json' ? 'active' : ''}`}>JSON</button>
            </div>
            {CurrentTab}
        </>
    );
}