# CheckMyUni public website — Stitch redesign blueprint

Use this file as the full product and layout brief for a redesign in Google Stitch. It describes the public CheckMyUni website on `checkmyuni.com`, not the signed-in student or partner portal. The public website helps visitors explore real programs, destinations, scholarships, and support, then hands them off to the secure portal when they are ready to register or apply.

## Product goals

1. Help a student find a suitable study destination and program quickly.
2. Explain how CheckMyUni supports a student from exploration to application.
3. Make scholarship information easy to browse and verify.
4. Offer a clear pathway for education consultants and institutional partners.
5. Convert visitors into an enquiry or a portal account without suggesting that a public listing is itself an application.

Design for prospective international students first, with a visible secondary path for parents/advisors and education partners. Use plain language and explain unfamiliar admissions terms.

## Brand and visual direction

- Create a polished, trustworthy education brand: editorial, welcoming, clear, and current. Avoid a generic travel-agency look and avoid a crowded dashboard aesthetic.
- Retain the CheckMyUni logo and its recognizable deep navy, blue, violet, and restrained warm accent. Use warm off-white surfaces, dark navy headings, blue primary actions, and violet or amber sparingly.
- Use Plus Jakarta Sans or a similar confident display face for headings and Inter or a comparable highly readable sans serif for body and UI text.
- Establish a consistent type scale: large but controlled page headings, readable 16–18 px body copy, 14–16 px controls, and clear 12-column desktop alignment. Give content generous whitespace and a comfortable reading width.
- Build a small reusable system: buttons, navigation links, destination cards, program cards, scholarship cards, filter controls, breadcrumbs, metrics, accordions, alerts, and form states.
- Destination cards use a consistent image ratio and equal height in each row. Show the country name, useful program/university facts, a short subject-area preview, and a clear action. Do not show visible copy such as “travel photo of Italy,” image descriptions, or photo-credit text on the cards.
- Use real, CMS-managed or portal-managed imagery where available. If a real image is unavailable, use a neutral visual fallback. Do not invent universities, statistics, rankings, testimonials, partnerships, award details, or student outcomes.
- Make color contrast, focus states, keyboard access, touch targets, reduced motion, image alt text, and form errors part of the design from the beginning.

## Site map and global navigation

### Main desktop header

Place the logo at the left. Keep the header compact, aligned, and sticky without consuming too much vertical space.

Navigation order:

1. **Study programs** — the label itself links to `/applications`. Hover or keyboard focus opens a country panel. List the active countries from the live catalog; each country links to `/destinations/[country]`. Include “All destinations” → `/destinations` and “Browse all programs” → `/applications` in the panel.
2. **Scholarships** → `/scholarships`.
3. **How it works** → `/how-it-works`.
4. **For partners** → `/partners`.
5. **Resources** — dropdown with “Guides and articles” → `/blog` and “Frequently asked questions” → `/faq`.
6. **About** → `/about`.

Right-side actions:

- Primary: **Get started** → `/get-started`.
- Secondary, visually quieter: **Portal sign in** → `https://portal.checkmyuni.com/`.
- Keep **Contact** easy to find in the footer and as a CTA on relevant pages; it does not need to compete with every main navigation item.

The country panel under Study programs should be a tidy, readable dropdown/mega-menu with country names and an optional program count. It must work on hover and keyboard focus. Clicking “Study programs” must still navigate directly to `/applications`; clicking a country opens that destination’s page.

### Tablet and mobile header

- Keep the logo left and a labeled menu button right. Do not shrink desktop navigation until it becomes crowded; switch to the menu before links collide.
- The mobile menu is a full-width or right-aligned panel with large tap targets. Keep “Get started” and “Portal sign in” visually distinct at the bottom.
- “Study programs” remains a direct `/applications` link. Show “Browse by country” as an expandable subsection inside the mobile menu. Country links go to `/destinations/[country]`; “All destinations” goes to `/destinations`.
- Close the menu after navigation. Preserve visible focus and current-page states.

### Footer

Use a clear multi-column footer that collapses into accordions or stacked groups on mobile:

- Explore: Study programs, Destinations, Scholarships.
- How we help: How it works, For partners, About, Contact.
- Resources: Blog, FAQ.
- Account: Get started, Portal sign in.
- Legal: Privacy, Terms, Cookies.
- Include the CheckMyUni wordmark, a short factual description, verified contact details, and only social links that are actually configured.

## Homepage (`/`) — section-by-section skeleton

### 1. Header

Use the global navigation described above. Keep its proportions balanced with the logo; the menu should not feel wider or taller than the content it serves.

