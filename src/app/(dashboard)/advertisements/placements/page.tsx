import { redirect } from "next/navigation";
import Link from "next/link";
import { currentUser } from "@/lib/session";
import { getAllAdPlacements } from "@/lib/ad-placements";
import { AdPlacementManager } from "@/components/ad-placement-manager";

export const metadata = { title: "Website ad placements" };

export default async function WebsiteAdPlacementsPage() {
  const user = await currentUser();
  if (!user || user.role !== "SUPER_ADMIN") redirect("/home");
  const placements = await getAllAdPlacements();
  return <div className="space-y-6"><div><Link href="/advertisements" className="text-sm font-semibold text-blue-700 hover:underline">← Back to advertisements</Link><h1 className="mt-3 text-2xl font-bold tracking-tight">Website ads</h1><p className="mt-1 text-sm text-ink-muted">Choose where ads appear on your public website and paste in your ad code.</p></div><AdPlacementManager initial={placements} /></div>;
}
