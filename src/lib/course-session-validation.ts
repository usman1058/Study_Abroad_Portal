import { z } from "zod";
import { emptyToNull, httpUrl, requiredName } from "@/lib/validation";

const meetingLink = httpUrl().refine((value) => {
  if (value === null) return true;
  try {
    const url = new URL(value);
    return Boolean(url.hostname) && !url.username && !url.password;
  } catch {
    return false;
  }
}, "Enter a valid meeting URL without embedded credentials.");
export const sessionMeetingLinkSchema = z.object({
  meetingLink,
}).strict();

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
  meetingLink: emptyToNull(meetingLink).optional(),
}).superRefine((session, context) => {
  const start = Date.parse(session.startsAt);
  const end = Date.parse(session.endsAt);
  if (end <= start) context.addIssue({ code: "custom", path: ["endsAt"], message: "End time must be after start time" });
  if (end - start > 12 * 60 * 60 * 1000) context.addIssue({ code: "custom", path: ["endsAt"], message: "A class session cannot be longer than 12 hours" });
});
