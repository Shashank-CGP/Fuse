"use client";

import { ChevronDown } from "lucide-react";
import type { Sentiment } from "@/app/data/types";

const TONE: Record<Sentiment, { dot: string; bg: string; text: string; label: string }> = {
  positive: {
    dot: "bg-[var(--color-status-green)]",
    bg: "bg-[var(--color-status-green-50)] border-[var(--color-status-green)]/30",
    text: "text-[var(--color-status-green)]",
    label: "Happy",
  },
  neutral: {
    dot: "bg-[var(--color-status-amber)]",
    bg: "bg-[var(--color-status-amber-50)] border-[var(--color-status-amber)]/30",
    text: "text-[var(--color-status-amber)]",
    label: "Neutral",
  },
  negative: {
    dot: "bg-[var(--color-status-red)]",
    bg: "bg-[var(--color-status-red-50)] border-[var(--color-status-red)]/30",
    text: "text-[var(--color-status-red)]",
    label: "Unhappy",
  },
};

export function SentimentSelect({
  value,
  onChange,
  weight,
  disabled = false,
}: {
  value: Sentiment;
  onChange: (next: Sentiment) => void;
  weight?: number;
  disabled?: boolean;
}) {
  const t = TONE[value];
  return (
    <span className="inline-flex items-center gap-2">
      <span className={`relative inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border text-[11px] font-semibold uppercase tracking-wide ${t.bg} ${t.text}`}>
        <span className={`h-1.5 w-1.5 rounded-full ${t.dot}`} />
        {t.label}
        <ChevronDown size={12} className="opacity-70" />
        <select
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value as Sentiment)}
          aria-label="Update sentiment"
          className="absolute inset-0 opacity-0 cursor-pointer disabled:cursor-not-allowed"
        >
          <option value="positive">Happy</option>
          <option value="neutral">Neutral</option>
          <option value="negative">Unhappy</option>
        </select>
      </span>
      {weight !== undefined && (
        <span className="text-[11px] text-[var(--color-muted)] tabular-nums">{weight}%</span>
      )}
    </span>
  );
}
