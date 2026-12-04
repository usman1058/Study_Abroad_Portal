# CheckMyUni front-end audit and redesign specification

Audit date · 4 December 2026

The redesign follows three jobs. The public website helps a prospective student choose an option. The student workspace shows the next action and whether it succeeded. The partner and staff workspace helps a user triage cases and finish operational tasks. These surfaces share typography, controls and status language. Their layout density and navigation differ with the job.

## Audit scope and confidence

- Inventory covers 18 public website route templates and 59 portal route templates across student, agency, counselor, manager and super-admin experiences. Dynamic records share a template. The section map also covers loading, error, and missing-page states.
- Findings below cite current source. Repository screenshots, browser logs and the November audit provide historical context. The older audit includes repaired issues such as missing password recovery, unlabeled application controls and the former document dead end. Current source shows password recovery routes, updated application flow and student document access.
- Chromium smoke at 320 CSS px with reduced motion exercised 14 public entry pages and seven signed-out portal pages from existing local builds. All 21 showed a page heading, zero measured horizontal overflow and no captured page errors during the check. The protected portal home redirected to the entry chooser. A follow-up spot check found zero overflow on the public homepage at 1440 px and program catalog at 768 px. A nonexistent program ultimately displayed the missing-program heading with HTTP 200 after streaming, so treat the visible fallback and response status as distinct release checks.
- The local production-mode public build could not resolve its upstream portal hostname during this run. The public browser checks therefore cover shell and fallback behavior where live catalog data is required. Use a seeded, isolated API fixture to verify populated lists, valid detail records, outbound links and submission under controlled success and failure cases.
- Sampled repository captures of the public mobile menu, staff home and student documents. The older public screenshot illustrates the bottom help action competing with page links. The staff capture puts a tall welcome/announcement stack ahead of case work. The student documents capture shows a readable labelled form, with room to make required items and their context easier to find. Treat these screenshots as visual history because the current working tree contains changes newer than the captures.
- Both TypeScript checks passed on the working tree. The local runtime uses Node 25.8.2 while the root package declares Node 24.x. Validate release builds on Node 24.
- Interpret a code-confirmed finding as a behavior established by the current implementation. Visual judgments describe the reviewed evidence. Data-dependent roles, content variants, downstream delivery, screen readers and field performance require the validation matrix below.
- This document is the full-system redesign specification. Product-code rollout proceeds in phases following the acceptance criteria below.

## Findings and fixes

### P1 · Functionality and task completion

1. **An upstream failure can look like a missing program, destination, scholarship or article.** Code-confirmed. The detail fetchers in `apps/website/src/lib/portal.ts:141`, `:164` and `:184` return null for non-OK responses and exceptions. The corresponding detail templates use that result for missing content. The country detail similarly derives missing from an empty destination lookup even when the catalog may be unavailable. Preserve distinct found, missing and temporarily unavailable states through the data layer, page and metadata. Check valid, unpublished, absent, timeout and upstream 5xx separately.
2. **Program context can be lost at signup.** Code-confirmed. `src/components/signup-form.tsx:76` sends a user to bare student login when account creation succeeds but automatic sign-in fails. Carry a validated application destination across that fallback, reuse the same helper for normal login and reset handoffs where applicable, and show the selected program in the auth shell. Normalize repeated query parameters, since `src/app/(auth)/student/signup/page.tsx:11` calls slice on a value declared as a single string and later encodes it as the program identifier. Prove a valid selection survives both initial signup and fallback sign-in. Invalid or ambiguous identifiers should lead to a clear program picker.
3. **Reports repeat global transaction-type counts next to every currency.** Code-confirmed. `src/app/(dashboard)/reports/page.tsx:79–86` groups amount/count by currency while `:117` renders the same aggregate type counts in each currency row. A MYR payment and USD refund can both appear in both rows. Group by currency and type for the card. Compare screen totals and CSV under the same date range, role scope and type filters with a mixed-currency fixture.
4. **Global progress takes over an entire page for local actions.** Code-confirmed. `src/components/route-progress.tsx` monkey-patches fetch, treats mutations as global work, starts a full-screen blur/status after 220 ms and hides through timers or route changes. An upload, send or filter should own its own pending, success and failure state. Keep a thin delayed indicator for slow navigation only. Run overlapping actions, failed responses, cancellation, slow uploads and back navigation.
5. **Public ad formats and dimensions can compete with task content.** Source-supported risk. Public scholarship listing and ad components support intrusive formats alongside inline placements. Define a placement matrix from the design below. Exercise ad enabled, disabled, blocked and slow with a local fixture. Reserve dimensions for inline slots and verify layout shift, sticky CTA collisions, focus and mobile scrolling. Remove interruptive formats from product flows.
6. **Preview websites use production portal wiring.** Code-confirmed. `apps/website/src/lib/portal.ts:80–103` hardcodes the live portal origin for production-mode builds. The public contact proxy in `apps/website/src/app/api/contact/route.ts` reads `PORTAL_API_BASE_URL` separately and defaults to localhost, so read and enquiry traffic can reach different origins. Use explicit allowlisted origins for local, preview and live environments, reuse the origin resolution consistently, and exercise the catalog and application/contact handoffs against isolated preview services.

