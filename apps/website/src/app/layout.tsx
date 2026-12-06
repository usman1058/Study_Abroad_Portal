import type { Metadata } from "next";
import { Suspense } from "react";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import { DestinationLinks, SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { WhatsAppContactButton } from "@/components/whatsapp-contact-button";
import { PageScroll } from "@/components/page-scroll";
import { getDestinations, portalUrl } from "@/lib/portal";
import { SOCIAL_IMAGE } from "@/lib/seo";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL("https://checkmyuni.com"),
  applicationName: "CheckMyUni",
  authors: [{ name: "CheckMyUni" }],
  creator: "CheckMyUni",
  publisher: "CheckMyUni",
  category: "Education",
  keywords: ["CheckMyUni", "study abroad", "study programs", "international education", "university applications"],
  alternates: { canonical: "/" },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 } },
  icons: { icon: "/icon.png?v=green", shortcut: "/icon.png?v=green", apple: "/icon.png?v=green" },
  title: { default: "Study Abroad Programs | CheckMyUni", template: "%s | CheckMyUni" },
  description: "CheckMyUni helps students and education consultants explore study-abroad programs and get support with student visa applications.",
  openGraph: {
    type: "website",
    siteName: "CheckMyUni",
    title: "Study Abroad Programs | CheckMyUni",
    description: "CheckMyUni helps students and education consultants explore study-abroad programs and get support with student visa applications.",
    url: "https://checkmyuni.com",
    images: [SOCIAL_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    images: [SOCIAL_IMAGE.url],
    title: "Study Abroad Programs | CheckMyUni",
    description: "CheckMyUni helps students and education consultants explore study-abroad programs and get support with student visa applications.",
  },
};

async function NavigationDestinations() {
  const destinationCatalog = await getDestinations();
  const destinations = destinationCatalog.destinations.filter(({ programCount }) => programCount > 0).map(({ country, slug, programCount }) => ({ country, slug, programCount }));
  return <DestinationLinks destinations={destinations} />;
}

export default function WebsiteLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      "@id": "https://checkmyuni.com/#organization",
      name: "CheckMyUni",
      url: "https://checkmyuni.com",
      logo: "https://checkmyuni.com/checkmyuni-full-logo.png",
      description: "CheckMyUni helps students and education consultants explore study-abroad programs and get support with student visa applications.",
      email: "info@checkmyuni.com",
      contactPoint: { "@type": "ContactPoint", contactType: "customer support", email: "info@checkmyuni.com" },
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: "CheckMyUni",
      url: "https://checkmyuni.com",
      publisher: { "@id": "https://checkmyuni.com/#organization" },
    },
  ];
  return <html lang="en" className={`${inter.variable} ${jakarta.variable}`}><body>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }} />
    <a className="skip-link" href="#main-content">Skip to content</a>
    <SiteHeader signInHref={portalUrl("/")} destinationLinks={<Suspense><NavigationDestinations /></Suspense>} />
    <Suspense><PageScroll /></Suspense>
    <main id="main-content">{children}</main>
    <SiteFooter />
    <Suspense><WhatsAppContactButton /></Suspense>
  </body></html>;
}
