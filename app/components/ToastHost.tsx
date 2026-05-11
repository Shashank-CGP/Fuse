"use client";

import { useApp } from "@/app/providers/AppContext";
import { Check, AlertTriangle, Info, X } from "lucide-react";

export function ToastHost() {
  const { toasts, dismissToast } = useApp();
  if (toasts.length === 0) return null;
  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2">
      {toasts.map((t) => {
        const icon =
          t.tone === "success" ? <Check size={16} /> :
          t.tone === "warn" ? <AlertTriangle size={16} /> :
          t.tone === "error" ? <AlertTriangle size={16} /> :
          <Info size={16} />;
        const tone =
          t.tone === "success" ? "border-l-[var(--color-status-green)]" :
          t.tone === "warn" ? "border-l-[var(--color-status-amber)]" :
          t.tone === "error" ? "border-l-[var(--color-status-red)]" :
          "border-l-[var(--color-crown-blue)]";
        return (
          <div
            key={t.id}
            className={`min-w-[280px] max-w-md bg-white rounded-md shadow-lg border border-[var(--color-border)] border-l-4 ${tone} flex items-start gap-3 px-4 py-3`}
          >
            <span className="mt-0.5 text-[var(--color-body)]">{icon}</span>
            <span className="text-sm text-[var(--color-body)] flex-1">{t.message}</span>
            <button
              onClick={() => dismissToast(t.id)}
              className="text-[var(--color-muted)] hover:text-[var(--color-body)]"
              aria-label="Dismiss"
            >
              <X size={14} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
