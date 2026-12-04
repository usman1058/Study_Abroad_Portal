import { prisma } from "@/lib/db";

export async function ApplicationEntryContext({ programId }: { programId?: string }) {
  if (!programId) return null;
  const program = await prisma.program.findFirst({
    where: { id: programId, university: { isActive: true } },
    select: { name: true, university: { select: { name: true } } },
  }).catch(() => null);
  return <div className="mb-5 rounded-lg border border-line bg-canvas-subtle p-3 text-sm dark:border-navy-700 dark:bg-navy-800">
    {program ? <>
      <p className="font-semibold">Applying for {program.name}</p>
      <p className="text-ink-muted">{program.university.name}</p>
    </> : <p className="text-ink-muted">You can review your program selection after signing in.</p>}
  </div>;
}
