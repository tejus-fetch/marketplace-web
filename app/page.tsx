import { redirect } from "next/navigation";
import { getMarketplaceAgentProfileUrl } from "@/lib/site-config";

export const dynamic = "force-dynamic";

export default function HomePage() {
  redirect(getMarketplaceAgentProfileUrl());
}
