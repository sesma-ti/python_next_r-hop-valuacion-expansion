import { useContext } from "react";
import { SerializationContext } from "../context/SerializationContext";

export function useSerialization() {
    const ctx = useContext(SerializationContext);

    return ctx;
}