import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight, ArrowUpRight, BarChart3, ClipboardList, FileCheck2, MessageSquare, Search, Star, Users, Clock3, GraduationCap, type LucideIcon } from "lucide-react";
import { APPLICATION_STAGES } from "@/lib/constants";
import { formatDate, fullName } from "@/lib/utils";
import type { ApplicationStage } from "@/generated/prisma/client";
import { CASE_QUEUES, type QueueKey } from "@/lib/admissions-work";
import styles from "./staff-dashboard.module.css";

type ReviewCase = {
  id: string;
  submittedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  stage: ApplicationStage;
  student: { firstName: string; lastName: string };
  program: { name: string };
  _count: { documents: number };
};

type Consultant = {
  id: string;
  name: string;
  status: string;
  students: number;
  active: number;
  waiting: number;
  followUp: number;
  completed: number;
  lastUpdate: Date | null;
};

type Props = {
  role: "AGENCY" | "COUNSELOR";
  activeApplications: number;
  pendingDocuments: number;
  studentCount: number;
  newStudents: number;
  stageCounts: ReadonlyMap<ApplicationStage, number>;
  reviewQueue: ReviewCase[];
  consultants: Consultant[];
  teamFilter: "all" | "active" | "follow-up";
  queue: (typeof CASE_QUEUES)[number];
  queueCounts: ReadonlyMap<QueueKey, number>;
  unassigned: number;
  recentActivity: ReactNode;
  trend: ReactNode;
  announcements: ReactNode;
};