**Fee display also needs an explicit data contract.** `prisma/schema.prisma:250–260` provides decimal program fees without a per-program currency or billing basis, and `apps/website/src/lib/portal.ts:192–198` formats the default as MYR with zero fractional digits. If the catalog uses multiple source currencies or billing periods, the UI cannot represent them faithfully today. Confirm the actual catalog convention and add explicit currency, billing basis and applicable precision as needed, then test cards, details, comparison and export with matching values.

### P2 · Interface, accessibility and clarity

7. **Public navigation mixes a route with a hover menu.** `apps/website/src/components/site-header.tsx:37–43` uses the same Applications link for route navigation and a hover/focus-within destination panel. Give “Programs” a plain link and “Destinations” an explicit disclosure with expanded state, Escape and focus return. The mobile summary at line 53 contains an outline suppression utility. Chromium computed a solid outline in the build checked. Enter opened the menu at 320 px and Escape left it open. Make focus styling explicit, add Escape handling, make the panel scrollable within the visual viewport and test reduced height and 200% zoom.
8. **The mobile dashboard drawer needs modal behavior.** `src/components/sidebar.tsx:104–105` shows a backdrop and fixed aside. Use a controlled drawer with focus entry, containment and return, Escape, inert background and scroll locking. Retain the desktop sidebar as a normal labelled navigation landmark. Test Tab, Shift+Tab, Escape, resizing and route selection.
9. **Filtered empty results lack useful recovery.** `apps/website/src/app/scholarships/page.tsx:20` uses the same “opportunities are on the way” state for zero filtered matches and an empty catalog. `apps/website/src/app/blog/page.tsx:20–30` omits the tag when deciding whether to feature an article and uses a generic empty feed message. Show active chips, a scoped empty result message and clear-one/clear-all controls. Show a featured article on the unfiltered first page. Keep unavailable distinct from both empty states.
10. **Discovery names describe internal objects.** Public `/applications` is a program catalog while portal `/application`, `/apply` and `/my-applications` are case/workflow routes. Use “Programs” in customer-facing navigation, “Applications” for actual cases, “Start application” for student intent and “Create application” for a permitted staff action. Preserve public deep links across naming changes.
11. **Typography scale differs by app.** Public sets a 100% root and 16.5 px body while portal sets 112.5% globally. Existing Inter and Plus Jakarta Sans are good foundations. Numerous small utility labels, large page intros and high weights make hierarchy vary and can consume space in dense tables. Adopt the explicit scale below and test browser scaling. Avoid squeezing operational data by shrinking fonts.
12. **Color roles drift between surfaces.** Public uses blue-to-violet gradient buttons, portal uses lavender surfaces and violet controls, and dark mode overrides utility classes such as backgrounds and text through selectors. Migrate to shared semantic tokens so action, link, selected and warning look consistent. Existing public placeholder `#78879B` on white is about 3.66:1, and small `slate-400` country counts are a contrast check priority. Verify rendered colors including overlays, disabled states and themes.
13. **Page entrances are plentiful and action feedback is uneven.** Public has blanket section entrances alongside continuous decorative motion styles. Portal animates main children and nested sections, so stacked transforms can delay reading. Both have reduced-motion handling. Replace the blanket entrances with the purposeful motion below and add upload progression, draft-save feedback, selection changes and inline retry states where relevant.
14. **Confirmation behavior differs across tools.** `src/components/ad-unit-library.tsx:36` and `src/components/short-course-studio.tsx:168` use browser confirmations. Reuse one accessible confirmation dialog. Name the affected record, describe consequences, focus Cancel for irreversible actions and restore focus to a logical row/list target.

