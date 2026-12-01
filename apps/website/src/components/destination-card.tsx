"use client";

import Link from "next/link";
import { ArrowRight, BookOpenCheck, Building2, MapPin } from "lucide-react";
import type { PointerEvent } from "react";
import type { PublicDestination } from "@/lib/portal";

export function DestinationCard({ destination }: { destination: PublicDestination }) {
  function tiltCard(event: PointerEvent<HTMLElement>) {
    if (event.pointerType === "touch" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width;
    const y = (event.clientY - bounds.top) / bounds.height;
    event.currentTarget.style.setProperty("--destination-rotate-x", `${(0.5 - y) * 5}deg`);
    event.currentTarget.style.setProperty("--destination-rotate-y", `${(x - 0.5) * 6}deg`);
  }

  function resetTilt(event: PointerEvent<HTMLElement>) {
    event.currentTarget.style.setProperty("--destination-rotate-x", "0deg");
    event.currentTarget.style.setProperty("--destination-rotate-y", "0deg");
  }

  return (
    <article onPointerMove={tiltCard} onPointerLeave={resetTilt} className="destination-card surface-card relative flex min-h-[22rem] flex-col overflow-hidden">
      <Link
        href={`/destinations/${encodeURIComponent(destination.slug)}`}
        className="group flex flex-1 flex-col focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-blue/30"
        aria-label={`Explore ${destination.country}: ${destination.programCount} programs at ${destination.universityCount} universities`}
      >
        <div className="destination-card-image relative h-48 shrink-0 overflow-hidden bg-gradient-to-br from-blue to-violet sm:h-52">
          <img src={destination.image.imageUrl} alt="" aria-hidden="true" loading="lazy" className="h-full w-full object-cover transition duration-700 ease-out group-hover:scale-110" />
          <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[#101329]/80 via-[#101329]/10 to-[#101329]/5" />
          <div className="absolute inset-x-5 bottom-4 flex items-end justify-between gap-3 text-white sm:inset-x-6">
            <div><p className="text-[.68rem] font-extrabold uppercase tracking-[.16em] text-white/75">Study destination</p><h3 className="mt-1 font-display text-2xl font-extrabold leading-tight drop-shadow sm:text-3xl">{destination.country}</h3></div>
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/30 bg-white/15 text-sm font-extrabold shadow-lg backdrop-blur-md transition duration-300 group-hover:rotate-12 group-hover:bg-white/25">{destination.country.slice(0, 2).toUpperCase()}</span>
          </div>
        </div>
        <div className="destination-card-content relative flex flex-1 flex-col p-5 sm:p-6">
          <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm font-semibold text-slate-600">
            <span className="inline-flex items-center gap-1.5"><BookOpenCheck aria-hidden="true" className="h-4 w-4 text-blue" />{destination.programCount} {destination.programCount === 1 ? "program" : "programs"}</span>
            <span className="inline-flex items-center gap-1.5"><Building2 aria-hidden="true" className="h-4 w-4 text-violet" />{destination.universityCount} {destination.universityCount === 1 ? "university" : "universities"}</span>
            {destination.cityCount > 0 && <span className="inline-flex items-center gap-1.5"><MapPin aria-hidden="true" className="h-4 w-4 text-blue" />{destination.cityCount} {destination.cityCount === 1 ? "city" : "cities"}</span>}
          </div>
          {destination.topFields.length > 0 && <p className="mt-3 line-clamp-2 text-sm leading-6 text-slate-500">Popular areas: {destination.topFields.slice(0, 3).map((item) => item.field).join(", ")}</p>}
          <span className="mt-auto inline-flex items-center gap-2 pt-5 text-sm font-extrabold text-blue-dark">Explore programs <ArrowRight aria-hidden="true" className="h-4 w-4 transition group-hover:translate-x-1" /></span>
        </div>
      </Link>
      {destination.image.sourceUrl && destination.image.attribution && <p className="px-5 pb-4 text-[.7rem] text-slate-500 sm:px-6">Photo: <a href={destination.image.sourceUrl} target="_blank" rel="noreferrer" className="font-semibold underline underline-offset-2 hover:text-blue-dark">{destination.image.attribution}</a></p>}
    </article>
  );
}
