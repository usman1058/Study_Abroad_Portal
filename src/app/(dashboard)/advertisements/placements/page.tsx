import { redirect } from "next/navigation";
import Link from "next/link";
import { currentUser } from "@/lib/session";
import { getWebsiteAdPlacements } from "@/lib/ad-placements";
import { AdPlacementManager } from "@/components/ad-placement-manager";

export const metadata = { title: "Website ad placements" };

export default async function WebsiteAdPlacementsPage() {
  const user = await currentUser();
  if (!user || user.role !== "SUPER_ADMIN") redirect("/home");
  const { configs: placements, units } = await getWebsiteAdPlacements();
  return <div className="space-y-6"><div data-admin-page-heading><Link href="/advertisements" className="text-sm font-semibold text-blue-700 hover:underline">← Back to advertisements</Link><h1 className="mt-3 text-2xl font-bold tracking-tight">Website ads</h1><p className="mt-1 text-sm text-ink-muted">Public catalog slots can use compatible active banners from the library. Save a placement to choose its units or turn it off.</p></div><AdPlacementManager initial={placements} units={units} /></div>;
}
