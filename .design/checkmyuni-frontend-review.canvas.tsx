import { Divider, H1, H2, Stack, Text, useCanvasState, useHostTheme } from "cursor/canvas";

const routes = [
  [
    "Public",
    "/",
    "Lead with a program search by keyword and optional destination → three destination tiles → curated program picks → three application steps → scholarship and guide links → advisor contact.",
    "Optional image fade. Search is usable on first paint, and counts derive from catalog data."
  ],
  [
    "Public",
    "/applications",
    "Programs heading and count → keyword search → country/level/field filters and active chips → comparable cards → pagination and advisor fallback.",
    "Results crossfade. Show search at 320 px with filters in a drawer, and preserve filter history and sort."
  ],
  [
    "Public",
    "/applications/[id]",
    "Breadcrumb → program and university → cost/intake/duration summary → requirements → application steps and official links → related programs.",
    "Static content and responsive Apply action. Preserve selected program through authentication and distinguish unavailable, missing and unpublished."
  ],
  [
    "Public",
    "/destinations",
    "Short country chooser → country tiles with real imagery and program counts → browse-all or ask-advisor option.",
    "100–150 ms focus/hover border. Show healthy empty and unavailable separately."
  ],
  [
    "Public",
    "/destinations/[country]",
    "Country photo and verified summary → jump links → matching programs with filters → universities → local guide and support.",
    "Optional hero-image fade. Keep filter pagination scoped to the country and provide photo fallback without layout shift."
  ],
  [
    "Public",
    "/scholarships",
    "Award heading → keyword, country, level, deadline and category → visible chips → award list with amount, eligibility and deadline → pagination.",
    "Result crossfade. Give filtered empty a reset action and use closing date as an eligibility signal."
  ],
  [
    "Public",
    "/scholarships/[slug]",
    "Award name/provider → amount, type and deadline → eligibility checklist → linked programs and universities → official application link → related guide.",
    "Status update only. Mark expired and unknown deadlines separately, and provide provider verification and fallback contact."
  ],
  [
    "Public",
    "/blog",
    "Guides overview → search and topic/tag chips → featured item on unfiltered page one → recent posts → pagination.",
    "Result crossfade. Tag-only filtering suppresses featured promotion and exposes an editable active tag."
  ],
  [
    "Public",
    "/blog/[slug]",
    "Breadcrumb → title, author, publish/update date → cover and summary → contents when long → article → contextual program/scholarship → related guides.",
    "Gentle disclosure for contents on mobile. Keep reading clean and place titled sponsored units between sensible sections."
  ],
  [
    "Public",
    "/about",
    "What CheckMyUni does → who it serves → verified service scope and team/contact details → how data is maintained → advisor action.",
    "Static content. Substantiate trust claims with maintained sources or evidence."
  ],
  [
    "Public",
    "/how-it-works",
    "Choose a program → check requirements → create or resume application → submit and track → what advisors can help with → next action.",
    "Disclosure for expanded explanations. Link each step to the exact workflow."
  ],
  [
    "Public",
    "/faq",
    "Search or jump to topics → application, funding, accounts and contact Q&A → escalation link.",
    "140 ms disclosure and visible focus. Open deep-linked answers and maintain keyboard operation."
  ],
  [
    "Public",
    "/contact",
    "Help choices and availability → form with clearly required inputs → privacy note → confirmation and contact fallback.",
    "Inline sending, error and success. Keep values after errors and explain what follow-up to expect without naming internal tools."
  ],
  [
    "Public",
    "/get-started",
    "Student and partner choices → separate Sign in/Create account actions → program context when present → role-selection help.",
    "Only control feedback. Fit the core choices above secondary copy and retain referral context."
  ],
  [
    "Public",
    "/partners",
    "Who should partner → partner workflow and responsibilities → onboarding and review expectations → sign in/apply → contact for existing partners.",
    "Simple FAQ disclosure. Distinguish support from onboarding."
  ],
  [
    "Public",
    "/privacy",
    "Effective and updated dates → contents → data categories, purpose, recipients, retention, rights and contact.",
    "Static. Confirm policy text with the owner and link to the contact channel."
  ],
  [
    "Public",
    "/terms",
    "Effective date and contents → service scope → account responsibilities → application/fee terms → support and dispute sections.",
    "Static. Publish owner-approved wording with anchored headings."
  ],
  [
    "Public",
    "/cookies",
    "Date → essential/optional cookie categories and third parties → preference settings and privacy link.",
    "Immediate preference status. Show controls consistent with actual deployed behavior."
  ],
  [
    "Account",
    "/",
    "Compact sign-in chooser → Student and Partner/staff links → new account and public-site return → help.",
    "Control feedback only. Preserve permitted intended destination through session expiry."
  ],
  [
    "Account",
    "/student/login",
    "Sign in heading → selected program context if relevant → credentials and password help → create account → support.",
    "Inline pending/errors and focus error summary. Preserve safe next destination."
  ],
  [
    "Account",
    "/student/signup",
    "Create account heading → selected program if provided → identity, contact and password → consent links → sign-in switch.",
    "Inline validation and success. Keep program context on fallback sign-in and prevent duplicate submission."
  ],
  [
    "Account",
    "/partner/login",
    "Sign in to partner workspace → credentials/verification step → reset → onboarding and support links.",
    "Inline pending and verification feedback. Give approved/pending users appropriate next actions."
  ],
  [
    "Account",
    "/partner/signup",
    "Partner onboarding heading → organization, applicant and required evidence → review summary → privacy → submitted acknowledgement.",
    "Group-level validation and save feedback. Match evidence requests and expected review steps to actual policy."
  ],
  [
    "Account",
    "/forgot-password",
    "Email and account context → Send reset link → neutral submitted state → return to sign in and support.",
    "Inline pending and status. Exercise valid address, unknown address and delivery failure using fixtures."
  ],
  [
    "Account",
    "/reset-password",
    "New password and checklist → confirm → success and role-appropriate sign in → expired-link recovery.",
    "Immediate checklist changes and success status. Test expired, used, invalid and valid links."
  ],
  [
    "Account",
    "/two-factor/setup",
    "Setup purpose → QR and manual key → verification code → backup/recovery guidance where supported → return destination.",
    "Inline verification state. Ensure QR has a copyable equivalent and keyboard/assisted completion."
  ],
  [
    "Account",
    "/invite/[token]",
    "Who shared it and access context → activation or scoped read-only case summary → documents/shortlist/payment sections as permitted → support.",
    "Static record and inline activation. Provide revoked/expired guidance and distinguish invite types."
  ],
  [
    "Student",
    "/student-home",
    "Next required action → active case and stage → awaiting work checklist → quick actions → course or advisor updates.",
    "Save/status transitions only. For a new account, start with Explore or Start application."
  ],
  [
    "Student",
    "/apply",
    "Chosen program → step rail → profile, documents and review steps → draft status → confirmation and next action.",
    "Step fade and named save/upload feedback. Resume the exact saved step and keep required documents linked to the selected case."
  ],
  [
    "Student",
    "/my-applications",
    "Current action → Draft and Submitted views → case cards with dates, stage, documents and linked actions → next steps.",
    "Status updates and tab result transition. Make stage and next action clear even with multiple cases."
  ],
  [
    "Student",
    "/my-shortlist",
    "Saved count and compare action → ordered records → same-basis comparison → add, remove, share or export.",
    "Selection count and dialog transition. Explain comparison limit and validate destination access for share links."
  ],
  [
    "Student",
    "/documents",
    "Student variant has requirements by application, upload, status/rejection reason and replacement. Staff variant has queue, filters, document preview and review history.",
    "Inline upload progress and status change. Keep failed input and test very long filenames and touch targets."
  ],
  [
    "Student",
    "/messages",
    "Conversation context and unread marker → chronological thread → labelled composer → next help option.",
    "Inline pending/sent/failed. Keep draft on failure, keep focus stable and scroll to newest only when appropriate."
  ],
  [
    "Student",
    "/payments",
    "Student variant has next balance/receipt action, transaction history and review state. Staff variant has scoped totals, filters and ledger rows.",
    "Status only. Separate refunds, fees and currency, and match details to the source ledger."
  ],
  [
    "Student",
    "/profile",
    "Profile completeness and missing items → contact and identity → education history → save and account links.",
    "Field validation and save state. Warn about unsaved changes and skip irrelevant blank sections."
  ],
  [
    "Student",
    "/settings",
    "Preferences → security/password → account details → role-specific portal settings with discrete save controls.",
    "Immediate theme preview, explicit save outcomes. Keep account and global settings visually separate."
  ],
  [
    "Catalog",
    "/programs",
    "Program count and role-specific action → URL filters and chips → results → pagination → selection/export where appropriate.",
    "Results and selection feedback. Preserve selection when paging and keep mobile bulk bar within safe area."
  ],
  [
    "Catalog",
    "/programs/new",
    "University identity → degree and subject → fee/currency and dates → admissions → preview → create.",
    "Section validation and save status. Show created record, and keep inputs on duplicate/validation errors."
  ],
  [
    "Catalog",
    "/programs/[id]",
    "Program and institution → key facts → fees and intakes → admissions → related courses → Apply/Save or authorized edit/export.",
    "Inline save feedback. Link to analytics only in authorized contexts."
  ],
  [
    "Catalog",
    "/programs/[id]/analytics",
    "Program context and period → applications and conversion denominator → stage counts → permitted case links → export.",
    "Static data and filter update. Add textual chart summary and account for zero denominator."
  ],
  [
    "Catalog",
    "/universities",
    "Search and country filters → university list with active status and program counts → add and pagination.",
    "Inline save/result update. Make admin actions secondary to opening a record."
  ],
  [
    "Catalog",
    "/universities/[id]",
    "University identity and lifecycle state → official links → associated programs → role-permitted edit and related records.",
    "Save feedback. Handle missing imagery and inactive university associations."
  ],
  [
    "Catalog",
    "/scholarships",
    "Scholarship filters → deadline/status and linked institution rows → open or manage award → pagination.",
    "Result update. Split active, upcoming, expired and filter no-match states."
  ],
  [
    "Catalog",
    "/scholarships/new",
    "Award/provider → value/currency → eligibility/deadline → linked entities → official destination → preview/create.",
    "Inline validation. Preserve incomplete edits on failures."
  ],
  [
    "Catalog",
    "/scholarships/[id]",
    "Award and deadline → eligibility → universities/programs → application and official links → authorized edit.",
    "Status update only. Distinguish portal action and provider workflow."
  ],
  [
    "Catalog",
    "/scholarships/[id]/edit",
    "Current status and preview → award, eligibility, linked records and dates → save/discard.",
    "Save feedback and guarded unsaved exit. Verify edits propagate to public visibility as intended."
  ],
  [
    "Catalog",
    "/search",
    "Keyword → advanced criteria → result count, filters and sorting → compact table/cards → pagination or explicit cap.",
    "Result update and validation. Define use cases shared with Programs and keep back links to active filters."
  ],
  [
    "Learning",
    "/short-courses",
    "Explore/My courses and role actions → filters → upcoming classes and progress → course cards and receipt review link for staff.",
    "Results and enrollment status updates. Include date, time zone, mode and price on cards."
  ],
  [
    "Learning",
    "/short-courses/new",
    "Basics → pricing and payment → cohort and schedule → publishing preview → create.",
    "Saved feedback and step reveal. Identify requirements for publication and prevent accidental live release."
  ],
  [
    "Learning",
    "/short-courses/[id]",
    "Course title and outcomes → schedule and price → enrollment/status → classroom sections or syllabus → support.",
    "Status only. Give different primary actions to eligible, pending, enrolled and withdrawn students."
  ],
  [
    "Learning",
    "/short-courses/[id]/edit",
    "Publishing status → course setup → course content/schedule links → preview and save → archive action.",
    "Inline save, confirmation for destructive changes. Preview student visibility."
  ],
  [
    "Learning",
    "/short-courses/[id]/enroll",
    "Course summary → personal details → cost and payment steps → receipt where required → review and submit.",
    "Step transition, upload progress and submit status. Support free/paid and retry without duplicate enrollment."
  ],
  [
    "Learning",
    "/short-courses/[id]/enroll/confirmation",
    "Enrollment status → order/course summary → receipt state → next available action and help.",
    "Brief state confirmation. Classroom access aligns with current entitlement and review."
  ],
  [
    "Learning",
    "/short-courses/[id]/classroom",
    "Course navigation → next session and join state → recent materials → announcements and support.",
    "Action feedback only. Show session timezone and preview role-specific empty states."
  ],
  [
    "Learning",
    "/short-courses/[id]/classroom/sessions",
    "Timezone and upcoming/past session groups → join/add-to-calendar → staff schedule editor.",
    "Disclosure and save feedback. Keep dates stable and handle canceled/rescheduled sessions."
  ],
  [
    "Learning",
    "/short-courses/[id]/classroom/materials",
    "Sections or topics → publish state and file type → preview/download → staff upload and reorder.",
    "Upload progress and inline save. Show file unavailable and retry states."
  ],
  [
    "Learning",
    "/short-courses/[id]/classroom/students",
    "Authorized roster → enrollment filters → student and receipt states → review actions.",
    "Filter/status update. Keep private roster context clear and maintain permissions."
  ],
  [
    "Learning",
    "/short-courses/reviews",
    "Pending queue → status and date filters → receipt preview and match → approve/reject with reason → history.",
    "Status feedback and confirmation. Disambiguate receipt submission, review, approval and access."
  ],
  [
    "Operations",
    "/home",
    "Workspace title and role → urgent work queue → core scoped KPIs → pipeline and recent cases → tools → announcements.",
    "Static metrics and inline filter updates. Fit the first actionable queue above the fold on mobile."
  ],
  [
    "Operations",
    "/application",
    "Applications title and create action → stage filters and count → owned/scope-aware records → pagination.",
    "Result update. Move create interaction out of the listing flow and keep staff/stage context visible."
  ],
  [
    "Operations",
    "/application/[id]",
    "Student/program identity and stage → next action → timeline → documents and payments → communications → history.",
    "Status transition and confirmation for terminal stages. Restore focus after the update."
  ],
  [
    "Operations",
    "/visitor-form",
    "Incoming leads and status filters → lead rows and assignment → details with contact and follow-up history → archive.",
    "Status updates. Make the action owner, channel and next follow-up clear."
  ],
  [
    "Operations",
    "/partner-commissions",
    "Rate/earnings context → payment currency and period → eligible programs → status and drill in.",
    "Filter update only. Define thresholds and label estimated versus realized values where supported."
  ],
  [
    "Operations",
    "/transaction",
    "Currency-aware ledger summary → date/type filters → amounts, references and status → recorded transaction detail/export.",
    "Inline save and confirmation. Keep reconciliation controls available on mobile and explain pagination."
  ],
  [
    "Operations",
    "/reports",
    "Date, scope and filters → key metrics and denominators → pipeline/trend → currency breakdown → accessible data and CSV.",
    "No animated counters. Fix per-currency counts and match export to view."
  ],
  [
    "Operations",
    "/users",
    "Directory with role/scope → filter/search → user rows and actions → separate invitations view → create user.",
    "Filter update and new-account confirmation. Make privileged actions a dedicated, clearly labelled path."
  ],
  [
    "Operations",
    "/users/[id]",
    "Account identity and role → scoped overview → student applications, documents and shortlist where applicable → people/assignment and history.",
    "Save status. Match headings and actions to role and avoid empty contact links."
  ],
  [
    "Operations",
    "/users/[id]/analytics",
    "Student identity and period → application stages → relevant payments and learning → matching records and scope.",
    "Static data. Give empty/zero states and truthful currency/denominator labels."
  ],
  [
    "Publishing",
    "/blog",
    "Blog Studio tabs → status filters and search → content queue → preview/edit → primary new draft action.",
    "Result and publishing-status updates. Distinguish a draft from a live article."
  ],
  [
    "Publishing",
    "/blog/new",
    "Title and slug → editor → media and related records → SEO → preview → draft/schedule/publish actions.",
    "Autosave status and image progress. Preserve text after failed save and clearly label publish."
  ],
  [
    "Publishing",
    "/blog/[id]/edit",
    "Live/draft state and update metadata → editable article → links/media → SEO → preview → update or schedule.",
    "Save status, with confirmation for destructive or visibility changes."
  ],
  [
    "Publishing",
    "/blog/schedule",
    "Timezone and date range → calendar plus accessible list → upcoming slots → slot detail and reschedule/queue controls.",
    "Filter update and inline save. Show collision, retry, queued and published states."
  ],
  [
    "Publishing",
    "/blog/ai",
    "Planning inputs → suggested topics → editable brief → approve into a draft or slot → recent activity.",
    "Job progress, retry and long-running status. Preserve manual edits and require review before publication."
  ],
  [
    "Publishing",
    "/blog/settings",
    "Provider, model and configuration → connection test and result → defaults → save history or status.",
    "Inline connection and save feedback. Keep credentials masked and clearly distinguish saved versus tested."
  ],
  [
    "Publishing",
    "/advertisements",
    "Dashboard announcement management → audience, status and date filters → list and preview → create announcement.",
    "Inline status and preview. Identify scoping and schedule before saving."
  ],
  [
    "Publishing",
    "/advertisements/placements",
    "Page and slot directory → device preview → permitted formats and dimensions → enable/save → real-page verification.",
    "Preview changes without content reflow. Show disabled and conflicting options."
  ],
  [
    "Publishing",
    "/advertisements/units",
    "Unit library → format, dimensions and provider filters → edit/preview → placement usage → safely delete.",
    "Dialog and save status. Explicitly identify placements affected by a deletion."
  ]
];

