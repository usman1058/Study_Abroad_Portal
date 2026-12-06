import { Check } from "lucide-react";
import type { ApplicationStage } from "@/generated/prisma/client";
import { APPLICATION_PHASES, studentApplicationStageLabel } from "@/lib/application-stages";

export function ApplicationProgress({ stage, visaStage }: { stage: ApplicationStage; visaStage?: string | null }) {
  const current = APPLICATION_PHASES.findIndex((phase) => phase.stage === stage);
  if (current < 0) {
    return <div className="rounded-xl border border-line bg-canvas p-4">
      <p className="font-semibold">{studentApplicationStageLabel(stage)}</p>
      <p className="mt-1 text-sm text-ink-muted">This application is closed. Its dates and documents are still available below.</p>
    </div>;
  }

  return <ol className="space-y-3">
    {APPLICATION_PHASES.map((phase, index) => {
      const active = index === current;
      const complete = index < current;
      return <li key={phase.stage} aria-current={active ? "step" : undefined} className={`flex items-start gap-3 rounded-xl border p-3 ${active ? "border-brand-400 bg-brand-50 dark:bg-brand-900/30" : "border-line"}`}>
        <span aria-hidden="true" className={`grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold ${active || complete ? "bg-brand-700 text-white" : "bg-canvas-subtle text-ink-muted"}`}>{complete ? <Check className="size-4" /> : index + 1}</span>
        <div className="min-w-0">
          <p className="text-sm font-semibold">{phase.label} <span className="font-normal text-ink-muted">· {active ? "Current phase" : complete ? "Complete" : "Upcoming"}</span></p>
          {active && <p className="mt-1 text-sm text-ink-muted">{phase.description}</p>}
          {active && phase.stage === "VISA" && visaStage && <p className="mt-1 text-sm font-medium">{visaStage.replaceAll("_", " ").toLowerCase()}</p>}
        </div>
      </li>;
    })}
  </ol>;
}