## Visual system

### Color

Use one accessible brand blue for primary actions and links, neutral backgrounds for reading and work, and semantic status treatments. Keep public destination imagery as the main visual accent. Use a plain white public header and a white or dark neutral workspace shell. Reserve colored fills for selected filters, status badges and compact information callouts.

- **Light foundations** · canvas `#F5F7FB`, surface `#FFFFFF`, text `#17243A`, muted text `#475569`, boundary `#D9E2EF`, form/interactive border `#64748B`.
- **Brand** · primary and text link `#2548B8`, hover `#1C3690`, selected surface `#E9EFFF`, focus ring `#2548B8` with an offset and contrasting separator.
- **Light statuses** · success `#116149` on `#E7F6EE`, attention `#844C0A` on `#FFF2D9`, error `#9C2535` on `#FDE9ED`, info `#2548B8` on `#E9EFFF`. Pair text and icon with color. Use a solid red only for an explicitly destructive primary action.
- **Portal dark** · canvas `#101827`, surface `#182337`, text `#F1F5FC`, muted `#B9C8DD`, boundary `#394862`, interactive border `#8194AF`, link/focus `#A9BEFF`, primary fill `#A9BEFF` with text `#17243A`. Selected surface `#263C70`. Status text on fills · success `#A8E5CA` on `#16392F`, attention `#F7D692` on `#42311B`, error `#FFB2BE` on `#482632`, info `#A9BEFF` on `#263C70`. Persist system/light/dark in the portal and render the initial theme before paint.
- **Calculated contrast** · white on brand blue 7.78:1, muted text on light canvas 7.07:1 and light interactive border on white 4.76:1. The proposed light status pairs range from 6.28:1 to 6.77:1, and dark status pairs from 5.86:1 to 8.89:1. Confirm actual rendered pairings, focus rings and composite surfaces in QA.
- **Migration** · map primary buttons, links, badges and filters to state tokens first. Replace legacy gradient, tinted shadow and hard-coded dark overrides route family by route family. Separate subtle decorative borders from borders necessary to identify an interactive control.

### Typography, spacing and hierarchy

- **Keep Inter and Plus Jakarta Sans.** Inter handles paragraphs, inputs, tables and navigation. Plus Jakarta Sans handles page and section titles. Use 100% root in both apps with relative sizing and preserve browser preferences. Load only required weights and scripts.
- **Public type** · hero 36/42 mobile and 56/62 desktop at 700, inner H1 32/38 to 44/50 at 700, H2 24/30 to 32/38 at 700, H3 18/25 at 650, body 16/26, intro 18/29, metadata 14/21. Use a 65–72 character article measure.
- **Portal type** · H1 28/34 mobile and 32/38 desktop at 700, H2 22/28 and H3 17/24 at 650, body/forms 16/24, table values 14/21 and metadata 14/20. Use tabular numerals for totals and dates and right-align numerical columns where comparison matters. Use sentence case and keep helper text adjacent to its control.
- **Layout** · spacing steps 4/8/12/16/24/32/48/64 px. Public max width 1,200 px with 16/24/32 px gutters. Portal workspace 1,440 px max for queues, 720 px for single-column forms and 960 px for article editing. Page headers contain breadcrumb when useful, title, key context and one primary action. Use 8 px controls and 12 px cards, 44 px touch targets for recurring actions. Start at 320 px and use 640/1024/1280 px layout thresholds based on available room.
- **Responsive** · show a single column of results and grouped mobile record summaries. Where side-by-side comparison is essential, use a labelled scrollable table region and expose the full record through a link. Reserve safe area for sticky CTAs and place help inside the menu or footer on narrow screens. All filters retain their state in the URL where applicable.
- **Content** · use a real destination image or campus photo with descriptive alt when informative. Publish counts from verified data, and show fee currency/basis, date/timezone and clear missing-data text. Staff metrics state date range, scope and denominator.

### Motion and feedback