### 2. Hero: clear promise and next steps

- Eyebrow: “Study abroad, with a clearer next step.”
- H1: “Find a study program that fits your future.”
- Supporting text: explain that students can compare real programs by destination and get help understanding the application process.
- Primary button: **Explore study programs** → `/applications`.
- Secondary button: **Browse destinations** → `/destinations`.
- Text link: **Talk to an advisor** → `/contact`.
- Visual: one strong, authentic education-focused image or restrained collage. Avoid text baked into images and avoid invented badges or stats.
- Optional trust cues: only factual, supportable service qualities such as “Clear program information” and “Step-by-step guidance.”

### 3. Live snapshot strip

Show a short row of real, current catalog figures, such as live program count and destination count, only when the data is available. If a number is unavailable, omit it; never fabricate it. Keep this a compact strip, not three oversized cards.

### 4. Explore by destination

- Heading: “Choose where you want to study.”
- Short explanation: selecting a country opens universities, study areas, and programs for that destination.
- Show a responsive grid of equal-height country cards using the managed country imagery.
- Each card contains: country name over image, program count, university count, optional city count, a short subject-area preview, and **Explore programs** → `/destinations/[country]`.
- Add **View all destinations** → `/destinations`.
- Do not print descriptive photo text or photo credits on the card.

### 5. Find a program

- Heading: “Search programs that match your plans.”
- Offer a quick search with keyword, country, and study level; submit to `/applications` with query parameters.
- Include **Browse all programs** → `/applications`.
- Keep the quick search compact; the complete filter set belongs on the catalog page.

### 6. How the process works

Use three numbered steps with concise copy:

1. **Explore options** — compare destinations, universities, and programs.
2. **Get guidance** — discuss goals and questions with the CheckMyUni team.
3. **Apply with clarity** — create an account and manage documents and progress in the secure portal.

Button: **See how it works** → `/how-it-works`.

### 7. Scholarships preview

- Heading: “Explore funding options.”
- Show a small selection of current, real scholarship records with provider, eligible destinations, award summary, and deadline when present.
- Button: **View scholarships** → `/scholarships`.
- Make it clear that eligibility and deadlines should be confirmed with the official provider.

### 8. Student and partner pathways

Use two clearly different but balanced pathways:

- **For students** — understand the next step, create a portal account, or speak to an advisor. Button: **Get started** → `/get-started`.
- **For education partners** — understand the collaboration model and enquire. Button: **Partner with CheckMyUni** → `/partners`.

Do not claim partner benefits or commercial terms that have not been approved.

### 9. Helpful answers preview

Show three or four common questions with short answers or accordion previews. Button: **Visit the FAQ** → `/faq`.

### 10. Closing CTA and footer

Use a warm, concise close: “Not sure where to begin? Talk through your options.” Buttons: **Contact an advisor** → `/contact`; **Explore programs** → `/applications`. End with the global footer.

## Page templates

### Destinations index (`/destinations`)

- Breadcrumb and a clear H1: “Choose a study destination.”
- Short introduction and, if available, live count of destinations with programs.
- Optional destination search.
- Equal-height responsive country card grid.
- Each card links to `/destinations/[country]` and shows the same information hierarchy as the homepage cards.
- Empty, loading, and catalog-unavailable states with a link to `/applications` or `/contact`.

### Destination detail (`/destinations/[country]`)

- Breadcrumb: Home → Destinations → Country.
- Country heading and brief useful introduction.
- Compact facts: programs, universities, cities, study levels where available.
- Popular study areas and a country-specific program list.
- Filters for level/field where useful; each program links to its detail page.
- CTA: **Ask about studying in [Country]** → `/contact` or the account handoff where appropriate.
- Related destinations and **All destinations** link.

### Study programs catalog (`/applications`)

- Heading and short explanation.
- Search field plus filters for multiple countries, study level, and program area/faculty.
- Country selection should be an accessible checkbox list or selected chips, not a tiny multi-select that requires Ctrl-click. Show selected filters clearly and allow each to be removed.
- Buttons: **Apply filters**, **Reset**, and pagination controls that preserve every selected country and filter.
- Results summary, readable program-card grid, and clear no-results/error states.
- Program cards show program name, university, country/city, level, subject, tuition and intake details when available. Use a consistent hierarchy and do not overload cards with every field.

### Program detail (`/applications/[id]`)

