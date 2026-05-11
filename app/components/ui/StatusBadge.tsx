import type { QuoteState, AlgorithmDecision, Sentiment } from "@/app/data/types";
import { Pill } from "./Pill";

export function QuoteStateBadge({ state }: { state: QuoteState }) {
  const map: Record<QuoteState, { tone: "blue" | "amber" | "green" | "red"; label: string }> = {
    todo: { tone: "blue", label: "To Do" },
    happy: { tone: "green", label: "Happy" },
    neutral: { tone: "amber", label: "Neutral" },
    unhappy: { tone: "red", label: "Unhappy" },
    insurance_pending: { tone: "amber", label: "Insurance Pending" },
    escalated: { tone: "red", label: "Escalated" },
  };
  const v = map[state];
  return <Pill tone={v.tone}>{v.label}</Pill>;
}

export function AlgorithmBadge({
  decision,
  prior,
}: {
  decision: AlgorithmDecision;
  prior?: boolean;
}) {
  const map: Record<AlgorithmDecision, { tone: "green" | "red"; label: string }> = {
    pass: { tone: "green", label: "Pass" },
    fail: { tone: "red", label: "Fail" },
  };
  const v = map[decision];
  return (
    <span className="inline-flex items-center gap-1.5">
      <Pill tone={v.tone}>{v.label}</Pill>
      {prior && (
        <span className="text-[10px] uppercase tracking-wide text-[var(--color-muted)]">
          Prior decision
        </span>
      )}
    </span>
  );
}

export function SentimentBadge({
  sentiment,
  weight,
}: {
  sentiment: Sentiment;
  weight?: number;
}) {
  const map: Record<Sentiment, { tone: "green" | "amber" | "red"; label: string }> = {
    positive: { tone: "green", label: "Happy" },
    neutral: { tone: "amber", label: "Neutral" },
    negative: { tone: "red", label: "Unhappy" },
  };
  const v = map[sentiment];
  return (
    <span className="inline-flex items-center gap-1.5">
      <Pill tone={v.tone}>{v.label}</Pill>
      {weight !== undefined && (
        <span className="text-[11px] text-[var(--color-muted)]">{weight}%</span>
      )}
    </span>
  );
}