- **Controls** · 120–150 ms color and border transition. Button label changes immediately on action. Use a small inline spinner only after about 150 ms. Keep disabled/pending copy descriptive and avoid repeated submissions.
- **Overlays** · 180–220 ms drawer slide with scrim fade, 140–180 ms menu fade/4 px translate, 140–180 ms dialog fade. Set focus as the overlay opens and restore it as it closes. Use opacity-only or immediate states with reduced motion.
- **Results and status** · 120–160 ms result crossfade without hiding usable previous results. Announce counts after a completed filter, animate disclosure chevrons 140 ms, and use a 150–180 ms transition for a saved checkmark or review-status update. Toasts supplement inline status, expire only for noncritical information, and never move focus.
- **Long work** · show determinate byte progress for uploads where measurable, otherwise an indeterminate inline indicator and text. Keep editor and draft content stable during save and retry. After a wizard step succeeds, update the step label, move focus to the new heading and optionally fade content in over 160 ms.
- **Public hero** · optional single 200 ms image fade after decode in reserved space. Key content and first action render immediately. Keep advertisements static with manual controls where needed and remove decorative loops. Avoid animation on laws/policies, report figures and dense list transitions.

## Navigation and shared templates

- **Public** · Programs · Destinations · Scholarships · Guides · Help, with a clearly named “Sign in” and contextual “Start application.” Help contains process, FAQ and contact. Partner access stays visible in the footer/menu and partner landing. Breadcrumbs on detail pages preserve useful query context on back navigation.
- **Student** · Home · Explore (Programs, Scholarships, Short courses) · My applications · Documents · Messages. Shortlist and Payments are secondary tasks surfaced in context. Account menu contains Profile, Settings and Sign out. Home prioritizes one next task and the most current application.
- **Partner and staff** · Home · Cases (Applications, Documents, Leads) · Catalog (Programs, Universities, Scholarships, Courses) · Finance (Payments, Transactions, Commissions, Reports) · Administration (Users, Blog, Ads, Settings). Scope each group by actual permission. Include role and organization context in a single location.
- **State contract** · every feature uses initial loading, updating, empty, filtered empty, unavailable, permission denied where appropriate, saved/success, validation and retry. Build shared page header, filter toolbar, empty state, status badge, record summary, responsive table, dialog, form footer and locale-aware money/date presentation.
- **Monetization** · mark inline slots “Sponsored,” reserve a responsive slot only when enabled, place below useful content, and ensure blocking or a timeout leaves the page usable. Exclude auth, applications, forms, documents, classroom, finance and account settings from intrusive formats. Keep operational announcements separate from commercial placements.

## Page-by-page redesign

Each route lists the intended section order, followed by the behavior or motion that matters most. Apply shared state, typography, color and layout rules to every template.

### Public

#### `/`

Lead with a program search by keyword and optional destination → three destination tiles → curated program picks → three application steps → scholarship and guide links → advisor contact.

Optional image fade. Search is usable on first paint, and counts derive from catalog data.

#### `/applications`

Programs heading and count → keyword search → country/level/field filters and active chips → comparable cards → pagination and advisor fallback.

Results crossfade. Show search at 320 px with filters in a drawer, and preserve filter history and sort.

#### `/applications/[id]`

Breadcrumb → program and university → cost/intake/duration summary → requirements → application steps and official links → related programs.

Static content and responsive Apply action. Preserve selected program through authentication and distinguish unavailable, missing and unpublished.

#### `/destinations`

Short country chooser → country tiles with real imagery and program counts → browse-all or ask-advisor option.

100–150 ms focus/hover border. Show healthy empty and unavailable separately.

#### `/destinations/[country]`

Country photo and verified summary → jump links → matching programs with filters → universities → local guide and support.

Optional hero-image fade. Keep filter pagination scoped to the country and provide photo fallback without layout shift.

#### `/scholarships`

Award heading → keyword, country, level, deadline and category → visible chips → award list with amount, eligibility and deadline → pagination.

Result crossfade. Give filtered empty a reset action and use closing date as an eligibility signal.

#### `/scholarships/[slug]`

Award name/provider → amount, type and deadline → eligibility checklist → linked programs and universities → official application link → related guide.

Status update only. Mark expired and unknown deadlines separately, and provide provider verification and fallback contact.

#### `/blog`

Guides overview → search and topic/tag chips → featured item on unfiltered page one → recent posts → pagination.

