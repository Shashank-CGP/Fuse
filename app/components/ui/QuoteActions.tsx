"use client";

import type { QuoteState } from "@/app/data/types";
import { Smile, Meh, Frown, ShieldAlert, AlertOctagon } from "lucide-react";

type Variant = "compact" | "header";

const DECISION_OPTIONS: Array<{
  state: QuoteState;
  label: string;
  Icon: typeof Smile;
  activeBg: string;
  activeText: string;
  hoverBorder: string;
}> = [
  {
    state: "happy",
    label: "Happy",
    Icon: Smile,
    activeBg: "bg-[var(--color-status-green-50)]",
    activeText: "text-[var(--color-status-green)]",
    hoverBorder: "hover:border-[var(--color-status-green)]",
  },
  {
    state: "neutral",
    label: "Neutral",
    Icon: Meh,
    activeBg: "bg-[var(--color-status-amber-50)]",
    activeText: "text-[var(--color-status-amber)]",
    hoverBorder: "hover:border-[var(--color-status-amber)]",
  },
  {
    state: "unhappy",
    label: "Unhappy",
    Icon: Frown,
    activeBg: "bg-[var(--color-status-red-50)]",
    activeText: "text-[var(--color-status-red)]",
    hoverBorder: "hover:border-[var(--color-status-red)]",
  },
];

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

  return (
    <div className="inline-flex items-center gap-1.5">
      {/* Tri-state decision picker */}
      <div className="inline-flex items-center rounded-md border border-[var(--color-border)] overflow-hidden">
        {DECISION_OPTIONS.map((opt, i) => {
          const active = state === opt.state;
          return (
            <button
              key={opt.state}
              type="button"
              onClick={() => onChange(opt.state)}
              title={`Mark quote ${opt.label}`}
              className={[
                sizeBase,
                "inline-flex items-center gap-1 font-medium transition border-l border-[var(--color-border)] first:border-l-0",
                active
                  ? `${opt.activeBg} ${opt.activeText}`
                  : `text-[var(--color-muted)] hover:bg-slate-50 ${opt.hoverBorder}`,
              ].join(" ")}
            >
              <opt.Icon size={iconSize} />
              <span className={compact ? "hidden xl:inline" : ""}>{opt.label}</span>
            </button>
          );
        })}
      </div>

      {/* Workflow actions (separate from the decision) */}
      <button
        type="button"
        onClick={() => onChange("insurance_pending")}
        title="Mark Insurance Pending"
        className={[
          sizeBase,
          "rounded-md border inline-flex items-center gap-1 font-medium transition",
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
          sizeBase,
          "rounded-md border inline-flex items-center gap-1 font-medium transition",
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
