import Link from "next/link";
import { ArrowRight, BookOpenCheck, Building2, MapPin } from "lucide-react";
import type { PublicDestination } from "@/lib/portal";

export function DestinationCard({ destination }: { destination: PublicDestination }) {
  return (
    <article className="destination-card surface-card flex h-full min-h-[25rem] flex-col overflow-hidden">
      <Link
        href={`/destinations/${encodeURIComponent(destination.slug)}`}
        className="group flex flex-1 flex-col focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-blue/30"
        aria-label={`Explore ${destination.country}: ${destination.programCount} programs at ${destination.universityCount} universities`}
      >
        <div className="destination-card-image relative h-52 shrink-0 overflow-hidden bg-gradient-to-br from-blue to-violet sm:h-60">
          <img src={destination.image.imageUrl} alt="" aria-hidden="true" loading="lazy" decoding="async" className="h-full w-full object-cover transition duration-500 ease-out group-hover:scale-[1.04]" />
          <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[#101329]/85 via-[#101329]/10 to-transparent" />
          <div className="absolute inset-x-5 bottom-5 flex items-end justify-between gap-3 text-white sm:inset-x-6">
            <div><p className="text-xs font-bold uppercase tracking-[.14em] text-white/80">Study destination</p><h3 className="mt-1 font-display text-3xl font-extrabold leading-tight drop-shadow sm:text-4xl">{destination.country}</h3></div>
            <span aria-hidden="true" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/30 bg-white/15 text-sm font-extrabold shadow-lg backdrop-blur-md transition group-hover:-translate-y-1 group-hover:bg-white/25">{destination.country.slice(0, 2).toUpperCase()}</span>
          </div>
        </div>
        <div className="destination-card-content flex flex-1 flex-col p-5 sm:p-6">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-blue-soft/70 p-3"><span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-500"><BookOpenCheck aria-hidden="true" className="h-4 w-4 text-blue" />Programs</span><p className="mt-1 font-display text-xl font-extrabold text-navy">{destination.programCount}</p></div>
            <div className="rounded-xl bg-violet-soft/70 p-3"><span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-500"><Building2 aria-hidden="true" className="h-4 w-4 text-violet" />Universities</span><p className="mt-1 font-display text-xl font-extrabold text-navy">{destination.universityCount}</p></div>
          </div>
          <div className="mt-4 flex min-h-12 items-start gap-2 text-sm leading-6 text-slate-600">
            <MapPin aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-blue" />
            <p className="line-clamp-2">{destination.topFields.length > 0 ? `Popular areas: ${destination.topFields.slice(0, 3).map((item) => item.field).join(", ")}` : destination.cityCount > 0 ? `${destination.cityCount} cities to explore` : "Explore universities and study programs"}</p>
          </div>
          <span className="mt-auto inline-flex items-center justify-between border-t border-slate-100 pt-4 text-sm font-extrabold text-blue-dark">Explore programs <span aria-hidden="true" className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-soft transition group-hover:translate-x-1 group-hover:bg-blue group-hover:text-white"><ArrowRight className="h-4 w-4" /></span></span>
        </div>
      </Link>
    </article>
  );
}
