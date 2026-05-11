import { Construction } from "lucide-react";

export function ComingSoon({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="mx-auto max-w-[1500px] px-6 py-16">
      <div className="bg-white border border-[var(--color-border)] rounded-lg p-12 grid place-items-center text-center">
        <span className="h-14 w-14 rounded-full bg-[var(--color-crown-blue-50)] text-[var(--color-crown-blue)] grid place-items-center mb-4">
          <Construction size={26} />
        </span>
        <h1 className="text-2xl font-semibold text-[var(--color-crown-navy)]">{title}</h1>
        {subtitle && (
          <p className="text-sm text-[var(--color-muted)] max-w-md mt-2">{subtitle}</p>
        )}
        <p className="mt-6 text-xs uppercase tracking-[0.2em] text-[var(--color-muted)]">
          Coming soon
        </p>
      </div>
    </div>
  );
}
