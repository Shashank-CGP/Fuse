import { redirect } from "next/navigation";

export default function RootPage() {
  redirect("/credit-queue?view=baskets");
}
