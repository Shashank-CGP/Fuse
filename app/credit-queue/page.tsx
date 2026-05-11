import { Suspense } from "react";
import { CreditQueue } from "./CreditQueue";

export default function CreditQueuePage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-[1500px] px-6 py-8 text-sm text-[var(--color-muted)]">Loading queue…</div>}>
      <CreditQueue />
    </Suspense>
  );
}
