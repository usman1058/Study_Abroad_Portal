import { Text, View } from "@react-pdf/renderer";
import { programLevelLabel } from "@/lib/constants";
import { parseCourseDescription } from "@/lib/course-description";
import { PdfCard, PdfFacts, PdfHeading, PdfList, PdfSection, pdfText, renderPortalPdf, type PdfAgencyBrand } from "@/lib/pdf-layout";

export type { PdfAgencyBrand } from "@/lib/pdf-layout";

type PdfFees = {
  tuitionFee: number;
  tuitionCurrency: string;
  applicationFee?: number | null;
  visaApplicationFee?: number | null;
  otherCharges?: number | null;
};

export type PdfProgramItem = PdfFees & {
  name: string;
  level: string;
  field: string;
  universityName: string;
  universityCountry: string;
  intakeDates: string[];
  visaRequired: boolean;
  courseDurationMonths: number | null;
  collegeRank: string | null;
  offerTurnaroundDays: number | null;
  eligibilityCriteria: string[];
};

export type PdfShortlist = {
  agency?: PdfAgencyBrand;
  studentName: string;
  generatedAt: string;
  items: PdfProgramItem[];
};

export type PdfProgramDetail = PdfProgramItem & {
  agency?: PdfAgencyBrand;
  requiredDocuments: string[];
  whyHighlights: string[];
  minGpa: number | null;
  location: string | null;
  generatedAt: string;
};

export type PdfShortCourseDetail = {
  agency?: PdfAgencyBrand;
  title: string;
  provider: string;
  category: string;
  duration: string;
  startDates: string[];
  fee: number;
  deliveryMode: string;
  classSchedule: string | null;
  prerequisites: string | null;
  description: string | null;
  paymentType: string;
  generatedAt: string;
};

export type PdfBulkItem = PdfFees & {
  universityName: string;
  universityCountry: string;
  name: string;
  level: string;
  field: string;
  courseLanguage: string;
  durationMonths: number | null;
};

export type PdfBulk = {
  agency?: PdfAgencyBrand;
  studentName: string;
  studentPhone: string;
  studentEmail: string;
  consultantName: string;
  generatedAt: string;
  items: PdfBulkItem[];
};

const notListed = "Not listed";
const programNote = "Confirm fees and admission requirements with the university before applying.";
const dateFormatter = new Intl.DateTimeFormat("en-MY", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

function formatMoney(amount: number, currency: string) {
  return `${currency} ${amount.toLocaleString("en-MY", { maximumFractionDigits: 2 })}`;
}

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : dateFormatter.format(date);
}

function duration(months: number | null) {
  return months == null ? notListed : `${months} ${months === 1 ? "month" : "months"}`;
}

function feeRows(item: PdfFees, includeMissing = false): [string, string][] {
  const fees: [string, number | null | undefined][] = [
    ["Tuition", item.tuitionFee], ["Application fee", item.applicationFee],
    ["Visa application fee", item.visaApplicationFee], ["Other charges", item.otherCharges],
  ];
  return fees.flatMap(([label, fee]) => fee != null ? [[label, formatMoney(fee, item.tuitionCurrency)]] : includeMissing ? [[label, notListed]] : []);
}

function locationLabel(item: Pick<PdfProgramItem, "universityName" | "universityCountry">) {
  return `${item.universityName} · ${item.universityCountry}`;
}

function programCount(items: unknown[]) {
  return `${items.length} ${items.length === 1 ? "program" : "programs"}`;
}

export function shortlistPdfBuffer(data: PdfShortlist): Promise<Buffer> {
  return renderPortalPdf({
    ...data, type: "Student shortlist", title: "Your program shortlist", subtitle: `Prepared for ${data.studentName}`,
    facts: [["Included programs", programCount(data.items)]], note: programNote,
    children: <>
      <PdfHeading title="Shortlisted programs" intro={programCount(data.items)} />
      {data.items.length === 0 && <Text>The shortlist is currently empty.</Text>}
      {data.items.map((item, index) => <PdfCard key={index} title={item.name} subtitle={locationLabel(item)}
        detail={`${programLevelLabel(item.level)} · ${item.field}`} values={[
          ...feeRows(item), ["Duration", duration(item.courseDurationMonths)], ["Visa required", item.visaRequired ? "Yes" : "No"],
          ...(item.intakeDates.length ? [["Intakes", item.intakeDates.map(formatDate).join(" · ")] as const] : []),
        ]} />)}
    </>,
  });
}

