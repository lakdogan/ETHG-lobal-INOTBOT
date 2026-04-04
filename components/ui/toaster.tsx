"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { CheckCircle2, CircleAlert, X } from "lucide-react";

import { cn } from "@/lib/utils/cn";

type ToastTone = "success" | "error";

interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
}

interface ToastContextValue {
  pushToast: (message: string, tone: ToastTone) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextToastIdRef = useRef(1);
  const timeoutHandlesRef = useRef(new Map<number, number>());

  const dismissToast = useCallback((id: number) => {
    const timeoutHandle = timeoutHandlesRef.current.get(id);

    if (timeoutHandle) {
      window.clearTimeout(timeoutHandle);
      timeoutHandlesRef.current.delete(id);
    }

    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const pushToast = useCallback((message: string, tone: ToastTone) => {
    const id = nextToastIdRef.current++;

    setToasts((current) => [...current.slice(-2), { id, message, tone }]);

    const timeoutHandle = window.setTimeout(() => {
      dismissToast(id);
    }, 4000);

    timeoutHandlesRef.current.set(id, timeoutHandle);
  }, [dismissToast]);

  useEffect(() => {
    return () => {
      timeoutHandlesRef.current.forEach((timeoutHandle) => {
        window.clearTimeout(timeoutHandle);
      });
      timeoutHandlesRef.current.clear();
    };
  }, []);

  const value = useMemo(() => ({ pushToast }), [pushToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-3 px-4">
        {toasts.map((toast) => (
          <div
            className={cn(
              "pointer-events-auto flex items-start gap-3 rounded-2xl border bg-white p-4 shadow-lg",
              toast.tone === "success" ? "border-emerald-200" : "border-rose-200",
            )}
            key={toast.id}
          >
            {toast.tone === "success" ? (
              <CheckCircle2 className="mt-0.5 h-5 w-5 text-emerald-600" />
            ) : (
              <CircleAlert className="mt-0.5 h-5 w-5 text-rose-600" />
            )}
            <p className="flex-1 text-sm text-foreground">{toast.message}</p>
            <button
              aria-label="Dismiss notification"
              className="rounded-full p-1 text-muted-foreground transition hover:bg-slate-100 hover:text-slate-700"
              onClick={() => dismissToast(toast.id)}
              type="button"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);

  if (!context) {
    throw new Error("useToast must be used within ToastProvider");
  }

  return context;
}
