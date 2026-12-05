import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { ArrowDown, ArrowUpRight, CircleHelp } from "lucide-react";
import { FAQBrowser, type FaqGroup } from "@/components/faq-browser";
import layout from "../discovery.module.css";
import editorial from "../editorial.module.css";
import styles from "../support.module.css";

export const metadata = pageMetadata({ title: 'Study abroad FAQs', description: 'Learn how CheckMyUni supports students and education consultants with study programs, applications, documents, and student visa steps.', path: '/faq', keywords: 'CheckMyUni FAQs, student visa application help, study abroad questions' });

const groups: Omit<FaqGroup, "id">[] = [
  { title: "About CheckMyUni", questions: [
    ["What is CheckMyUni?", "CheckMyUni is a platform that helps students and education consultants explore study-abroad programs and get support as they prepare student visa applications."],
    ["Who can use CheckMyUni?", "Students can browse public program listings and manage applications in the student portal. Education consultants and institutions can apply to work with CheckMyUni through the partner portal."],
    ["Does CheckMyUni guarantee a student visa?", "No. CheckMyUni can help users work through application steps, but visa requirements and decisions are set by the relevant immigration authority. Always confirm current requirements with official government sources."],
  ] },
  { title: "Programs and costs", questions: [
    ["Where do program listings come from?", "Program information is shown from the catalog maintained in the CheckMyUni portal. Availability and details can change, so confirm current information with an advisor or the institution before making a decision."],
    ["What does the listed tuition include?", "The public listing displays the tuition amount stored for the program. It may not specify a billing period or include living costs, insurance, travel, or other fees. Ask an advisor to confirm the full and current cost."],
    ["How do I know which program is right for me?", "Compare study level, subject, location, fees, and entry information. If you are unsure how your background fits, send an enquiry so an advisor can discuss your situation."],
  ] },
  { title: "Applications and the portal", questions: [
    ["Can I read program details without an account?", "Yes. The public catalog and program detail pages can be browsed without signing in. You need a student portal account to create and manage an application."],
    ["How do I start an application?", "Open a program’s detail page and use its application link to carry the program into student sign-up. If you already have an account, open the portal to sign in and manage your applications."],
    ["Where can I track my application?", "After signing in to the student portal, open My Applications to see your application records and their current status."],
    ["Who can see my application and documents?", "Your application and documents are handled inside the portal and are scoped to your account and the staff assigned to support you. They are not displayed on the public website."],
  ] },
  { title: "Enquiries and partners", questions: [
    ["Where does my contact form go?", "An advisor reviews your enquiry and follows up using the contact details you provide."],
    ["How can an institution or agency become a partner?", "Use the partner application linked from the Partners page. You will be asked to provide organization information and supporting documents. Portal access is granted after review and approval."],
  ] },
];

const topics = groups.map((group) => ({ ...group, id: `faq-${group.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}` }));

export default function FAQPage() {
  return <div className={`${layout.page} ${editorial.motion}`}>
    <section className={layout.hero}>
      <div className={`site-container ${layout.heroGrid} ${editorial.entrance}`}>
        <div><p className={layout.kicker}>CheckMyUni support</p><h1 className={layout.title}>Frequently asked <em>questions.</em></h1><p className={layout.lead}>Find answers about programs, fees, documents, and what happens after you start an application.</p><div className={layout.actions}><a href="#faq-search" className={`${layout.button} ${layout.primary}`}>Find an answer <ArrowDown aria-hidden="true" /></a></div></div>
        <aside className={`${styles.heroNote} linked-card`}><CircleHelp aria-hidden="true" /><h2>Need help with your plans?</h2><p>Ask an advisor about a destination, a specific program, or what to prepare before applying.</p><Link href="/contact" className={`${layout.textLink} card-primary-link`}>Contact an advisor <ArrowUpRight aria-hidden="true" /></Link></aside>
      </div>
    </section>
    <div className={layout.section}><div className="site-container"><FAQBrowser groups={topics} /></div></div>
  </div>;
}
