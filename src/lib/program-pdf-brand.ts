import { prisma } from "@/lib/db";
import { fullName } from "@/lib/utils";
import type { PdfAgencyBrand } from "@/lib/pdf";

export async function programPdfBrand(user: { id: string; role: string }): Promise<PdfAgencyBrand | undefined> {
  if (!["AGENCY", "MANAGER", "COUNSELOR"].includes(user.role)) return undefined;
  const contact = { companyName: true, companyLogo: true, phone: true, licenseNumber: true, country: true, firstName: true, lastName: true } as const;
  const profile = await prisma.user.findUnique({ where: { id: user.id }, select: { ...contact, agencyOwner: { select: { ...contact, role: true } } } });
  if (!profile) return undefined;
  const owner = user.role === "COUNSELOR" && profile.agencyOwner && ["AGENCY", "MANAGER"].includes(profile.agencyOwner.role)
    ? profile.agencyOwner : profile;
  return {
    name: owner.companyName?.trim() || fullName(owner),
    phone: owner.phone?.trim() || undefined,
    registration: owner.licenseNumber?.trim() || undefined,
    country: owner.country?.trim() || undefined,
    logo: owner.companyLogo && /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/.test(owner.companyLogo) ? owner.companyLogo : undefined,
  };
}