const surfaces = ["All", ...new Set(routes.map(([surface]) => surface))];

const priorities = [
  "Distinguish temporarily unavailable, missing and unpublished records.",
  "Preserve the selected program across signup and fallback sign-in.",
  "Group report counts by both currency and transaction type.",
  "Replace full-screen action progress with action-local pending and retry.",
  "Use shared color roles, explicit navigation controls and a consistent type scale.",
];

const illustrations = [
  { name: "Public home", action: "Find programs", sections: ["Program search", "Study destinations", "Program picks", "How applying works", "Scholarships and guides"] },
  { name: "Student home", action: "Continue application", sections: ["Next required action", "Current application", "Document checklist", "Messages and saved programs"] },
  { name: "Staff home", action: "Open case queue", sections: ["Urgent case queue", "Role-scoped metrics", "Pipeline", "Recent activity and announcements"] },
];

export default function FrontendAudit() {
  const theme = useHostTheme();
  const [surface, setSurface] = useCanvasState("surface", "All");
  const [query, setQuery] = useCanvasState("query", "");
  const matches = routes.filter(([group, route, sections, behavior]) =>
    (surface === "All" || surface === group) &&
    [route, sections, behavior].join(" ").toLowerCase().includes(query.trim().toLowerCase())
  );
  const controlStyle = {
    background: theme.bg.elevated,
    border: `1px solid ${theme.stroke.primary}`,
    color: theme.text.primary,
    borderRadius: 6,
    padding: "8px",
    font: "inherit",
  };

  return (
    <main style={{ maxWidth: 1000, margin: "0 auto", padding: 20 }}>
      <Stack gap={20}>
        <H1>CheckMyUni front-end redesign</H1>
        <Text tone="secondary">77 route templates across the public website and role-based portal.</Text>
        <section aria-labelledby="priorities">
          <h2 id="priorities" style={{ fontSize: 18 }}>Fix first</h2>
          <ol>{priorities.map((priority) => <li key={priority} style={{ marginBlock: 6 }}>{priority}</li>)}</ol>
        </section>
        <Divider />
        <H2>Home page layouts</H2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(215px, 100%), 1fr))", gap: 12 }}>
          {illustrations.map(({ name, action, sections }) => (
            <section aria-label={name} key={name} style={{ border: `1px solid ${theme.stroke.primary}`, borderRadius: 8, overflow: "hidden" }}>
              <Stack gap={8} style={{ padding: 12, background: theme.fill.secondary }}>
                <Text weight="semibold">{name}</Text>
                <span style={{ color: theme.accent.primary, fontSize: 13, fontWeight: 600 }}>{action}</span>
              </Stack>
              <ol style={{ margin: 0, padding: "8px 12px 12px 30px" }}>
                {sections.map((section) => <li key={section} style={{ paddingBlock: 4, fontSize: 13 }}>{section}</li>)}
              </ol>
            </section>
          ))}
        </div>
        <Divider />
        <H2>Find a route</H2>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          <label style={{ display: "grid", gap: 5 }}>Area
            <select value={surface} onChange={(event) => setSurface(event.currentTarget.value)} style={controlStyle}>
              {surfaces.map((item) => <option value={item} key={item}>{item}</option>)}
            </select>
          </label>
          <label style={{ display: "grid", gap: 5, flex: "1 1 220px" }}>Search by route, section or interaction
            <input type="search" style={controlStyle} value={query} onChange={(event) => setQuery(event.currentTarget.value)} />
          </label>
        </div>
        <span role="status" style={{ color: theme.text.secondary }}>{matches.length} matching templates</span>
        <div>
          {matches.map(([group, route, sections, behavior]) => (
            <details key={`${group}:${route}`} style={{ paddingBlock: 10, borderTop: `1px solid ${theme.stroke.secondary}` }}>
              <summary style={{ cursor: "pointer", overflowWrap: "anywhere" }}>
                <strong>{route}</strong> <span style={{ color: theme.text.secondary }}>· {group}</span>
              </summary>
              <Stack gap={6} style={{ padding: "10px 0 2px 14px" }}>
                <Text weight="semibold">Section order</Text>
                <Text>{sections}</Text>
                <Text weight="semibold">Interaction and acceptance</Text>
                <Text>{behavior}</Text>
              </Stack>
            </details>
          ))}
        </div>
      </Stack>
    </main>
  );
}
