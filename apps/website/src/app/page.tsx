import Link from "next/link";
import { ArrowRight, Search } from "lucide-react";
import { DestinationCard } from "@/components/destination-card";
import { ProgramCard } from "@/components/program-card";
import { getDestinations, getPrograms } from "@/lib/portal";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Find study abroad programs",
  description: "Explore study programs, universities and scholarships by destination.",
  path: "/",
});

const steps = [
  { title: "Find a program", detail: "Compare destinations, tuition and upcoming intakes.", href: "/applications" },
  { title: "Check the requirements", detail: "Review entry criteria, documents and any application fees.", href: "/how-it-works" },
  { title: "Apply and track your progress", detail: "Use your student account to manage your application and documents.", href: "/get-started" },
];

export default async function HomePage() {
  const [catalog, destinationCatalog] = await Promise.all([getPrograms({ page: 1 }), getDestinations()]);
  const destinations = destinationCatalog.destinations.filter(({ programCount }) => programCount > 0);

  return (
    <>
      <section className="border-b border-line bg-ivory">
        <div className="site-container py-14 sm:py-20">
          <h1 className="hero-title max-w-3xl">Find a study program abroad</h1>
          <p className="mt-4 max-w-xl text-lg text-muted">Compare universities, entry requirements and tuition before you apply.</p>
          <form action="/applications" method="get" role="search" aria-label="Find a study program" className="surface-card mt-8 grid max-w-4xl gap-4 p-4 sm:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)_auto] sm:items-end sm:p-5">
            <div>
              <label className="field-label" htmlFor="home-keyword">Program or university</label>
              <input className="field-control" type="search" id="home-keyword" name="q" placeholder="e.g. Computer science" />
            </div>
            <div>
              <label className="field-label" htmlFor="home-country">Destination</label>
              <select className="field-control" id="home-country" name="country">
                <option value="">All destinations</option>
                {destinations.map(({ slug, country }) => <option key={slug} value={country}>{country}</option>)}
              </select>
            </div>
            <button className="btn-primary" type="submit"><Search aria-hidden className="h-4 w-4" /> Find programs</button>
          </form>
          {catalog.available && <p className="mt-4 text-sm text-muted">{catalog.pagination.total} study programs in the catalog</p>}
        </div>
      </section>

      <section className="section-space">
        <div className="site-container">
          <div className="section-heading"><h2>Explore by destination</h2></div>
          {destinations.length > 0 ? (
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {destinations.slice(0, 3).map((destination) => <DestinationCard key={destination.slug} destination={destination} />)}
            </div>
          ) : <p className="mt-4 text-muted">{destinationCatalog.available ? "New destinations will appear here as programs are listed." : "Destination listings are temporarily unavailable."}</p>}
          <Link href="/destinations" className="btn-secondary mt-6">All destinations <ArrowRight aria-hidden className="h-4 w-4" /></Link>
        </div>
      </section>

      {catalog.programs.length > 0 && <section className="section-space border-y border-line bg-ivory">
        <div className="site-container">
          <div className="section-heading"><h2>Study programs</h2></div>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{catalog.programs.slice(0, 3).map((program) => <ProgramCard key={program.id} program={program} />)}</div>
          <Link href="/applications" className="btn-secondary mt-6">Browse all programs <ArrowRight aria-hidden className="h-4 w-4" /></Link>
        </div>
      </section>}

      <section className="section-space">
        <div className="site-container">
          <div className="section-heading"><h2>How to apply</h2></div>
          <ol className="mt-6 grid list-decimal gap-6 pl-5 marker:font-semibold marker:text-blue sm:grid-cols-3">
            {steps.map(({ title, detail, href }) => <li key={title} className="pl-2">
              <h3 className="text-lg font-bold"><Link className="text-blue underline-offset-4 hover:underline" href={href}>{title}</Link></h3>
              <p className="mt-2 text-muted">{detail}</p>
            </li>)}
          </ol>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link href="/scholarships" className="btn-secondary">Find scholarships</Link>
            <Link href="/blog" className="btn-secondary">Read study guides</Link>
            <Link href="/contact" className="btn-primary">Talk to an advisor</Link>
          </div>
        </div>
      </section>
    </>
  );
}
