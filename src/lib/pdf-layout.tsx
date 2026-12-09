import { readFile } from "node:fs/promises";
import path from "node:path";
import type { ReactNode } from "react";
import { Document, Image, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";

export type PdfAgencyBrand = { name: string; phone?: string; registration?: string; country?: string; logo?: string };

type Fact = readonly [label: string, value: string];

const brandName = process.env.PORTAL_BRAND_NAME ?? process.env.NEXT_PUBLIC_APP_NAME ?? "CheckMyUni";
const colors = { ink: "#152b25", muted: "#455a51", green: "#164e3e", deep: "#103a30", cream: "#f8f6ee", sage: "#edf3e7", line: "#d6ded5", white: "#ffffff" };

const styles = StyleSheet.create({
  cover: { backgroundColor: colors.cream, padding: 42, fontFamily: "Helvetica", color: colors.ink },
  coverStripe: { position: "absolute", top: 0, left: 0, right: 0, height: 10, backgroundColor: colors.green },
  identity: { flexDirection: "row", alignItems: "center", marginTop: 9, marginBottom: 32, gap: 18 },
  logoTile: { width: 128, height: 83, padding: 9, backgroundColor: colors.white, borderColor: colors.line, borderWidth: 1, borderRadius: 6 },
  logo: { width: "100%", height: "100%", objectFit: "contain" },
  identityName: { flex: 1, fontSize: 20, fontFamily: "Helvetica-Bold", color: colors.deep },
  hero: { backgroundColor: colors.deep, paddingHorizontal: 31, paddingTop: 38, paddingBottom: 41, minHeight: 267, justifyContent: "center", borderRadius: 8 },
  heroLabel: { color: "#d4e6cf", fontSize: 10, fontFamily: "Helvetica-Bold", letterSpacing: 1.3, textTransform: "uppercase", marginBottom: 17 },
  heroTitle: { color: colors.white, fontFamily: "Times-Roman", fontSize: 43, marginBottom: 13 },
  heroSubtitle: { color: "#e7f0e1", fontSize: 13, lineHeight: 1.4 },
  coverFacts: { marginTop: 24 },
  coverFact: { flexDirection: "row", alignItems: "flex-start", gap: 10, paddingVertical: 8, borderBottomWidth: 1, borderColor: colors.line },
  coverKey: { width: 109, fontSize: 9, fontFamily: "Helvetica-Bold", color: colors.muted },
  coverValue: { flex: 1, fontSize: 10 },
  coverFooter: { position: "absolute", left: 42, right: 42, top: 786, borderTopWidth: 1, borderColor: colors.line, paddingTop: 11, flexDirection: "row", justifyContent: "space-between", color: colors.muted, fontSize: 9 },
  page: { paddingTop: 88, paddingBottom: 76, paddingHorizontal: 42, fontFamily: "Helvetica", color: colors.ink, fontSize: 10.5, lineHeight: 1.4 },
  header: { position: "absolute", left: 42, right: 42, top: 26, height: 44, flexDirection: "row", justifyContent: "space-between", alignItems: "center", borderBottomWidth: 1, borderColor: colors.line, paddingBottom: 9, gap: 10 },
  headerBrand: { flexDirection: "row", flex: 1, alignItems: "center", gap: 8 },
  headerLogo: { width: 40, height: 29, objectFit: "contain" },
  headerName: { flex: 1, fontFamily: "Helvetica-Bold", fontSize: 10, color: colors.deep },
  headerType: { fontSize: 8, color: colors.muted, textAlign: "right" },
  footer: { position: "absolute", left: 42, right: 42, top: 786, borderTopWidth: 1, borderColor: colors.line, paddingTop: 8, flexDirection: "row", alignItems: "flex-start", gap: 20 },
  footerNote: { flex: 1, fontSize: 8, lineHeight: 1.3, color: colors.muted },
  pageNumber: { minWidth: 50, textAlign: "right", fontSize: 8, lineHeight: 1.3, color: colors.muted },
  heading: { fontFamily: "Times-Bold", fontSize: 24, lineHeight: 1.18, color: colors.deep, marginBottom: 5 },
  intro: { color: colors.muted, marginBottom: 14 },
  sectionTitle: { fontFamily: "Helvetica-Bold", color: colors.deep, fontSize: 13, marginTop: 14, marginBottom: 7 },
  fact: { flexDirection: "row", alignItems: "flex-start", paddingVertical: 4.5, paddingHorizontal: 10, borderBottomWidth: 1, borderColor: colors.line, gap: 8 },
  factKey: { width: 129, fontFamily: "Helvetica-Bold", color: colors.muted, fontSize: 9.5 },
  factValue: { flex: 1 },
  listItem: { flexDirection: "row", marginBottom: 4, gap: 8 },
  bullet: { width: 4, height: 4, borderRadius: 2, marginTop: 6, backgroundColor: colors.green },
  paragraph: { flex: 1 },
  card: { borderColor: colors.line, borderWidth: 1, borderRadius: 6, padding: 12, marginBottom: 10 },
  cardTitle: { fontSize: 13, lineHeight: 1.2, fontFamily: "Helvetica-Bold", color: colors.deep, marginBottom: 2 },
  cardSubtitle: { fontSize: 9.5, color: colors.muted, marginBottom: 5 },
  cardFacts: { flexDirection: "row", flexWrap: "wrap", columnGap: 8, rowGap: 4, marginTop: 5 },
  cardFact: { width: "47%" },
  cardLabel: { fontSize: 8.5, fontFamily: "Helvetica-Bold", color: colors.muted },
});

export function pdfText(value: string) {
  return value.replace(/[\u2010-\u2015\u2212]/g, "-");
}

export function PdfHeading({ title, intro }: { title: string; intro?: string }) {
  return <View minPresenceAhead={34}>
    <Text style={styles.heading}>{pdfText(title)}</Text>
    {intro && <Text style={styles.intro}>{pdfText(intro)}</Text>}
  </View>;
}

export function PdfSection({ title, children }: { title: string; children: ReactNode }) {
  return <>
    <Text style={styles.sectionTitle} minPresenceAhead={52}>{title}</Text>
    {children}
  </>;
}

export function PdfFacts({ values }: { values: Fact[] }) {
  return <View>{values.map(([label, value], index) => <View key={label} wrap={false} style={[styles.fact, { backgroundColor: index % 2 === 0 ? colors.sage : colors.white }]}>
    <Text style={styles.factKey}>{label}</Text><Text style={styles.factValue}>{pdfText(value)}</Text>
  </View>)}</View>;
}

export function PdfList({ values }: { values: string[] }) {
  return <View>{values.map((value, index) => <View key={index} style={styles.listItem}>
    <View style={styles.bullet} /><Text style={styles.paragraph}>{pdfText(value)}</Text>
  </View>)}</View>;
}

export function PdfCard({ title, subtitle, detail, values }: { title: string; subtitle: string; detail: string; values: Fact[] }) {
  return <View wrap={false} style={styles.card}>
    <Text style={styles.cardTitle}>{pdfText(title)}</Text>
    <Text style={styles.cardSubtitle}>{pdfText(subtitle)}</Text>
    <Text>{pdfText(detail)}</Text>
    <View style={styles.cardFacts}>{values.map(([label, value]) => <View key={label} style={styles.cardFact}>
      <Text style={styles.cardLabel}>{label}</Text><Text>{pdfText(value)}</Text>
    </View>)}</View>
  </View>;
}

let portalLogo: Promise<string | undefined> | undefined;
function getPortalLogo() {
  portalLogo ??= readFile(path.join(process.cwd(), "public", "checkmyuni-full-logo.png"))
    .then((logo) => `data:image/png;base64,${logo.toString("base64")}`)
    .catch(() => undefined);
  return portalLogo;
}

export async function renderPortalPdf({ agency, type, title, subtitle, generatedAt, facts, note, children }: {
  agency?: PdfAgencyBrand; type: string; title: string; subtitle: string; generatedAt: string; facts?: Fact[]; note: string; children: ReactNode;
}): Promise<Buffer> {
  const name = pdfText(agency?.name || brandName);
  const logo = agency ? agency.logo : await getPortalLogo();
  const coverFacts: Fact[] = [...(facts ?? [])];
  if (agency?.registration) coverFacts.push(["Licence number", agency.registration]);
  if (agency?.phone) coverFacts.push(["Company phone", agency.phone]);
  if (agency?.country) coverFacts.push(["Country", agency.country]);
  const safeTitle = pdfText(title);

  return renderToBuffer(
    <Document title={safeTitle} author={name} subject={type} language="en">
      <Page size="A4" style={styles.cover}>
        <View style={styles.coverStripe} />
        <View style={styles.coverFooter} fixed><Text>{agency ? `Generated with ${pdfText(brandName)}` : "Study and course information"}</Text><Text>{generatedAt}</Text></View>
        <View style={styles.identity}>
          {logo && <View style={styles.logoTile}><Image src={logo} style={styles.logo} /></View>}
          <Text style={styles.identityName}>{name}</Text>
        </View>
        <View style={styles.hero}>
          <Text style={styles.heroLabel}>{type}</Text>
          <Text hyphenationCallback={(word) => word.length > 30 ? word.match(/.{1,30}/g)! : [word]} style={[styles.heroTitle, { fontSize: safeTitle.length > 105 ? 31 : 43 }]}>{safeTitle}</Text>
          <Text style={styles.heroSubtitle}>{pdfText(subtitle)}</Text>
        </View>
        <View style={styles.coverFacts}>{coverFacts.map(([label, value]) => <View key={label} style={styles.coverFact}>
          <Text style={styles.coverKey}>{label}</Text><Text style={styles.coverValue}>{pdfText(value)}</Text>
        </View>)}</View>
      </Page>
      <Page size="A4" style={styles.page}>
        <View style={styles.header} fixed>
          <View style={styles.headerBrand}>
            {logo && <Image src={logo} style={styles.headerLogo} />}
            <Text style={styles.headerName}>{name.length > 85 ? `${name.slice(0, 82).trimEnd()}...` : name}</Text>
          </View>
          <Text style={styles.headerType}>{type}</Text>
        </View>
        <View style={styles.footer} fixed>
          <Text style={styles.footerNote}>{note}</Text>
          <Text style={styles.pageNumber} render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`} />
        </View>
        {children}
      </Page>
    </Document>,
  );
}