Result crossfade. Tag-only filtering suppresses featured promotion and exposes an editable active tag.

#### `/blog/[slug]`

Breadcrumb → title, author, publish/update date → cover and summary → contents when long → article → contextual program/scholarship → related guides.

Gentle disclosure for contents on mobile. Keep reading clean and place titled sponsored units between sensible sections.

#### `/about`

What CheckMyUni does → who it serves → verified service scope and team/contact details → how data is maintained → advisor action.

Static content. Substantiate trust claims with maintained sources or evidence.

#### `/how-it-works`

Choose a program → check requirements → create or resume application → submit and track → what advisors can help with → next action.

Disclosure for expanded explanations. Link each step to the exact workflow.

#### `/faq`

Search or jump to topics → application, funding, accounts and contact Q&A → escalation link.

140 ms disclosure and visible focus. Open deep-linked answers and maintain keyboard operation.

#### `/contact`

Help choices and availability → form with clearly required inputs → privacy note → confirmation and contact fallback.

Inline sending, error and success. Keep values after errors and explain what follow-up to expect without naming internal tools.

#### `/get-started`

Student and partner choices → separate Sign in/Create account actions → program context when present → role-selection help.

Only control feedback. Fit the core choices above secondary copy and retain referral context.

#### `/partners`

Who should partner → partner workflow and responsibilities → onboarding and review expectations → sign in/apply → contact for existing partners.

Simple FAQ disclosure. Distinguish support from onboarding.

#### `/privacy`

Effective and updated dates → contents → data categories, purpose, recipients, retention, rights and contact.

Static. Confirm policy text with the owner and link to the contact channel.

#### `/terms`

Effective date and contents → service scope → account responsibilities → application/fee terms → support and dispute sections.

Static. Publish owner-approved wording with anchored headings.

#### `/cookies`

Date → essential/optional cookie categories and third parties → preference settings and privacy link.

Immediate preference status. Show controls consistent with actual deployed behavior.

### Account

#### `/`

Compact sign-in chooser → Student and Partner/staff links → new account and public-site return → help.

Control feedback only. Preserve permitted intended destination through session expiry.

#### `/student/login`

Sign in heading → selected program context if relevant → credentials and password help → create account → support.

Inline pending/errors and focus error summary. Preserve safe next destination.

#### `/student/signup`

Create account heading → selected program if provided → identity, contact and password → consent links → sign-in switch.

Inline validation and success. Keep program context on fallback sign-in and prevent duplicate submission.

#### `/partner/login`

Sign in to partner workspace → credentials/verification step → reset → onboarding and support links.

Inline pending and verification feedback. Give approved/pending users appropriate next actions.

#### `/partner/signup`

Partner onboarding heading → organization, applicant and required evidence → review summary → privacy → submitted acknowledgement.

Group-level validation and save feedback. Match evidence requests and expected review steps to actual policy.

#### `/forgot-password`

Email and account context → Send reset link → neutral submitted state → return to sign in and support.

Inline pending and status. Exercise valid address, unknown address and delivery failure using fixtures.

#### `/reset-password`

New password and checklist → confirm → success and role-appropriate sign in → expired-link recovery.

Immediate checklist changes and success status. Test expired, used, invalid and valid links.

#### `/two-factor/setup`

Setup purpose → QR and manual key → verification code → backup/recovery guidance where supported → return destination.

Inline verification state. Ensure QR has a copyable equivalent and keyboard/assisted completion.

#### `/invite/[token]`

Who shared it and access context → activation or scoped read-only case summary → documents/shortlist/payment sections as permitted → support.

Static record and inline activation. Provide revoked/expired guidance and distinguish invite types.

### Student

#### `/student-home`

Next required action → active case and stage → awaiting work checklist → quick actions → course or advisor updates.

Save/status transitions only. For a new account, start with Explore or Start application.

#### `/apply`

Chosen program → step rail → profile, documents and review steps → draft status → confirmation and next action.

Step fade and named save/upload feedback. Resume the exact saved step and keep required documents linked to the selected case.

#### `/my-applications`

Current action → Draft and Submitted views → case cards with dates, stage, documents and linked actions → next steps.

Status updates and tab result transition. Make stage and next action clear even with multiple cases.

#### `/my-shortlist`

Saved count and compare action → ordered records → same-basis comparison → add, remove, share or export.

