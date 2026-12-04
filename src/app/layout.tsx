import type { Metadata } from "next";
import { headers } from "next/headers";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import { Providers } from "@/components/providers";
import { WhatsAppContactButton } from "@/components/whatsapp-contact-button";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL("https://portal.checkmyuni.com"),
  applicationName: "CheckMyUni",
  title: {
    default: "CheckMyUni Portal",
    template: "%s · CheckMyUni Portal",
  },
  description: "Manage study programs, applications, documents, payments, and student support with CheckMyUni.",
  robots: { index: false, follow: false },
  icons: { icon: "/icon.png?v=green", shortcut: "/icon.png?v=green", apple: "/icon.png?v=green" },
  openGraph: {
    type: "website",
    siteName: "CheckMyUni",
    title: "CheckMyUni Portal",
    description: "Your study programs, applications, documents, and support in one place.",
    url: "https://portal.checkmyuni.com",
    images: [{ url: "https://checkmyuni.com/checkmyuni-og.jpg?v=green", width: 1200, height: 630, alt: "CheckMyUni study abroad programs and destinations" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "CheckMyUni Portal",
    description: "Your study programs, applications, documents, and support in one place.",
    images: ["https://checkmyuni.com/checkmyuni-og.jpg?v=green"],
  },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <html lang="en" suppressHydrationWarning className={`${inter.variable} ${jakarta.variable}`}>
      <head>
        <script nonce={nonce} dangerouslySetInnerHTML={{ __html: "(function(){var t;try{t=localStorage.getItem('theme')}catch{}document.documentElement.classList.toggle('dark',t==='dark'||(t!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches))})()" }} />
      </head>
      <body>
        <Providers>{children}</Providers>
        <WhatsAppContactButton />
      </body>
    </html>
  );
}
