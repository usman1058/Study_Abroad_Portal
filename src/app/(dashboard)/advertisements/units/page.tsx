import Link from "next/link";
import { redirect } from "next/navigation";
import { AdUnitLibrary } from "@/components/ad-unit-library";
import { currentUser } from "@/lib/session";
import { getAllAdUnits } from "@/lib/ad-placements";

export const metadata = { title: "Ad code library" };

export default async function AdUnitsPage() {
  const user = await currentUser();
  if (!user || user.role !== "SUPER_ADMIN") redirect("/home");
  const units = await getAllAdUnits();
  return <div className="space-y-6">
    <div data-admin-page-heading><Link href="/advertisements" className="text-sm font-semibold text-blue-700 hover:underline">← Back to advertisements</Link><h1 className="mt-3 text-2xl font-bold tracking-tight">Ad code library</h1><p className="mt-1 text-sm text-ink-muted">Save and organize your Adsterra codes by format and banner size.</p></div>
    <nav aria-label="Website ad settings" className="flex flex-wrap gap-2 border-b border-slate-200 pb-3"><span aria-current="page" className="rounded-lg bg-blue-50 px-4 py-2 text-sm font-bold text-blue-800">Ad code library</span><Link href="/advertisements/placements" className="rounded-lg px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100">Page placements</Link></nav>
    <AdUnitLibrary initial={units} />
  </div>;
}