Selection count and dialog transition. Explain comparison limit and validate destination access for share links.

#### `/documents`

Student variant has requirements by application, upload, status/rejection reason and replacement. Staff variant has queue, filters, document preview and review history.

Inline upload progress and status change. Keep failed input and test very long filenames and touch targets.

#### `/messages`

Conversation context and unread marker → chronological thread → labelled composer → next help option.

Inline pending/sent/failed. Keep draft on failure, keep focus stable and scroll to newest only when appropriate.

#### `/payments`

Student variant has next balance/receipt action, transaction history and review state. Staff variant has scoped totals, filters and ledger rows.

Status only. Separate refunds, fees and currency, and match details to the source ledger.

#### `/profile`

Profile completeness and missing items → contact and identity → education history → save and account links.

Field validation and save state. Warn about unsaved changes and skip irrelevant blank sections.

#### `/settings`

Preferences → security/password → account details → role-specific portal settings with discrete save controls.

Immediate theme preview, explicit save outcomes. Keep account and global settings visually separate.

### Catalog

#### `/programs`

Program count and role-specific action → URL filters and chips → results → pagination → selection/export where appropriate.

Results and selection feedback. Preserve selection when paging and keep mobile bulk bar within safe area.

#### `/programs/new`

University identity → degree and subject → fee/currency and dates → admissions → preview → create.

Section validation and save status. Show created record, and keep inputs on duplicate/validation errors.

#### `/programs/[id]`

Program and institution → key facts → fees and intakes → admissions → related courses → Apply/Save or authorized edit/export.

Inline save feedback. Link to analytics only in authorized contexts.

#### `/programs/[id]/analytics`

Program context and period → applications and conversion denominator → stage counts → permitted case links → export.

Static data and filter update. Add textual chart summary and account for zero denominator.

#### `/universities`

Search and country filters → university list with active status and program counts → add and pagination.

Inline save/result update. Make admin actions secondary to opening a record.

#### `/universities/[id]`

University identity and lifecycle state → official links → associated programs → role-permitted edit and related records.

Save feedback. Handle missing imagery and inactive university associations.

#### `/scholarships`

Scholarship filters → deadline/status and linked institution rows → open or manage award → pagination.

Result update. Split active, upcoming, expired and filter no-match states.

#### `/scholarships/new`

Award/provider → value/currency → eligibility/deadline → linked entities → official destination → preview/create.

Inline validation. Preserve incomplete edits on failures.

#### `/scholarships/[id]`

Award and deadline → eligibility → universities/programs → application and official links → authorized edit.

Status update only. Distinguish portal action and provider workflow.

#### `/scholarships/[id]/edit`

Current status and preview → award, eligibility, linked records and dates → save/discard.

Save feedback and guarded unsaved exit. Verify edits propagate to public visibility as intended.

#### `/search`

Keyword → advanced criteria → result count, filters and sorting → compact table/cards → pagination or explicit cap.

Result update and validation. Define use cases shared with Programs and keep back links to active filters.

### Learning

#### `/short-courses`

Explore/My courses and role actions → filters → upcoming classes and progress → course cards and receipt review link for staff.

Results and enrollment status updates. Include date, time zone, mode and price on cards.

#### `/short-courses/new`

Basics → pricing and payment → cohort and schedule → publishing preview → create.

Saved feedback and step reveal. Identify requirements for publication and prevent accidental live release.

#### `/short-courses/[id]`

Course title and outcomes → schedule and price → enrollment/status → classroom sections or syllabus → support.

Status only. Give different primary actions to eligible, pending, enrolled and withdrawn students.

#### `/short-courses/[id]/edit`

Publishing status → course setup → course content/schedule links → preview and save → archive action.

Inline save, confirmation for destructive changes. Preview student visibility.

#### `/short-courses/[id]/enroll`

Course summary → personal details → cost and payment steps → receipt where required → review and submit.

Step transition, upload progress and submit status. Support free/paid and retry without duplicate enrollment.

#### `/short-courses/[id]/enroll/confirmation`

Enrollment status → order/course summary → receipt state → next available action and help.

Brief state confirmation. Classroom access aligns with current entitlement and review.

#### `/short-courses/[id]/classroom`

Course navigation → next session and join state → recent materials → announcements and support.

Action feedback only. Show session timezone and preview role-specific empty states.

