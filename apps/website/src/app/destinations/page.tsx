import Link from "next/link";
import { ArrowRight, Globe2 } from "lucide-react";
import { DestinationCard } from "@/components/destination-card";
import { pageMetadata } from "@/lib/seo";
import { getDestinations } from "@/lib/portal";

export const metadata = pageMetadata({ title: "Study abroad destinations", description: "Explore countries with study abroad programs and browse universities, courses, and programs by destination.", path: "/destinations", keywords: "study abroad destinations, countries to study abroad, international universities" });

export default async function DestinationsPage() {
  const catalog = await getDestinations();
  const destinations = catalog.destinations.filter((destination) => destination.programCount > 0);

  return <>
    <section className="relative overflow-hidden bg-ivory py-16 sm:py-24"><div aria-hidden="true" className="absolute -right-24 -top-28 h-80 w-80 rounded-full bg-blue/5 blur-3xl" /><div className="site-container relative"><p className="eyebrow inline-flex items-center gap-2"><Globe2 aria-hidden="true" className="h-4 w-4" />Study abroad destinations</p><h1 className="mt-4 max-w-4xl font-display text-4xl font-extrabold leading-tight text-navy sm:text-6xl">Choose a country. Find your next step.</h1><p className="mt-5 max-w-2xl text-lg leading-8 text-slate-600">Explore available universities and programs by destination, then compare study areas, levels, and program details.</p><p className="mt-5 text-sm font-semibold text-slate-500">{destinations.length} {destinations.length === 1 ? "destination" : "destinations"} with active programs</p></div></section>
    <section className="section-space"><div className="site-container">{destinations.length ? <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{destinations.map((destination) => <DestinationCard key={destination.slug} destination={destination} />)}</div> : <div className="surface-card p-10 text-center"><h2 className="font-display text-xl font-bold text-navy">{catalog.available ? "No destinations have programs yet" : "Destinations are temporarily unavailable"}</h2><p className="mt-2 text-slate-600">You can still browse the study program catalog or contact an advisor for help.</p><Link href="/applications" className="btn-primary mt-5">Browse study programs <ArrowRight className="h-4 w-4" /></Link></div>}</div></section>
  </>;
}
