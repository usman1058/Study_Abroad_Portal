# CheckMyUni publishing system plan

## Architecture

- The portal remains the source of truth for editorial content. A `BlogPost` row stores draft, scheduled, published, and archived states, slug, SEO fields, category, optional related catalog item, author, and publish times.
- Portal APIs require `SUPER_ADMIN` for editorial writes. Public website APIs only return published records whose scheduled time has arrived. The website reads these APIs server-side, like it already does for study programs.
- A scheduled publishing cron changes due posts from scheduled to published. Publishing also happens lazily during public reads so the public site stays correct if a scheduled job is delayed.
- AI drafting is optional. The admin stores an OpenAI API key encrypted with `AUTH_SECRET`; only a configured boolean is returned to the browser. AI output is a draft that an editor must review and publish.
- Scholarship public pages use the existing scholarship catalog and expose only active awards. Blog posts may link to scholarships, programs, or short courses.
- AdSense units are placed between feed cards and inside article content only when a real publisher and slot ID are configured. No fake slot IDs or empty ad blocks are emitted.

## Admin page design

`/blog`: editorial overview metrics, status tabs, search, category filter, compact post table/cards, scheduled time, and clear edit/preview actions.

`/blog/new` and `/blog/[id]/edit`: focused editor with title/slug/excerpt, category and related scholarship/program/course, cover URL, markdown body, AI draft action, SEO title/description, preview, draft/save, publish-now, or schedule controls. AI settings/key configuration stay server-side and are shown as configured/not configured.

## Public page design

- `/blog`: featured story, category navigation, searchable paginated article cards, and native ad slots between content rows.
- `/blog/[slug]`: readable article typography, breadcrumbs, author/date, related catalog links, safe markdown blocks, and in-content ad positions.
- `/scholarships`: dedicated active scholarship catalog with search and country/category filters.
- `/scholarships/[slug]`: award summary, eligibility, deadline, linked universities/programs, and relevant articles.
- Blog and scholarship routes receive canonical metadata and are included in the website sitemap.

## Delivery and verification

- Add the Prisma migration and regenerate the client.
- Build authenticated portal CRUD/AI APIs and the scheduled publish cron.
- Add public catalog APIs, editorial admin pages, website listing/detail pages, navigation, and sitemap entries.
- Run type checks for both apps and production builds where the local environment permits. Deploy portal migrations through the portal Vercel project; deploy website UI from its website project root.