export function StaffDashboard(props: Props) {
  const manager = props.role === "AGENCY";
  const studentsHref = "/users?role=STUDENT";
  const applicationTotal = [...props.stageCounts.values()].reduce((total, count) => total + count, 0);
  const priorities = [
    { label: "New submissions", value: props.queueCounts.get("new") ?? 0, href: "/application?work=new", icon: ClipboardList },
    manager
      ? { label: "Cases to assign", value: props.unassigned, href: "/application?consultant=unassigned&work=active", icon: Users }
      : { label: "Documents to verify", value: props.pendingDocuments, href: "/documents?docs=pending", icon: FileCheck2 },
  ];
  const metrics = [
    { label: manager ? "Students across the team" : "My assigned students", value: props.studentCount, href: studentsHref, icon: Users, detail: `${props.newStudents} new in the last 7 days` },
    { label: "Applications in progress", value: props.activeApplications, href: "/application", icon: ClipboardList },
    manager
      ? { label: "Active cases without a consultant", value: props.unassigned, href: "/application?consultant=unassigned&work=active", icon: Users }
      : { label: "Documents awaiting review", value: props.pendingDocuments, href: "/documents?docs=pending", icon: FileCheck2 },
    { label: "Active cases needing follow-up", value: props.queueCounts.get("follow-up") ?? 0, href: "/application?work=follow-up", icon: Clock3 },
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
    <header className={`admin-home-hero ${styles.hero}`}>
      <div>
        <p className="admin-home-kicker">{manager ? "Agency owner workspace" : "Consultant workspace"}</p>
        <h1>{manager ? "Agency admissions" : "My student caseload"}</h1>
        <p className="admin-home-subtitle">{manager ? "See where applications stand, balance consultant workloads, and assign cases that need an owner." : "Review new submissions, verify documents, and follow up with your assigned students."}</p>
        <div className={styles.heroActions}>
          <a className="admin-hero-action" href={manager ? "#staff-team" : "#staff-review"}>{manager ? "Review team workload" : "Open my work queue"} <ArrowRight aria-hidden="true" size={16} /></a>
          <Link className={styles.heroSecondary} href={manager ? "/reports" : studentsHref}>{manager ? "View reports" : "Find my students"}</Link>
        </div>
      </div>
      <section className={styles.priorities} aria-labelledby="staff-priorities">
        <h2 id="staff-priorities">{manager ? "Team priorities" : "My priorities"}</h2>
        <ul>{priorities.map(({ label, value, href, icon: Icon }) => <li key={href}>
          <Link href={href}><Icon aria-hidden="true" size={17} /><span>{label}</span><strong>{value.toLocaleString("en")}</strong><ArrowUpRight aria-hidden="true" size={15} /></Link>
        </li>)}</ul>
      </section>
    </header>

    <div className={styles.commandBar}>
      <nav className="admin-section-nav" aria-label="Jump to dashboard sections">
        <a href="#staff-overview">Overview</a><a href="#staff-review">Review queue</a>
        {manager && <a href="#staff-team">Consultants</a>}
        <a href="#staff-pipeline">Pipeline</a><a href="#staff-activity">Recent activity</a>
      </nav>
      <form className={styles.search} action="/application" role="search" aria-label="Find an application">
        <label className="sr-only" htmlFor="staff-dashboard-query">Find an application by student, program, or ID</label>
        <input id="staff-dashboard-query" name="q" type="search" maxLength={120} placeholder="Student, program, or ID" />
        <button type="submit" className="portal-primary"><Search aria-hidden="true" size={17} /><span className="sr-only">Search applications</span></button>
      </form>
    </div>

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

    {manager && <TeamWorkload consultants={props.consultants} current={props.teamFilter} queue={props.queue.key} />}

    <div className={styles.columns}>
      <div className={styles.stack}>
        <Panel id="staff-review" title={manager ? "Admissions queues" : "My next actions"} link={{ href: `/application?work=${props.queue.key}`, label: `Open queue (${props.queueCounts.get(props.queue.key) ?? 0})` }}>
          <nav aria-label="Application queues" className={styles.queueTabs}>
            {CASE_QUEUES.map(({ key, label }) => <Link key={key} href={`/home?${new URLSearchParams({ queue: key, ...(manager && props.teamFilter !== "all" ? { team: props.teamFilter } : {}) })}#staff-review`} aria-current={props.queue.key === key ? "page" : undefined}>
              {label} <strong>{props.queueCounts.get(key) ?? 0}</strong>
            </Link>)}
          </nav>
          <p className={styles.muted}>{props.queue.description}</p>
          {props.reviewQueue.length ? <ul className={styles.rows}>
            {props.reviewQueue.map((item) => {
              const date = props.queue.key === "new" ? item.submittedAt ?? item.createdAt : item.updatedAt;
              const stage = APPLICATION_STAGES.find(({ value }) => value === item.stage)?.label;
              return <li key={item.id}><Link href={`/application/${item.id}`}>
                <span><strong>{fullName(item.student)}</strong><small>{item.program.name}</small><small>{stage}{item._count.documents ? ` · ${item._count.documents} to replace` : ""}</small></span>
                <time dateTime={date.toISOString()}>{formatDate(date)}</time>
                <ArrowRight aria-hidden="true" size={16} />
              </Link></li>;
            })}
          </ul> : <p className={styles.empty}>There are no cases in this queue.</p>}
          <Link className={styles.secondaryLink} href="/documents?docs=pending">Open document review <ArrowRight aria-hidden="true" size={16} /></Link>
        </Panel>
        <Panel id="staff-activity" title="Recent application activity" link={{ href: "/application", label: "All applications" }}>{props.recentActivity}</Panel>
      </div>

      <div className={styles.stack}>
        <Panel id="staff-pipeline" title="Application pipeline" icon={GraduationCap}>
          <p className={styles.muted}>{applicationTotal.toLocaleString("en")} {applicationTotal === 1 ? "application" : "applications"} across all stages</p>
          <ul className={styles.stages}>{APPLICATION_STAGES.map(({ label, value }) => {
            const count = props.stageCounts.get(value) ?? 0;
            return <li key={value}>
              <Link href={`/application?stage=${value}`}>
                <span>{label}</span><strong>{count.toLocaleString("en")}</strong>
                <meter aria-hidden="true" tabIndex={-1} max={Math.max(1, applicationTotal)} value={count} />
              </Link>
            </li>;
          })}</ul>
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

function TeamWorkload({ consultants, current, queue }: { consultants: Consultant[]; current: Props["teamFilter"]; queue: QueueKey }) {
  const filters = [
    { key: "all", label: "All consultants", count: consultants.length },
    { key: "active", label: "Active accounts", count: consultants.filter(({ status }) => status === "active").length },
    { key: "follow-up", label: "With cases to follow up", count: consultants.filter(({ followUp }) => followUp > 0).length },
  ];
  const visible = consultants.filter((consultant) => current === "all" || (current === "active" ? consultant.status === "active" : consultant.followUp > 0));

  return <Panel id="staff-team" title="Consultant workload" link={{ href: "/users?role=COUNSELOR", label: "Consultant directory" }}>
    <p className={styles.muted}>Compare assigned students, applications, and recent enrollments. Cases with seven or more days without an application update appear first.</p>
    <nav className={styles.queueTabs} aria-label="Filter consultant workload">
      {filters.map(({ key, label, count }) => <Link key={key} href={`/home?${new URLSearchParams({ team: key, queue })}#staff-team`} aria-current={current === key ? "page" : undefined}>{label} <strong>{count}</strong></Link>)}
    </nav>
    {visible.length ? <ul className={styles.teamGrid}>{visible.map((consultant) => {
      const cases = new URLSearchParams({ consultant: consultant.id });
      const metrics = [
        { label: "Assigned students", value: consultant.students, href: `/users/${consultant.id}` },
        { label: "Active cases", value: consultant.active, href: `/application?${cases}&work=active` },
        { label: "New submissions", value: consultant.waiting, href: `/application?${cases}&work=new` },
        { label: "Need follow-up", value: consultant.followUp, href: `/application?${cases}&work=follow-up` },
        { label: "Enrolled in 30 days", value: consultant.completed, href: `/application?${cases}&work=recent-enrollments` },
      ];
      return <li className={styles.teamCard} key={consultant.id}>
        <div className={styles.teamHeader}><div><h3><Link href={`/users/${consultant.id}`}>{consultant.name}</Link></h3>
          <p>{consultant.lastUpdate ? `Last case update ${formatDate(consultant.lastUpdate)}` : "No application updates yet"}</p></div>
          <span className={styles.status}>{consultant.status}</span></div>
        <dl>{metrics.map(({ label, value, href }) => <div key={label}><dt>{label}</dt><dd><Link aria-label={`${consultant.name}: ${value} ${label.toLowerCase()}`} href={href}>{value} <ArrowUpRight aria-hidden="true" size={13} /></Link></dd></div>)}</dl>
      </li>;
    })}</ul> : <p className={styles.empty}>No consultants match this view.</p>}
  </Panel>;
}

function Panel({ title, id, link, icon: Icon, children }: { title: string; id?: string; link?: { href: string; label: string }; icon?: LucideIcon; children: ReactNode }) {
  return <section aria-labelledby={id} aria-label={id ? undefined : title} className={styles.panel}>
    <div className={styles.panelHead}>
      <h2 id={id} tabIndex={id ? -1 : undefined} className={styles.title}>{Icon && <Icon aria-hidden="true" size={20} />}{title}</h2>
      {link && <Link href={link.href}>{link.label} <ArrowUpRight aria-hidden="true" size={14} /></Link>}
    </div>
    {children}
  </section>;
}

function ToolLink({ label, href, icon: Icon }: { label: string; href: string; icon: LucideIcon }) {
  return <Link href={href}><Icon aria-hidden="true" size={18} /><span>{label}</span><ArrowUpRight aria-hidden="true" size={15} /></Link>;
}
