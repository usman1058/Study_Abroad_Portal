import type { ApplicationStage } from "@/generated/prisma/client";

export const DOC_GATED_APPLICATION_STAGES: ApplicationStage[] = ["OFFER", "DEPOSIT_PAID", "VISA", "ENROLLED"];

export function isStartingApplication(before: ApplicationStage, after: ApplicationStage) {
  return before === "SUBMITTED" && after === "UNDER_REVIEW";
}

export const APPLICATION_PHASES = [
  { stage: "DRAFT", label: "Draft", description: "Complete your application and submit it." },
  { stage: "SUBMITTED", label: "Submitted", description: "Your application is received. Our team checks your documents." },
  { stage: "UNDER_REVIEW", label: "Processing", description: "Our team is reviewing and processing your application." },
  { stage: "OFFER", label: "Offer", description: "Review your offer and follow the instructions from your advisor." },
  { stage: "DEPOSIT_PAID", label: "Deposit paid", description: "Your deposit has been recorded." },
  { stage: "VISA", label: "Visa", description: "Follow your advisor’s instructions for the visa stage." },
  { stage: "ENROLLED", label: "Enrolled", description: "Your enrollment has been recorded." },
] as const;

export function studentApplicationStageLabel(stage: ApplicationStage) {
  return APPLICATION_PHASES.find((phase) => phase.stage === stage)?.label
    ?? (stage === "WITHDRAWN" ? "Withdrawn" : "Rejected");
}

export const APPLICATION_STAGE_TRANSITIONS: Record<ApplicationStage, ApplicationStage[]> = {
  DRAFT: ["SUBMITTED", "WITHDRAWN"],
  SUBMITTED: ["UNDER_REVIEW", "REJECTED", "WITHDRAWN"],
  UNDER_REVIEW: ["OFFER", "REJECTED", "WITHDRAWN"],
  OFFER: ["DEPOSIT_PAID", "REJECTED", "WITHDRAWN"],
  DEPOSIT_PAID: ["VISA", "WITHDRAWN"],
  VISA: ["ENROLLED", "REJECTED", "WITHDRAWN"],
  ENROLLED: [],
  REJECTED: [],
  WITHDRAWN: [],
};

type DocumentForGate = { type: string; status: string };

function documentMatchesRequirement(type: string, requirement: string): boolean {
  const normalized = requirement.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const aliases: Record<string, string[]> = {
    PASSPORT: ["passport"],
    DIPLOMA: ["diploma", "degree", "certificate"],
    TRANSCRIPT: ["transcript", "academic record"],
    SOP: ["sop", "statement of purpose", "personal statement"],
    IELTS: ["ielts", "english test", "english language"],
    FINANCIAL: ["financial", "bank statement"],
    RECOMMENDATION: ["recommendation", "reference"],
    OTHER: [],
  };
  return aliases[type]?.some((alias) => normalized.includes(alias)) ?? false;
}

/** Matches the exact document gate enforced by the API. */
export function hasVerifiedRequiredDocuments(documents: DocumentForGate[], requiredDocuments: string[]): boolean {
  return (
    documents.length > 0 &&
    documents.every((document) => document.status === "VERIFIED") &&
    requiredDocuments.every((requirement) => documents.some((document) => documentMatchesRequirement(document.type, requirement)))
  );
}