- Breadcrumbs and title block: program, university, destination, level/subject.
- Primary facts: tuition, intake, duration, location, and application fee when supplied by catalog data.
- Main content: overview, entry requirements, required documents, intakes, and visa-related facts if present.
- Sticky or repeated action panel: **Start an application** → `/get-started`, plus a quieter **Ask a question** → `/contact`.
- Explain that application management continues in the secure portal. Never expose private student data.
- Related programs from the same destination or subject area.

### Scholarship listing (`/scholarships`)

- Heading, concise context, search and filters for destination, category, and study level.
- Real scholarship cards with provider, value/type, eligible destination, and deadline when available.
- Clear “confirm with provider” note; no invented eligibility language.
- Empty, loading, and unavailable states. Link to `/contact` for help.

### Scholarship detail (`/scholarships/[slug]`)

- Breadcrumb, scholarship name, provider, and factual summary.
- Sections: award details, eligibility, deadline, eligible universities/programs, and official application link when provided.
- Make the deadline and source easy to find. Include a date/eligibility verification note.
- CTA to official provider link if available; otherwise **Ask for guidance** → `/contact`.

### How it works (`/how-it-works`)

- Explain the student journey from initial research to portal-managed application.
- Numbered stages: discover, compare, talk to an advisor, prepare documents, manage the application in the portal.
- Set expectations about what the public website does and what requires a portal account.
- Include a practical checklist and FAQ links if the information is confirmed.
- CTA: **Explore programs** → `/applications`; **Get started** → `/get-started`.

### Partner page (`/partners`)

- Separate the partner value proposition from the student message.
- Explain who the partnership is for and the enquiry process using approved facts only.
- Use a concise benefit list, collaboration steps, and a partner enquiry CTA → `/contact` with partner intent selected.
- Avoid invented commission rates, logos, partner names, or performance metrics.

### About (`/about`)

- Mission, service approach, what students can expect, and how the portal and public catalog work together.
- Use only verified team/company details and approved photography.
- CTA to programs and contact.

### Blog and article (`/blog`, `/blog/[slug]`)

- Blog index: featured article, category/search filters, recent articles, pagination.
- Article page: readable title/author/date, table of contents for long pieces, body, related articles, and relevant program/scholarship links.
- Keep ads clearly separated from editorial content and preserve a comfortable reading column.

### Contact (`/contact`)

- Tell visitors what they can ask about and how the team will respond using only confirmed response expectations.
- Form fields: name, email, phone (optional if not required), topic, destination/program (optional), message, consent where legally required.
- Button: **Send enquiry**. Include visible required-field labels, inline errors, submit status, and success confirmation.
- Show verified contact channels and a clear privacy link.

### FAQ (`/faq`)

- Group questions by choosing a destination, programs/eligibility, scholarships, application process, portal/account, and partners.
- Use keyboard-accessible accordions and search only if the FAQ volume supports it.
- Link each answer to the relevant catalog page or contact path.

### Get started (`/get-started`)

- Explain the account handoff before asking the visitor to choose.
- Two clear choices: **I’m a student** and **I’m an education partner**. Each continues to its correct secure portal entry route.
- Show **Already have an account? Portal sign in**.
- Do not recreate the authenticated portal inside the public website.

### Legal pages (`/privacy`, `/terms`, `/cookies`)

- Minimal, readable legal-document layout with a clear title, last-updated date when approved, table of contents for long documents, and contact link.
- Use approved legal text only; do not invent policy commitments.

## Shared UI and behavior requirements

- Use a consistent max-width content container, generous section spacing, and a responsive grid: one column on phones, two on tablets, and two/three where the content supports it on desktop.
- Keep related controls grouped. Use labels above fields and visible active-filter states.
- Cards in the same grid row share consistent image ratios, title placement, and bottom-aligned actions.
- Provide distinct skeleton/loading, empty, error, and success states. Never leave an unexplained blank panel.
- Country, program, and scholarship data are dynamic and portal-managed. Design for missing optional values and stale deadlines.
- Preserve the route map and intended links exactly as written. Use the existing secure portal for sign-in, profile, documents, and application tracking.
- On mobile, keep the primary action easy to reach, collapse long filters into an expandable panel, and avoid horizontal scrolling except inside intentionally scrollable tables.

## Stitch deliverables to generate

Create a cohesive responsive website system and high-fidelity screen designs for:

1. Homepage at desktop, tablet, and mobile widths.
2. Desktop and mobile navigation, including the Study programs country menu.
3. Destinations index and one country detail template.
4. Programs catalog with multiple country filters selected, and a no-results state.
5. Program detail page.
6. Scholarship listing and scholarship detail.
7. How-it-works and partner pages.
8. Blog index/article, contact form, FAQ, and get-started choice page.
9. Reusable components and states: destination card, program card, scholarship card, filter checkbox/chip, accordion, form validation/success, pagination, empty/error state, and footer.

