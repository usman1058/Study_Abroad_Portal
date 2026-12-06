import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Download, LifeBuoy } from "lucide-react";
import { prisma } from "@/lib/db";
import { TICKET_CATEGORIES, TICKET_STATUSES, ticketViewer } from "@/lib/support-tickets";
import { formatDate } from "@/lib/utils";
import { SupportTicketForm } from "@/components/support-ticket-form";
import { Badge } from "@/components/ui/badge";
import { canPreviewSupportFile } from "@/lib/support-attachments";

export const metadata: Metadata = { title: "Support tickets" };
const PAGE_SIZE = 20;
const REPLY_SIZE = 40;

export default async function SupportPage({ searchParams }: {
  searchParams: Promise<{ ticket?: string; status?: string; page?: string; history?: string; new?: string }>;
}) {
  const user = await ticketViewer();
  if (!user) redirect("/");
  const params = await searchParams;
  const scope = user.isSupport ? {} : { requesterId: user.id };
  const filter = TICKET_STATUSES.find(({ value }) => value === params.status)?.value;
  const page = Math.max(1, Math.min(1000, Number.parseInt(params.page ?? "", 10) || 1));
  const history = Math.max(1, Math.min(1000, Number.parseInt(params.history ?? "", 10) || 1));
  const [tickets, selected] = await Promise.all([
    prisma.supportTicket.findMany({
      where: { ...scope, ...(filter ? { status: filter } : {}) },
      select: { id: true, subject: true, status: true, category: true, updatedAt: true },
      orderBy: [{ updatedAt: "desc" }, { id: "desc" }], take: PAGE_SIZE + 1, skip: (page - 1) * PAGE_SIZE,
    }),
    params.ticket && params.ticket.length <= 64 ? prisma.supportTicket.findFirst({
      where: { ...scope, id: params.ticket },
      include: {
        requester: { select: { firstName: true, lastName: true } },
        replies: {
          orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: REPLY_SIZE + 1, skip: (history - 1) * REPLY_SIZE,
          include: { attachments: { select: { id: true, name: true, contentType: true, size: true }, orderBy: { id: "asc" } } },
        },
      },
    }) : null,
  ]);
  const href = (values: Record<string, string>) => "/support?" + new URLSearchParams({
    ...(filter ? { status: filter } : {}),
    ...(page > 1 ? { page: String(page) } : {}),
    ...values,
  });
  const agentView = user.isSupport && selected?.requesterId !== user.id;

  return <div className="mx-auto max-w-6xl space-y-5">
      <header data-admin-page-heading data-student-page-heading className="rounded-2xl border border-line bg-canvas p-5 sm:p-7">
        <h1 className="flex items-center gap-2 text-3xl font-bold"><LifeBuoy aria-hidden="true" className="shrink-0" /> Support tickets</h1>
        <p className="mt-2 text-sm text-ink-muted">{user.isSupport ? "Review requests, reply, and resolve issues." : "Report an issue and follow replies from CheckMyUni Support."}</p>
      </header>

      <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(15rem,1fr)_minmax(0,2fr)]">
        <section className="min-w-0 self-start rounded-2xl border border-line bg-canvas p-4" aria-labelledby="ticket-list">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="ticket-list" className="font-semibold">{user.isSupport ? "Support queue" : "My tickets"}</h2>
            {!user.isSupport && <Link className="portal-primary" href="/support?new=1#ticket-detail">New ticket</Link>}
          </div>
          <nav className="my-3 flex flex-wrap gap-2" aria-label="Filter tickets by status">
            {["all", ...TICKET_STATUSES.map(({ value }) => value)].map((value) => <Link key={value}
              href={href({ status: value, page: "1" })} aria-current={(filter ?? "all") === value ? "page" : undefined}
              className={(filter ?? "all") === value ? "portal-primary" : "portal-secondary"}>{value === "waiting" ? "Waiting" : value.charAt(0).toUpperCase() + value.slice(1)}</Link>)}
          </nav>
          {tickets.length ? <ul className="divide-y divide-line">{tickets.slice(0, PAGE_SIZE).map((ticket) => <li key={ticket.id}>
            <Link href={href({ ticket: ticket.id }) + "#ticket-detail"} aria-current={selected?.id === ticket.id ? "page" : undefined}
              className="block min-h-11 rounded-lg px-2 py-3 hover:bg-canvas-subtle aria-[current=page]:bg-canvas-subtle">
              <p className="break-words font-semibold">{ticket.subject}</p>
              <p className="mt-1 text-xs text-ink-muted">{ticket.category} · {formatDate(ticket.updatedAt)}</p>
              <div className="mt-2"><TicketStatus status={ticket.status} support={user.isSupport} /></div>
            </Link>
          </li>)}</ul> : <p className="py-4 text-sm text-ink-muted">No tickets in this view.</p>}
          {(page > 1 || tickets.length > PAGE_SIZE) && <nav className="mt-3 flex flex-wrap gap-2" aria-label="Ticket pages">
            {page > 1 && <Link className="portal-secondary" href={href({ page: String(page - 1) })}>Previous</Link>}
            {tickets.length > PAGE_SIZE && <Link className="portal-secondary" href={href({ page: String(page + 1) })}>Next</Link>}
          </nav>}
        </section>

        <section id="ticket-detail" aria-labelledby="ticket-heading" className="min-w-0 self-start space-y-4 rounded-2xl border border-line bg-canvas p-4 sm:p-6">
          {selected ? <>
            <header className="space-y-2 border-b border-line pb-4">
              <p className="break-words text-sm text-ink-muted">{selected.category} · {formatDate(selected.createdAt)}{agentView ? " · " + selected.requester.firstName + " " + selected.requester.lastName : ""}</p>
              <h2 id="ticket-heading" className="break-words text-xl font-bold">{selected.subject}</h2>
              <TicketStatus status={selected.status} support={agentView} />
            </header>
            <nav className="flex flex-wrap gap-2" aria-label="Ticket history pages">
              {selected.replies.length > REPLY_SIZE && <Link className="portal-secondary" href={href({ ticket: selected.id, history: String(history + 1) }) + "#ticket-detail"}>Older replies</Link>}
              {history > 1 && <Link className="portal-secondary" href={href({ ticket: selected.id, history: String(history - 1) }) + "#ticket-detail"}>Newer replies</Link>}
            </nav>
            <ol className="space-y-3">{selected.replies.slice(0, REPLY_SIZE).reverse().map((reply) => (
              <li key={reply.id} className="rounded-xl border border-line bg-canvas-subtle p-4">
                <p className="text-sm font-semibold">{reply.fromSupport ? "CheckMyUni Support" : agentView ? "Requester" : "You"} <time className="ml-2 text-xs font-normal text-ink-muted" dateTime={reply.createdAt.toISOString()}>{formatDate(reply.createdAt, { dateStyle: "medium", timeStyle: "short" })}</time></p>
                <p className="mt-2 whitespace-pre-wrap break-words text-sm">{reply.body}</p>
                {reply.attachments.length > 0 && <ul aria-label="Attachments" className="mt-3 grid gap-2 sm:grid-cols-2">
                  {reply.attachments.map((file) => {
                    const url = "/api/support-tickets/attachments/" + file.id;
                    return <li key={file.id} className="min-w-0 overflow-hidden rounded-lg border border-line bg-canvas">
                      {canPreviewSupportFile(file.contentType) && <a href={url + "?preview=1"} target="_blank" rel="noreferrer" aria-label={`Open preview of ${file.name} in a new tab`}>
                        {/* The private attachment endpoint serves the authorized file directly. */}
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={url + "?preview=1"} alt={`Screenshot attachment: ${file.name}`} loading="lazy" className="max-h-52 w-full object-contain" />
                      </a>}
                      <a href={url} className="flex min-h-11 items-center gap-2 p-2 text-sm font-semibold hover:bg-canvas-subtle">
                        <Download aria-hidden="true" className="size-4 shrink-0" />
                        <span className="min-w-0 break-all">{file.name}<span className="block text-xs font-normal text-ink-muted">{Math.ceil(file.size / 1024)} KB</span></span>
                      </a>
                    </li>;
                  })}
                </ul>}
              </li>
            ))}</ol>
            {selected.status !== "resolved" && <SupportTicketForm key={selected.id + "-reply"} action="reply" id={selected.id} />}
            {(agentView || selected.status === "resolved") && <SupportTicketForm key={selected.id + "-status"}
              action={selected.status === "resolved" ? "reopen" : "resolve"} id={selected.id} />}
          </> : <>
            <h2 id="ticket-heading" className="text-xl font-bold">{params.ticket ? "Ticket unavailable" : user.isSupport ? "Open a ticket from the queue" : "Submit a support ticket"}</h2>
            {params.ticket ? <p className="text-sm text-ink-muted">This ticket is unavailable. Select a ticket from your list.</p>
              : !user.isSupport && <SupportTicketForm action="create" categories={TICKET_CATEGORIES} />}
          </>}
        </section>
      </div>
    </div>;
}

function TicketStatus({ status, support }: { status: string; support?: boolean }) {
  const label = status === "waiting" && support ? "Waiting for requester" : TICKET_STATUSES.find(({ value }) => value === status)?.label;
  return <Badge tone={status === "resolved" ? "green" : status === "waiting" ? "amber" : "brand"}>{label ?? status}</Badge>;
}
