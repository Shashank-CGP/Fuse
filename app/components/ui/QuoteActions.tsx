"use client";

import type { QuoteState } from "@/app/data/types";
import { CheckCircle2, ShieldAlert, AlertOctagon, Undo2 } from "lucide-react";

type Variant = "compact" | "header";

export function QuoteActions({
  state,
  onChange,
  variant = "compact",
}: {
  state: QuoteState;
  onChange: (next: QuoteState) => void;
  variant?: Variant;
}) {
  const compact = variant === "compact";
  const sizeBase = compact ? "px-2 py-1 text-xs" : "px-2.5 py-1.5 text-sm";
  const iconSize = compact ? 13 : 15;
  const btnBase = `${sizeBase} rounded-md border inline-flex items-center gap-1 font-medium transition`;

  // Reviewed button doubles as an "undo" when already reviewed — revert to To Do
  const reviewedNext: QuoteState = state === "reviewed" ? "todo" : "reviewed";

  return (
    <div className="inline-flex items-center gap-1.5">
      <button
        type="button"
        onClick={() => onChange(reviewedNext)}
        title={state === "reviewed" ? "Mark as To Do" : "Mark as reviewed"}
        className={[
          btnBase,
          state === "reviewed"
            ? "bg-[var(--color-status-green-50)] text-[var(--color-status-green)] border-[var(--color-status-green)]/40"
            : "text-[var(--color-muted)] border-[var(--color-border)] hover:border-[var(--color-status-green)]",
        ].join(" ")}
      >
        {state === "reviewed" ? <Undo2 size={iconSize} /> : <CheckCircle2 size={iconSize} />}
        <span className={compact ? "hidden xl:inline" : ""}>
          {state === "reviewed" ? "Undo" : "Reviewed"}
        </span>
      </button>

      <button
        type="button"
        onClick={() => onChange("insurance_pending")}
        title="Mark Insurance Pending"
        className={[
          btnBase,
          state === "insurance_pending"
            ? "bg-[var(--color-status-amber-50)] text-[var(--color-status-amber)] border-[var(--color-status-amber)]/40"
            : "text-[var(--color-muted)] border-[var(--color-border)] hover:border-[var(--color-status-amber)]",
        ].join(" ")}
      >
        <ShieldAlert size={iconSize} />
        <span className={compact ? "hidden xl:inline" : ""}>Insurance</span>
      </button>

      <button
        type="button"
        onClick={() => onChange("escalated")}
        title="Escalate"
        className={[
          btnBase,
          state === "escalated"
            ? "bg-[var(--color-status-red-50)] text-[var(--color-status-red)] border-[var(--color-status-red)]/40"
            : "text-[var(--color-muted)] border-[var(--color-border)] hover:border-[var(--color-status-red)]",
        ].join(" ")}
      >
        <AlertOctagon size={iconSize} />
        <span className={compact ? "hidden xl:inline" : ""}>Escalate</span>
      </button>
    </div>
  );
}