Show realistic content hierarchy and believable sample labels, but mark all factual metrics, universities, scholarship amounts, deadlines, partner proof, and testimonials as data-driven placeholders unless supplied. Do not make up brand claims.

## Copy-ready Google Stitch prompt

```text
Redesign the CheckMyUni public study-abroad website at checkmyuni.com. This is a public marketing, program-discovery, scholarship, and enquiry website. It is separate from the secure student/partner portal at portal.checkmyuni.com. Do not design a logged-in dashboard.

Design a polished, trustworthy, welcoming education brand for prospective international students, with a clear secondary pathway for education partners. Retain the CheckMyUni logo and recognizable deep navy/blue identity, with warm off-white surfaces and restrained violet/amber accents. Use readable typography, generous spacing, clear hierarchy, accessible contrast, visible focus states, and consistent responsive grids. Avoid a generic travel-agency look, tiny text, clutter, fake badges, fake metrics, invented testimonials, invented partner logos, or unsupported claims.

GLOBAL HEADER: logo at left; Study programs, Scholarships, How it works, For partners, Resources, About; right-side Get started primary button and quieter Portal sign in button. Study programs itself must link to /applications. On desktop hover/focus over Study programs opens a country menu populated by real active countries. Country links open /destinations/[country], with All destinations -> /destinations and Browse all programs -> /applications. On mobile use a labeled menu button with an expandable Browse by country section. Keep the header compact and aligned. Footer groups: Explore, How we help, Resources, Account, Legal.

HOMEPAGE SECTIONS, IN THIS ORDER:
1) Header.
2) Hero with a clear study-abroad promise, concise explanation, authentic education imagery, primary Explore study programs -> /applications, secondary Browse destinations -> /destinations, and Talk to an advisor -> /contact.
3) Compact live catalog snapshot using only available real counts.
4) Explore by destination with equal-height responsive country cards. Show only country, program/university facts, short subject-area preview, and Explore programs. Do not show visible photo descriptions such as “travel photo of Italy” or image credits.
5) Compact quick program search for keyword, country, and level -> /applications.
6) Three-step How it works process: explore, get guidance, apply in the secure portal -> /how-it-works.
7) A preview of real current scholarships -> /scholarships, with a reminder to verify provider details.
8) Two pathways: For students -> /get-started; For education partners -> /partners.
9) FAQ preview -> /faq.
10) Closing advisor/program CTA and footer.

PAGE TEMPLATES AND ROUTES:
- /destinations: introduction, optional search, responsive country card grid, loading/empty/error states.
- /destinations/[country]: breadcrumb, country overview, available program/university facts, subjects/levels, country-filtered program list, related destinations, advisor CTA.
- /applications: searchable catalog with accessible multi-country checkboxes (not a tiny Ctrl-click multi-select), study level and field filters, selected-filter chips, apply/reset buttons, result count, program cards, pagination preserving all filters, empty/error states.
- /applications/[id]: program title/university/country, tuition/intakes/duration when available, overview, eligibility, documents, and clear Start an application -> /get-started plus Ask a question -> /contact. Clearly state that applications continue in the secure portal.
- /scholarships: real scholarship search/filter cards.
- /scholarships/[slug]: award, provider, eligibility, deadline, participating programs/universities, official application link if available, and verification reminder.
- /how-it-works: student journey, practical checklist, portal handoff, FAQs, Explore programs and Get started CTAs.
- /partners: approved partner value proposition, collaboration steps, partner enquiry CTA; do not invent partner facts or commercial terms.
- /about: mission and verified service approach.
- /blog and /blog/[slug]: featured/recent articles, search/category filters, readable article template, related articles.
- /contact: clear enquiry purpose, accessible form with inline validation and success state, verified contact channels.
- /faq: grouped keyboard-accessible accordions.
- /get-started: clear Student and Education partner account choices, portal sign-in link.
- /privacy, /terms, /cookies: clean long-form legal templates using approved copy only.

Create responsive desktop, tablet, and mobile designs for the homepage and navigation, plus key page templates for destinations, catalog, program detail, scholarships, how-it-works, partners, contact, FAQ, and get-started. Build reusable components for cards, filters, breadcrumbs, buttons, accordions, forms, pagination, and loading/empty/error states. Use realistic but clearly data-driven placeholders; do not fabricate facts. Preserve the route destinations listed above.
```
