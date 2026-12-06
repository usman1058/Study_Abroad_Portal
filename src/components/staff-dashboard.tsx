import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight, ArrowUpRight, BarChart3, ClipboardList, FileCheck2, GraduationCap, MessageSquare, Search, Star, Users, type LucideIcon } from "lucide-react";
import { APPLICATION_STAGES } from "@/lib/constants";
import { formatDate, fullName } from "@/lib/utils";
import type { ApplicationStage } from "@/generated/prisma/client";
import styles from "./staff-dashboard.module.css";

type ReviewCase = {
  id: string;
  submittedAt: Date | null;
  createdAt: Date;
  student: { firstName: string; lastName: string };
  program: { name: string };
};

type Consultant = {
  id: string;
  firstName: string;
  lastName: string;
  _count: { assignedStudents: number };
};

type Props = {
  role: "MANAGER" | "COUNSELOR";
  activeApplications: number;
  pendingDocuments: number;
  visaCases: number;
  studentCount: number;
  newStudents: number;
  stageCounts: ReadonlyMap<ApplicationStage, number>;
  reviewQueue: ReviewCase[];
  consultants: Consultant[];
  recentActivity: ReactNode;
  trend: ReactNode;
  announcements: ReactNode;
};

export function StaffDashboard(props: Props) {
  const manager = props.role === "MANAGER";
  const reviewCount = props.stageCounts.get("SUBMITTED") ?? 0;
  const studentsHref = "/users?role=STUDENT";
  const reviewHref = "/application?stage=SUBMITTED";
  const metrics = [
    { label: manager ? "Students across the team" : "My assigned students", value: props.studentCount, href: studentsHref, icon: Users, detail: `${props.newStudents} new in the last 7 days` },
    { label: "Applications in progress", value: props.activeApplications, href: "/application", icon: ClipboardList },
    { label: "Documents awaiting review", value: props.pendingDocuments, href: "/documents?docs=pending", icon: FileCheck2 },
    { label: "Visa-stage cases", value: props.visaCases, href: "/application?stage=VISA", icon: GraduationCap },
  ];
  const tools = manager
    ? [
        { label: "Consultant directory", href: "/users?role=COUNSELOR", icon: Users },
        { label: "View reports", href: "/reports", icon: BarChart3 },
        { label: "Open messages", href: "/messages", icon: MessageSquare },
      ]
    : [
        { label: "My students", href: studentsHref, icon: Users },
        { label: "Student shortlists", href: "/my-shortlist", icon: Star },
        { label: "Open messages", href: "/messages", icon: MessageSquare },
      ];

  return <div className={styles.dashboard}>
    <header className={styles.hero}>
      <div>
        <p className={styles.kicker}>{manager ? "Manager workspace" : "Consultant workspace"}</p>
        <h1>{manager ? "Admissions operations" : "My student caseload"}</h1>
        <p className={styles.intro}>{manager ? "Monitor the admissions pipeline, coordinate consultants, and see which cases need attention." : "Review new submissions, check student documents, and keep your assigned cases moving."}</p>
        <div className={styles.heroActions}>
          <Link className="portal-primary" href={reviewCount ? reviewHref : "/application"}>{reviewCount ? "Review new submissions" : "Open applications"} <ArrowRight aria-hidden="true" size={16} /></Link>
          <Link className="portal-secondary" href={manager ? "/reports" : studentsHref}>{manager ? "View reports" : "Find my students"}</Link>
        </div>
      </div>
      <form className={styles.search} action="/application" role="search" aria-label="Find an application">
        <label htmlFor="staff-dashboard-query">Find an application</label>
        <div>
          <input id="staff-dashboard-query" name="q" type="search" maxLength={120} placeholder="Student, program, or ID" />
          <button type="submit" className="portal-primary"><Search aria-hidden="true" size={17} /><span className="sr-only">Search applications</span></button>
        </div>
        <Link href="/search">Advanced search <ArrowUpRight aria-hidden="true" size={14} /></Link>
      </form>
    </header>

    <nav className="admin-section-nav" aria-label="Jump to dashboard sections">
      <a href="#staff-overview">Overview</a><a href="#staff-review">Review queue</a>
      {manager && <a href="#staff-team">Consultants</a>}
      <a href="#staff-pipeline">Pipeline</a><a href="#staff-activity">Recent activity</a>
    </nav>

    <section aria-labelledby="staff-overview" className={styles.reveal}>
      <h2 id="staff-overview" tabIndex={-1} className={styles.title}>At a glance</h2>
      <ul className={styles.metrics}>{metrics.map(({ label, value, href, icon: Icon, detail }) => <li key={label}>
        <Link href={href} className={styles.metric}>
          <span className={styles.icon}><Icon aria-hidden="true" size={19} /></span>
          <span><strong>{value.toLocaleString("en")}</strong><span>{label}</span>{detail && <span>{detail}</span>}</span>
          <ArrowUpRight className={styles.metricArrow} aria-hidden="true" size={16} />
        </Link>
      </li>)}</ul>
    </section>

    <div className={styles.columns}>
      <div className={styles.stack}>
        <Panel id="staff-review" title="Waiting for review" link={{ href: reviewHref, label: `View all (${reviewCount})` }}>
          <p className={styles.muted}>Submitted applications awaiting review, oldest first.</p>
          {props.reviewQueue.length ? <ul className={styles.rows}>
            {props.reviewQueue.map((item) => {
              const date = item.submittedAt ?? item.createdAt;
              return <li key={item.id}><Link href={`/application/${item.id}`}>
                <span><strong>{fullName(item.student)}</strong><small>{item.program.name}</small></span>
                <time dateTime={date.toISOString()}>{formatDate(date)}</time>
                <ArrowRight aria-hidden="true" size={16} />
              </Link></li>;
            })}
          </ul> : <p className={styles.empty}>No applications are waiting for review.</p>}
          <Link className={styles.secondaryLink} href="/documents?docs=pending">Open document review <ArrowRight aria-hidden="true" size={16} /></Link>
        </Panel>
        {manager && <Panel id="staff-team" title="Consultant caseloads" link={{ href: "/users?role=COUNSELOR", label: "View directory" }}>
          {props.consultants.length ? <ul className={styles.rows}>
            {props.consultants.map((consultant) => <li key={consultant.id}><Link href={`/users/${consultant.id}`}>
              <span><strong>{fullName(consultant)}</strong></span>
              <small>{consultant._count.assignedStudents} assigned</small>
              <ArrowRight aria-hidden="true" size={16} />
            </Link></li>)}
          </ul> : <p className={styles.empty}>No active consultants to show.</p>}
        </Panel>}
        <Panel id="staff-activity" title="Recent application activity" link={{ href: "/application", label: "All applications" }}>{props.recentActivity}</Panel>
      </div>

      <div className={styles.stack}>
        <Panel id="staff-pipeline" title="Application pipeline">
          <ul className={styles.stages}>{APPLICATION_STAGES.map(({ label, value }) => <li key={value}>
            <Link href={`/application?stage=${value}`}><span>{label}</span><strong>{props.stageCounts.get(value) ?? 0}</strong></Link>
          </li>)}</ul>
        </Panel>
        <Panel title="Workspace tools"><ul className={styles.tools}>
          {tools.map((tool) => <li key={tool.href}><ToolLink {...tool} /></li>)}
        </ul></Panel>
        <Panel title="Application activity"><p className={styles.muted}>New applications over the last six months.</p>{props.trend}</Panel>
      </div>
    </div>
    {props.announcements}
  </div>;
}

function Panel({ title, id, link, children }: { title: string; id?: string; link?: { href: string; label: string }; children: ReactNode }) {
  return <section aria-labelledby={id} aria-label={id ? undefined : title} className={styles.panel}>
    <div className={styles.panelHead}>
      <h2 id={id} tabIndex={id ? -1 : undefined} className={styles.title}>{title}</h2>
      {link && <Link href={link.href}>{link.label} <ArrowUpRight aria-hidden="true" size={14} /></Link>}
    </div>
    {children}
  </section>;
}

function ToolLink({ label, href, icon: Icon }: { label: string; href: string; icon: LucideIcon }) {
  return <Link href={href}><Icon aria-hidden="true" size={18} /><span>{label}</span><ArrowUpRight aria-hidden="true" size={15} /></Link>;
}
