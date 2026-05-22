import { useCallback, useRef, useState } from "react";

export type ToastType = "success" | "error";

export interface Toast {
  msg: string;
  type: ToastType;
}

export function useToast(): { toast: Toast | null; show: (msg: string, type?: ToastType) => void } {
  const [toast, setToast] = useState<Toast | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const show = useCallback((msg: string, type: ToastType = "success") => {
    setToast({ msg, type });
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setToast(null), 3000);
  }, []);

  return { toast, show };
}