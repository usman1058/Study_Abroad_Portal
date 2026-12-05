import { redirect } from "next/navigation";
import Link from "next/link";
import { currentUser } from "@/lib/session";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import { profileCompleteness } from "@/lib/queries";
import { ProgramsFilter } from "@/components/programs-filter";
import { BulkExportList, type BulkGroup } from "@/components/bulk-export-list";
import { Card, CardContent } from "@/components/ui/card";
import { Pagination } from "@/components/pagination";
import { shortlistStudents } from "@/lib/shortlist-students";
import { getWorkingCountries } from "@/lib/working-countries";

export const metadata = { title: "Programs" };

const PAGE_SIZES = [6, 12, 24, 48] as const;
const sorting = { name: [{ name: "asc" }, { id: "asc" }], tuition: [{ tuitionFee: "asc" }, { id: "asc" }], newest: [{ createdAt: "desc" }, { id: "asc" }] } as const;

type SearchParams = Promise<{ q?: string; country?: string; city?: string; universityId?: string; page?: string; perPage?: string; level?: string; sort?: string }>;

export default async function ProgramsPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await currentUser();
  if (!user) redirect("/");

  const { q: rawQ = "", country = "", city = "", universityId: requestedUniversityId = "", page: rawPage = "1", perPage: rawPerPage = "12", level = "", sort: rawSort = "" } = await searchParams;
  const q = typeof rawQ === "string" ? rawQ.trim().slice(0, 200) : "";
  const sort = rawSort === "tuition" || rawSort === "newest" ? rawSort : "name";
  const PAGE_SIZE = PAGE_SIZES.includes(Number(rawPerPage) as (typeof PAGE_SIZES)[number]) ? Number(rawPerPage) : 12;
  const requestedPage = Math.max(1, Number.parseInt(rawPage, 10) || 1);

  // Country and city both constrain the same relation, so they must be merged
  // into one `university` filter instead of overwriting each other.
  const universityWhere = {
    isActive: true,
    ...(country ? { country } : {}),
    ...(city ? { city } : {}),
  };
  const [universities, countries] = await Promise.all([prisma.university.findMany({
    where: { isActive: true },
    orderBy: [{ country: "asc" }, { name: "asc" }],
    include: { _count: { select: { programs: true } } },
  }), getWorkingCountries()]);
  const selectedUniversity = universities.find((u) => u.id === requestedUniversityId) ?? null;
  const universityId = selectedUniversity?.id ?? "";
  const where: Prisma.ProgramWhereInput = {
    ...(q
      ? { OR: [{ name: { contains: q, mode: "insensitive" as const } }, { field: { contains: q, mode: "insensitive" as const } }] }
      : {}),
    ...(universityId ? { universityId } : {}),
    ...(typeof level === "string" && level ? { level: { equals: level, mode: "insensitive" } } : {}),
    university: universityWhere,
  };

  const [total, availableLevels] = await Promise.all([
    prisma.program.count({ where }),
    prisma.program.findMany({ where: { university: { isActive: true } }, distinct: ["level"], select: { level: true }, orderBy: { level: "asc" } }),
  ]);
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(requestedPage, pageCount);

  const programs = await prisma.program.findMany({
    where,
    include: { university: true },
    orderBy: sorting[sort].map((item) => ({ ...item })),
    skip: (page - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
  });

  const cities = [...new Set(universities.map((u) => u.city).filter((c): c is string => !!c))].sort();

  const groups = new Map<string, { university: typeof universities[number]; programs: typeof programs }>();
  const universityById = new Map(universities.map((university) => [university.id, university]));
  for (const program of programs) {
    const university = universityById.get(program.universityId);
    if (!university) continue;
    const group = groups.get(university.id) ?? { university, programs: [] };
    group.programs.push(program);
    groups.set(university.id, group);
  }
  const grouped = [...groups.values()];
  const query = { q, country, city, universityId, level, sort: sort === "name" ? "" : sort, perPage: String(PAGE_SIZE) };

  const students = await shortlistStudents(user);
  const isStudent = user.role === "STUDENT";
  const shortlistedPrograms = isStudent && programs.length > 0 ? await prisma.shortlistItem.findMany({
    where: { shortlist: { studentId: user.id }, programId: { in: programs.map(({ id }) => id) } },
    select: { programId: true },
  }) : [];
  const isSuperAdmin = user.role === "SUPER_ADMIN";
  const canViewAnalytics = isSuperAdmin || user.role === "MANAGER";
  const me = isStudent
    ? await prisma.user.findUnique({
        where: { id: user.id },
        select: {
          phone: true,
          country: true,
          gender: true,
          birthday: true,
          passportNumber: true,
          countryOfResidence: true,
          nationality: true,
          cityOfResidence: true,
          address: true,
          motherName: true,
          fatherName: true,
        },
      })
    : null;
  const profileReady = Boolean(me && profileCompleteness(me as unknown as Parameters<typeof profileCompleteness>[0]) >= 80);

  const universityOptions = universities.map((u) => ({ id: u.id, name: u.name, country: u.country }));

  const bulkGroups: BulkGroup[] = grouped.map(({ university, programs: uniPrograms }) => ({
    universityId: university.id,
    universityName: university.name,
    city: university.city ?? "—",
    country: university.country,
    totalPrograms: university._count.programs,
    programs: uniPrograms.map((p) => ({
      id: p.id,
      slug: p.slug,
      name: p.name,
      level: p.level,
      field: p.field,
      tuitionFee: Number(p.tuitionFee),
      nextIntake:
        p.intakeDates
          .map((d) => new Date(d))
          .filter((d) => d.getTime() > Date.now())
          .sort((a, b) => a.getTime() - b.getTime())[0]?.toISOString() ?? null,
      detail: {
        id: p.id,
        slug: p.slug,
        universityId: p.universityId,
        name: p.name,
        level: p.level,
        field: p.field,
        location: p.location,
        tuitionFee: Number(p.tuitionFee),
        applicationFee: p.applicationFee == null ? null : Number(p.applicationFee),
        visaApplicationFee: p.visaApplicationFee == null ? null : Number(p.visaApplicationFee),
        otherCharges: p.otherCharges == null ? null : Number(p.otherCharges),
        intakeDates: p.intakeDates.map((date) => new Date(date).toISOString()),
        requiredDocuments: p.requiredDocuments,
        minGpa: p.minGpa,
        visaRequired: p.visaRequired,
        commissionRate: Number(p.commissionRate),
        tags: p.tags,
        offerTurnaroundDays: p.offerTurnaroundDays,
        collegeRank: p.collegeRank,
        eligibilityCriteria: p.eligibilityCriteria,
        courseDurationMonths: p.courseDurationMonths,
        universityLogoUrl: p.universityLogoUrl,
        university: p.university
          ? {
              id: p.university.id,
              name: p.university.name,
              country: p.university.country,
              city: p.university.city,
              logoUrl: p.university.logoUrl,
            }
          : null,
      },
    })),
  }));

  return (
    <div className="space-y-6">
      <div data-student-page-heading className="flex flex-wrap items-start justify-between gap-3">
        <div><h1 className="text-2xl font-bold">Programs</h1>
        <p className="text-sm text-ink-muted">
          Find programs by course name or subject. Narrow results by destination, university or level.
          {isStudent
            ? " Use the star to save a program, or select several to save or download together."
            : " Tick programs to download their details together in one PDF."}
        </p>
        <p className="mt-1 text-sm text-ink-muted" aria-live="polite">
          {total === 0 ? "No programs match your filters." : total + (total === 1 ? " program" : " programs") + " found"}
        </p></div>
        {isStudent && <Link href="/my-shortlist" className="portal-secondary">Open my shortlist</Link>}
        {isSuperAdmin && <div className="flex flex-wrap items-center gap-2"><Link href="/universities" className="inline-flex min-h-10 items-center rounded-lg border border-line-strong bg-white px-3 text-sm font-semibold text-ink hover:bg-canvas-subtle dark:border-navy-700 dark:bg-navy-900 dark:text-slate-100">Manage universities</Link><Link href="/programs/new" className="inline-flex min-h-10 items-center rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white shadow-sm hover:bg-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2">+ Add program</Link></div>}
      </div>

      <ProgramsFilter
        levels={availableLevels.map(({ level }) => level)}
        countries={countries.map((c) => ({ value: c, label: c }))}
        cities={cities.map((c) => ({ value: c, label: c }))}
        universities={universities.map((u) => ({ value: u.id, label: `${u.name} · ${u.country}` }))}
      />

      {total > PAGE_SIZE && <Pagination page={page} pageCount={pageCount} total={total} pageSize={PAGE_SIZE} basePath="/programs" query={query} label="Program pages" numbered />}

      {grouped.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-ink-muted">
            <p>No programs match your filters.</p>
            {isStudent && <Link href="/programs" className="portal-secondary mt-3">Clear filters</Link>}
          </CardContent>
        </Card>
      ) : (
        <BulkExportList
          flat
          groups={[{ universityId: "results", universityName: "Programs", city: "", country: "", totalPrograms: total, programs: bulkGroups.flatMap((group) => group.programs).sort((left, right) => programs.findIndex(({ id }) => id === left.id) - programs.findIndex(({ id }) => id === right.id)) }]}
          students={students}
          viewer={isStudent ? "student" : "staff"}
          shortlistedProgramIds={shortlistedPrograms.map(({ programId }) => programId)}
          profileReady={profileReady}
          canManage={isSuperAdmin}
          canViewAnalytics={canViewAnalytics}
          universities={universityOptions}
        />
      )}

      {total > PAGE_SIZE && (
        <Pagination
          page={page}
          pageCount={pageCount}
          total={total}
          pageSize={PAGE_SIZE}
          basePath="/programs"
          query={query}
          numbered
          label="Program pages (continued)"
        />
      )}
    </div>
  );
}
