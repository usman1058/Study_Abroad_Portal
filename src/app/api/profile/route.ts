import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { ok, fail, requireUser, serverError } from "@/lib/api";
import { optionalText } from "@/lib/validation";
import { parsePassportExpiry } from "@/lib/passport-expiry";
import { CURRENCIES } from "@/lib/constants";

const birthdayField = z
  .string()
  .max(32)
  .optional()
  .nullable()
  .refine((value) => {
    if (!value) return true;
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return false;
    const endOfToday = new Date();
    endOfToday.setHours(23, 59, 59, 999);
    return date <= endOfToday;
  }, "Enter a valid birth date that is not in the future");

const profileSchema = z.object({
  userTitle: optionalText(10),
  firstName: z.string().trim().min(1, "First name is required").max(80).optional(),
  lastName: z.string().trim().min(1, "Last name is required").max(80).optional(),
  gender: z.preprocess((value) => (value === "" ? null : value), z.enum(["male", "female", "other"]).nullable()).optional(),
  phone: optionalText(30),
  country: optionalText(80),
  passportNumber: optionalText(20),
  birthday: birthdayField,
  passportExpiry: z.string().refine((value) => !value || !!parsePassportExpiry(value), "Enter a valid passport expiry date").nullable().optional(),
  countryOfResidence: optionalText(80),
  nationality: optionalText(80),
  cityOfResidence: optionalText(100),
  address: optionalText(300),
  motherName: optionalText(80),
  fatherName: optionalText(80),
  preferredCurrency: z.enum(CURRENCIES).optional(),
  companyName: optionalText(160),
  companyLogo: z.string().max(349552).refine((value) => {
    if (!value) return true;
    const match = /^data:image\/(png|jpeg);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
    if (!match) return false;
    const bytes = Buffer.from(match[2], "base64");
    return bytes.length <= 256 * 1024 && (match[1] === "png" ? bytes.subarray(0, 8).toString("hex") === "89504e470d0a1a0a" : bytes.subarray(0, 3).toString("hex") === "ffd8ff");
  }, "Choose a PNG or JPG logo no larger than 256 KB").optional(),
  licenseNumber: optionalText(60),
  educationHistory: z
    .array(
      z.object({
        level: z.string().trim().min(1).max(120),
        institution: z.string().trim().min(1).max(160),
        fieldOfStudy: z.string().trim().max(160).optional(),
        startYear: z.string().trim().max(9).optional(),
        endYear: z.string().trim().max(9).optional(),
        grade: z.string().trim().max(60).optional(),
      })
    )
    .max(20)
    .optional()
    .nullable(),
});

export async function PUT(req: NextRequest) {
  try {
    const { error, user } = await requireUser();
    if (error) return error;

    const body = await req.json();
    const parsed = profileSchema.safeParse(body);
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Invalid input", 422);

    const data = parsed.data;

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: {
        ...(data.userTitle !== undefined ? { userTitle: data.userTitle } : {}),
        ...(data.firstName !== undefined ? { firstName: data.firstName } : {}),
        ...(data.lastName !== undefined ? { lastName: data.lastName } : {}),
        ...(data.gender !== undefined ? { gender: data.gender } : {}),
        ...(data.phone !== undefined ? { phone: data.phone } : {}),
        ...(data.country !== undefined ? { country: data.country } : {}),
        ...(data.passportNumber !== undefined ? { passportNumber: data.passportNumber } : {}),
        ...(data.passportExpiry !== undefined ? { passportExpiry: data.passportExpiry ? parsePassportExpiry(data.passportExpiry) : null } : {}),
        ...(data.birthday !== undefined ? { birthday: data.birthday ? new Date(data.birthday) : null } : {}),
        ...(data.countryOfResidence !== undefined ? { countryOfResidence: data.countryOfResidence } : {}),
        ...(data.nationality !== undefined ? { nationality: data.nationality } : {}),
        ...(data.cityOfResidence !== undefined ? { cityOfResidence: data.cityOfResidence } : {}),
        ...(data.address !== undefined ? { address: data.address } : {}),
        ...(data.motherName !== undefined ? { motherName: data.motherName } : {}),
        ...(data.fatherName !== undefined ? { fatherName: data.fatherName } : {}),
        ...(data.preferredCurrency !== undefined ? { preferredCurrency: data.preferredCurrency } : {}),
        ...(data.companyName !== undefined ? { companyName: data.companyName } : {}),
        ...(data.companyLogo !== undefined && ["AGENCY", "MANAGER", "COUNSELOR"].includes(user.role) ? { companyLogo: data.companyLogo || null } : {}),
        ...(data.licenseNumber !== undefined ? { licenseNumber: data.licenseNumber } : {}),
        ...(data.educationHistory !== undefined
          ? { educationHistory: data.educationHistory ?? [] }
          : {}),
      },
      select: { id: true },
    });

    return ok({ id: updated.id });
  } catch (e) {
    return serverError(e);
  }
}