export function programPdfBuffer(data: PdfProgramDetail): Promise<Buffer> {
  return renderPortalPdf({
    ...data, type: "Program factsheet", title: data.name, subtitle: locationLabel(data),
    facts: [["Study level", programLevelLabel(data.level)], ["Duration", duration(data.courseDurationMonths)]], note: programNote,
    children: <>
      <PdfHeading title="Program overview" intro={data.name} />
      <PdfFacts values={[
        ["University", data.universityName], ["Country", data.universityCountry], ["Study level", programLevelLabel(data.level)],
        ["Field", data.field], ["Campus location", data.location || notListed], ["Duration", duration(data.courseDurationMonths)],
        ["College ranking", data.collegeRank || notListed], ["Offer turnaround", data.offerTurnaroundDays == null ? notListed : `About ${data.offerTurnaroundDays} days`],
        ["Visa required", data.visaRequired ? "Yes" : "No"],
      ]} />
      <PdfSection title="Tuition and fees"><PdfFacts values={feeRows(data, true)} /></PdfSection>
      {data.intakeDates.length > 0 && <PdfSection title="Intakes"><PdfList values={data.intakeDates.map(formatDate)} /></PdfSection>}
      {(data.minGpa != null || data.eligibilityCriteria.length > 0) && <PdfSection title="Eligibility"><PdfList values={[
        ...(data.minGpa == null ? [] : [`Minimum GPA ${data.minGpa}`]), ...data.eligibilityCriteria,
      ]} /></PdfSection>}
      {data.requiredDocuments.length > 0 && <PdfSection title="Required documents"><PdfList values={data.requiredDocuments} /></PdfSection>}
      {data.whyHighlights.length > 0 && <PdfSection title="Program highlights"><PdfList values={data.whyHighlights} /></PdfSection>}
    </>,
  });
}

export function shortCoursePdfBuffer(data: PdfShortCourseDetail): Promise<Buffer> {
  const payment = data.paymentType === "FREE" ? "Free enrollment" : data.paymentType === "PAID" ? "Manual payment with receipt review" : "Contact the provider";
  return renderPortalPdf({
    ...data, type: "Short-course guide", title: data.title, subtitle: data.provider,
    facts: [["Duration", data.duration], ["Delivery", data.deliveryMode]], note: "Confirm class dates and fees before enrolling.",
    children: <>
      <PdfHeading title="Course overview" intro={data.title} />
      <PdfFacts values={[
        ["Provider", data.provider], ["Category", data.category.toLowerCase().replaceAll("_", " ")], ["Duration", data.duration],
        ["Delivery", data.deliveryMode], ["Fee", data.paymentType === "FREE" ? "Free" : data.fee > 0 ? formatMoney(data.fee, "MYR") : "Contact the provider"],
        ["Payment", payment], ["Class schedule", data.classSchedule || "To be announced"],
      ]} />
      {data.startDates.length > 0 && <PdfSection title="Start dates"><PdfList values={data.startDates.map(formatDate)} /></PdfSection>}
      {data.prerequisites && <PdfSection title="Prerequisites"><Text>{pdfText(data.prerequisites)}</Text></PdfSection>}
      {data.description && <PdfSection title="About the course">{parseCourseDescription(data.description).map((block, index) => {
        if (block.kind === "heading") return <Text key={index} minPresenceAhead={28} style={{ fontFamily: "Helvetica-Bold", marginTop: 5, marginBottom: 4 }}>{pdfText(block.text)}</Text>;
        if (block.kind === "list") return <PdfList key={index} values={block.items} />;
        return <Text key={index} style={{ marginBottom: 8 }}>{pdfText(block.text)}</Text>;
      })}</PdfSection>}
    </>,
  });
}

export function bulkProgramsPdfBuffer(data: PdfBulk): Promise<Buffer> {
  const contact: [string, string][] = [];
  if (data.studentPhone) contact.push(["Phone", data.studentPhone]);
  if (data.studentEmail) contact.push(["Email", data.studentEmail]);
  return renderPortalPdf({
    ...data, type: "Course selection", title: "Your program selection", subtitle: `Prepared for ${data.studentName}`,
    facts: [["Prepared by", data.consultantName], ["Included programs", programCount(data.items)]], note: programNote,
    children: <>
      <PdfHeading title="Selected programs" intro={programCount(data.items)} />
      {contact.length > 0 && <View style={{ marginBottom: 11 }}><PdfFacts values={contact} /></View>}
      {data.items.length === 0 && <Text>The selection is currently empty.</Text>}
      {data.items.map((item, index) => <PdfCard key={index} title={item.name} subtitle={locationLabel(item)}
        detail={`${programLevelLabel(item.level)} · ${item.field}`} values={[
          ...feeRows(item), ["Teaching language", item.courseLanguage || notListed], ["Duration", duration(item.durationMonths)],
        ]} />)}
    </>,
  });
}