#### `/short-courses/[id]/classroom/sessions`

Timezone and upcoming/past session groups → join/add-to-calendar → staff schedule editor.

Disclosure and save feedback. Keep dates stable and handle canceled/rescheduled sessions.

#### `/short-courses/[id]/classroom/materials`

Sections or topics → publish state and file type → preview/download → staff upload and reorder.

Upload progress and inline save. Show file unavailable and retry states.

#### `/short-courses/[id]/classroom/students`

Authorized roster → enrollment filters → student and receipt states → review actions.

Filter/status update. Keep private roster context clear and maintain permissions.

#### `/short-courses/reviews`

Pending queue → status and date filters → receipt preview and match → approve/reject with reason → history.

Status feedback and confirmation. Disambiguate receipt submission, review, approval and access.

### Operations

#### `/home`

Workspace title and role → urgent work queue → core scoped KPIs → pipeline and recent cases → tools → announcements.

Static metrics and inline filter updates. Fit the first actionable queue above the fold on mobile.

#### `/application`

Applications title and create action → stage filters and count → owned/scope-aware records → pagination.

Result update. Move create interaction out of the listing flow and keep staff/stage context visible.

#### `/application/[id]`

Student/program identity and stage → next action → timeline → documents and payments → communications → history.

Status transition and confirmation for terminal stages. Restore focus after the update.

#### `/visitor-form`

Incoming leads and status filters → lead rows and assignment → details with contact and follow-up history → archive.

Status updates. Make the action owner, channel and next follow-up clear.

#### `/partner-commissions`

Rate/earnings context → payment currency and period → eligible programs → status and drill in.

Filter update only. Define thresholds and label estimated versus realized values where supported.

#### `/transaction`

Currency-aware ledger summary → date/type filters → amounts, references and status → recorded transaction detail/export.

Inline save and confirmation. Keep reconciliation controls available on mobile and explain pagination.

#### `/reports`

Date, scope and filters → key metrics and denominators → pipeline/trend → currency breakdown → accessible data and CSV.

No animated counters. Fix per-currency counts and match export to view.

#### `/users`

Directory with role/scope → filter/search → user rows and actions → separate invitations view → create user.

Filter update and new-account confirmation. Make privileged actions a dedicated, clearly labelled path.

#### `/users/[id]`

Account identity and role → scoped overview → student applications, documents and shortlist where applicable → people/assignment and history.

Save status. Match headings and actions to role and avoid empty contact links.

#### `/users/[id]/analytics`

Student identity and period → application stages → relevant payments and learning → matching records and scope.

Static data. Give empty/zero states and truthful currency/denominator labels.

### Publishing

#### `/blog`

Blog Studio tabs → status filters and search → content queue → preview/edit → primary new draft action.

Result and publishing-status updates. Distinguish a draft from a live article.

#### `/blog/new`

Title and slug → editor → media and related records → SEO → preview → draft/schedule/publish actions.

Autosave status and image progress. Preserve text after failed save and clearly label publish.

#### `/blog/[id]/edit`

Live/draft state and update metadata → editable article → links/media → SEO → preview → update or schedule.

Save status, with confirmation for destructive or visibility changes.

#### `/blog/schedule`

Timezone and date range → calendar plus accessible list → upcoming slots → slot detail and reschedule/queue controls.

Filter update and inline save. Show collision, retry, queued and published states.

#### `/blog/ai`

Planning inputs → suggested topics → editable brief → approve into a draft or slot → recent activity.

Job progress, retry and long-running status. Preserve manual edits and require review before publication.

#### `/blog/settings`

Provider, model and configuration → connection test and result → defaults → save history or status.

Inline connection and save feedback. Keep credentials masked and clearly distinguish saved versus tested.

#### `/advertisements`

Dashboard announcement management → audience, status and date filters → list and preview → create announcement.

Inline status and preview. Identify scoping and schedule before saving.

#### `/advertisements/placements`

Page and slot directory → device preview → permitted formats and dimensions → enable/save → real-page verification.

Preview changes without content reflow. Show disabled and conflicting options.

#### `/advertisements/units`

Unit library → format, dimensions and provider filters → edit/preview → placement usage → safely delete.

Dialog and save status. Explicitly identify placements affected by a deletion.

## Shared boundaries

