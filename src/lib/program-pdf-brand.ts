import { prisma } from "@/lib/db";
import { fullName } from "@/lib/utils";
import type { PdfAgencyBrand } from "@/lib/pdf";

export async function programPdfBrand(user: { id: string; role: string }): Promise<PdfAgencyBrand | undefined> {
  if (user.role !== "AGENCY" && user.role !== "COUNSELOR") return undefined;
  const contact = { companyName: true, companyLogo: true, phone: true, licenseNumber: true, firstName: true, lastName: true } as const;
  const profile = await prisma.user.findUnique({ where: { id: user.id }, select: { ...contact, createdBy: { select: { ...contact, role: true } } } });
  if (!profile) return undefined;
  const agency = profile.createdBy?.role === "AGENCY" ? profile.createdBy : undefined;
  const owner = profile.companyName || !agency ? profile : agency;
  return {
    name: owner.companyName || fullName(owner),
    phone: owner.phone || undefined,
    registration: owner.licenseNumber || undefined,
    logo: profile.companyLogo || owner.companyLogo || undefined,
  };
}
