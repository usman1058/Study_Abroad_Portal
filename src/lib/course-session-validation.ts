import { z } from "zod";
import { emptyToNull, httpUrl, requiredName } from "@/lib/validation";

export const sessionSchema = z.object({
  title: requiredName(120),
  startsAt: z.string().datetime(),
  endsAt: z.string().datetime(),
  timeZone: requiredName(80).refine((value) => {
    try {
      new Intl.DateTimeFormat("en", { timeZone: value });
      return true;
    } catch {
      return false;
    }
  }, "Enter a valid time zone, such as Asia/Kuala_Lumpur"),
  meetingLink: emptyToNull(httpUrl()),
}).superRefine((session, context) => {
  const start = Date.parse(session.startsAt);
  const end = Date.parse(session.endsAt);
  if (end <= start) context.addIssue({ code: "custom", path: ["endsAt"], message: "End time must be after start time" });
  if (end - start > 12 * 60 * 60 * 1000) context.addIssue({ code: "custom", path: ["endsAt"], message: "A class session cannot be longer than 12 hours" });
});