- **Public loading** · keep header and footer stable and reserve dimensions for the hero or result skeleton. Include a single polite status, and avoid skeletons that mimic every decorative detail.
- **Portal loading** · preserve the active shell and sidebar, render a template-specific skeleton in the content area, and avoid multiple loading announcements.
- **Public missing page and program missing state** · explain what could not be found, provide relevant search/back links and return a true missing status where supported before streaming. Verify missing and upstream failure separately.
- **Portal missing and error states** · retain navigational context where possible. Show retry, a safe workspace return and a reference ID for support if available. Handle route errors and global fallback separately. Access-denied screens use a role-appropriate action and help link.

## Implementation sequence

1. **Release blockers and baseline** · lock a local test fixture for roles, program details and fees, paid/free classroom states, mixed transactions and publishing. Fix detail response semantics, application handoff, report bucketing and preview environment wiring. Add acceptance checks to each issue and capture baseline screenshots before changing the shell.
2. **Foundations and navigation** · define semantic tokens and typography, then update buttons, fields, focus, status, dialogs, lists, pending states and both app shells. Roll through responsive, light/dark and reduced-motion checks before migrating feature pages. Replace the global action overlay after local feedback exists on critical workflows.
3. **Public discovery and auth** · update home, program/destination results and details, scholarships and guides, then support, legal, partner and auth. Test inbound URLs and program context across site-to-portal actions. Keep original slugs working. Wire ads after mobile layout and reader flow pass.
4. **Student experience** · deliver next action and empty account guidance, then apply/drafts, case tracking, documents, messaging, shortlist and payments. Finish courses and account preferences after shared submission/status primitives are stable. Validate the whole apply-to-submit and receipt-to-classroom paths.
5. **Staff and partner operations** · move queues, case details, program/university/award management, users and finance onto the new patterns. Extend to the course studio, publishing and ad tools. Check that visibility and totals match the signed-in role throughout.
6. **Release audit** · compare screenshots against baseline, verify application and account continuity, confirm external links and responsive behavior, and review Core Web Vitals against baseline. Roll out by surface behind deployment controls where available. Keep original URL and data constraints intact and retain a release rollback point.

## Verification matrix and release criteria

- **Viewport and input** · check 320, 390, 768, 1024 and 1440 CSS px, 200% zoom, keyboard, touch, light/dark and reduced motion. No unintentional page-wide overflow, overlapping controls, offscreen focus, blurry/cropped important content or inaccessible actions. Check long institution names, labels, money and non-English names. Test Chrome, Firefox and Safari-family browsers.
- **Accessibility** · run an automated scan, then manual keyboard, focus order, screen-reader announcements, error recovery and modal checks. WCAG 2.2 AA target includes 4.5:1 normal text, 3:1 qualifying large text and required UI boundaries, no entirely obscured focused control and applicable 24 CSS px minimum targets subject to the standard’s exceptions. Use 44 px as the design target for recurring touch actions. [WCAG 2.2](https://www.w3.org/TR/WCAG22/)
- **Public** · verify search → filtered catalog → detail → auth → the same selected program. Check no-match, missing, unavailable, ad-blocking, broken imagery and history. Verify contact using test delivery and distinguish validation, timeout and retry.
- **Student** · new/returning accounts, draft/resume, attachment validation/upload/reupload, submission, notifications, scoped messages, shortlist compare/share, payment/refund and short-course free/paid/receipt approval/access. Failed or repeated requests should leave records and form state coherent.
- **Staff and partner** · role-specific nav and page permissions for agency, counselor, manager and super-admin. Exercise user invites, lead follow-up, document review, status transitions, catalog CRUD, reporting/CSV, course materials, publishing, scheduling and ad previews against isolated fixtures.
- **Performance** · baseline and compare each key template using lab traces, then check field data at the 75th percentile. Target LCP ≤2.5 s, INP ≤200 ms and CLS ≤0.1. Measure public pages with representative artwork and ads and portal screens with populated tables. [Core Web Vitals thresholds](https://web.dev/articles/defining-core-web-vitals-thresholds)
- **Product measurement** · baseline public search-to-detail and detail-to-portal conversion, student draft-to-submit and document replacement completion, and staff median time to resolve a case action. Treat improvement targets as provisional until baseline and sufficient sample sizes exist. Use event IDs and categories that omit personal content.
