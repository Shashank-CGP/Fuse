export function SentimentBar({
  positive,
  neutral,
  negative,
  height = 6,
  className = "",
}: {
  positive: number;
  neutral: number;
  negative: number;
  height?: number;
  className?: string;
}) {
  return (
    <div
      className={`w-full overflow-hidden rounded-full bg-slate-100 flex ${className}`}
      style={{ height }}
    >
      {positive > 0 && (
        <span
          className="block bg-[var(--color-status-green)]"
          style={{ width: `${positive}%` }}
        />
      )}
      {neutral > 0 && (
        <span
          className="block bg-[var(--color-status-amber)]"
          style={{ width: `${neutral}%` }}
        />
      )}
      {negative > 0 && (
        <span
          className="block bg-[var(--color-status-red)]"
          style={{ width: `${negative}%` }}
        />
      )}
    </div>
  );
}
