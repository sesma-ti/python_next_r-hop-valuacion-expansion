import { useContext } from "react";
import { ModelStateContext } from "../context/ModelStateContext";

export function useModelState() {
    const ctx = useContext(ModelStateContext);

    return ctx;
}