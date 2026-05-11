import { Suspense } from "react";
import { CustomerSummary } from "./CustomerSummary";

export default async function CustomerPage({
  params,
}: {
  params: Promise<{ id: string; customerId: string }>;
}) {
  const { id, customerId } = await params;
  return (
    <Suspense fallback={<div className="mx-auto max-w-[1500px] px-6 py-8 text-sm text-[var(--color-muted)]">Loading…</div>}>
      <CustomerSummary basketId={id} customerId={customerId} />
    </Suspense>
  );
}
