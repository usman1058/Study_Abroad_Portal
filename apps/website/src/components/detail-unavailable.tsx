import Link from "next/link";

export function DetailUnavailable({ subject, backHref, backLabel }: { subject: string; backHref: string; backLabel: string }) {
  return (
    <section className="section-space">
      <div className="site-container">
        <h1 className="page-title">We can’t load this {subject} right now</h1>
        <p className="mt-4 max-w-prose text-muted">Please try again shortly. You can also go back to the list or ask an advisor for help.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link className="btn-primary" href={backHref}>{backLabel}</Link>
          <Link className="btn-secondary" href="/contact">Contact an advisor</Link>
        </div>
      </div>
    </section>
  );
}
