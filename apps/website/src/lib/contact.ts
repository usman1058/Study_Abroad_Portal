import { z } from "zod";

export const messageLimit = 1000;
const optionalDetails = z.string().trim().max(120, "Use 120 characters or fewer.").nullish();

export const enquirySchema = z.object({
  name: z.string({ error: "Enter your name." }).trim().min(1, "Enter your name.").max(120, "Use 120 characters or fewer."),
  email: z.string({ error: "Enter your email address." }).trim().max(254).pipe(z.email("Enter a valid email address.")),
  phone: z.string({ error: "Enter your phone number." }).trim().max(30, "Use 30 characters or fewer.").refine((value) => value.replace(/\D/g, "").length >= 6, "Enter a phone number with at least six digits."),
  notes: z.string({ error: "Tell us what you need help with." }).trim().min(1, "Tell us what you need help with.").max(messageLimit, "Use 1,000 characters or fewer."),
  countryOfInterest: optionalDetails,
  courseOfInterest: optionalDetails,
  website: z.string().max(200).optional(),
  submissionId: z.uuid().optional(),
});

export type ContactField = Exclude<keyof z.infer<typeof enquirySchema>, "website" | "submissionId">;
export type ContactErrors = Partial<Record<ContactField, string>>;

export function enquiryFieldErrors(error: z.ZodError<z.infer<typeof enquirySchema>>): ContactErrors {
  const all = z.flattenError(error).fieldErrors;
  return {
    name: all.name?.[0],
    email: all.email?.[0],
    phone: all.phone?.[0],
    notes: all.notes?.[0],
    countryOfInterest: all.countryOfInterest?.[0],
    courseOfInterest: all.courseOfInterest?.[0],
  };
}
