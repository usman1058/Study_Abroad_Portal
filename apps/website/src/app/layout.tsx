import type { Metadata } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { WhatsAppContactButton } from "@/components/whatsapp-contact-button";
import { getDestinations } from "@/lib/portal";
import Script from "next/script";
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
  icons: { icon: "/icon.png", shortcut: "/icon.png", apple: "/icon.png" },
  title: { default: "Study Abroad Programs | CheckMyUni", template: "%s | CheckMyUni" },
  description: "CheckMyUni helps students and education consultants explore study-abroad programs and get support with student visa applications.",
  openGraph: {
    type: "website",
    siteName: "CheckMyUni",
    title: "Study Abroad Programs | CheckMyUni",
    description: "CheckMyUni helps students and education consultants explore study-abroad programs and get support with student visa applications.",
    url: "https://checkmyuni.com",
    images: [{ url: "/checkmyuni-og.jpg", width: 1200, height: 630, alt: "CheckMyUni study program search and guidance" }],
  },
  twitter: {
    card: "summary_large_image",
    images: ["/checkmyuni-og.jpg"],
    title: "Study Abroad Programs | CheckMyUni",
    description: "CheckMyUni helps students and education consultants explore study-abroad programs and get support with student visa applications.",
  },
};

export default async function WebsiteLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const destinationCatalog = await getDestinations();
  const navigationDestinations = destinationCatalog.destinations.filter((destination) => destination.programCount > 0).map(({ country, slug, programCount }) => ({ country, slug, programCount }));
  const adsenseClient = process.env.NEXT_PUBLIC_ADSENSE_CLIENT || "ca-pub-2083425084959044";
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
    <Script id="google-adsense" async strategy="beforeInteractive" src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${adsenseClient}`} crossOrigin="anonymous" />
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }} />
    <a className="skip-link" href="#main-content">Skip to content</a>
    <SiteHeader destinations={navigationDestinations} />
    <main id="main-content">{children}</main>
    <SiteFooter />
    <WhatsAppContactButton />
  </body></html>;
}
