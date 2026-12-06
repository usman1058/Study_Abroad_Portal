import { redirect } from "next/navigation";
import { AdvertisementsClient } from "@/components/advertisements-client";
import { prisma } from "@/lib/db";
import { currentUser } from "@/lib/session";
import Link from "next/link";

export const metadata = { title: "Advertisements" };

export default async function AdvertisementsPage() {
  const user = await currentUser();
  if (!user || user.role !== "SUPER_ADMIN") redirect("/home");

  const advertisements = await prisma.dashboardAdvertisement.findMany({
    select: {
      id: true,
      title: true,
      body: true,
      imageUrl: true,
      linkUrl: true,
      ctaLabel: true,
      active: true,
      targetRoles: true,
      sortOrder: true,
      startsAt: true,
      endsAt: true,
    },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
  });

  return (
    <div className="space-y-6">
      <div data-admin-page-heading>
        <h1 className="text-2xl font-bold tracking-tight">Advertisement management</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Create announcements, offers, and deadlines for student and partner dashboards. Choose the Student audience to feature a campaign on the student homepage.
        </p>
      </div>
      <div className="flex flex-wrap gap-3"><Link href="/advertisements/units" className="inline-flex min-h-11 items-center rounded-lg border border-border bg-white px-4 text-sm font-semibold shadow-sm hover:bg-slate-50">Ad code library →</Link><Link href="/advertisements/placements" className="inline-flex min-h-11 items-center rounded-lg bg-brand-700 px-4 text-sm font-semibold text-white shadow-sm hover:bg-brand-800">Page placements →</Link></div>
      <AdvertisementsClient initialAds={advertisements} />
    </div>
  );
}
