import type { ReactNode } from "react";

type Tone = "blue" | "green" | "amber" | "red" | "neutral" | "navy";

const toneClass: Record<Tone, string> = {
  blue: "bg-[var(--color-crown-blue-50)] text-[var(--color-crown-blue)] border-[var(--color-crown-blue)]/20",
  green: "bg-[var(--color-status-green-50)] text-[var(--color-status-green)] border-[var(--color-status-green)]/20",
  amber: "bg-[var(--color-status-amber-50)] text-[var(--color-status-amber)] border-[var(--color-status-amber)]/20",
  red: "bg-[var(--color-status-red-50)] text-[var(--color-status-red)] border-[var(--color-status-red)]/20",
  neutral: "bg-slate-100 text-slate-600 border-slate-200",
  navy: "bg-[var(--color-crown-navy)]/10 text-[var(--color-crown-navy)] border-[var(--color-crown-navy)]/20",
};

export function Pill({
  children,
  tone = "neutral",
  className = "",
}: {
  children: ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide rounded-full border ${toneClass[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
