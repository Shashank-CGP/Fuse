import { BasketSummary } from "./BasketSummary";

export default async function BasketPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <BasketSummary basketId={id} />;
}
