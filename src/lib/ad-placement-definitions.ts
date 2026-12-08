export const adPlacementDefinitions = [
  { key: "program.detail.inline", label: "Program detail · in content", group: "Program detail pages", position: "After the requirements and document checklist", desktopSize: "468x60", mobileSize: "320x50", defaultEnabled: true, automatic: true },
  { key: "program.detail.inline.2", label: "Program detail · second in-content banner", group: "Program detail pages", position: "Between intakes and university information", desktopSize: "468x60", mobileSize: "320x50", defaultEnabled: false, automatic: true },
  { key: "program.detail.sidebar", label: "Program detail · sidebar", group: "Program detail pages", position: "Below fees and application actions", desktopSize: "300x600", mobileSize: "300x250", defaultEnabled: true, automatic: true },
  { key: "scholarship.detail.inline", label: "Scholarship detail · in content", group: "Scholarship detail pages", position: "After eligibility requirements", desktopSize: "468x60", mobileSize: "320x50", defaultEnabled: true, automatic: true },
  { key: "scholarship.detail.sidebar", label: "Scholarship detail · sidebar", group: "Scholarship detail pages", position: "Below award details", desktopSize: "300x600", mobileSize: "300x250", defaultEnabled: true },
  { key: "blog.detail.inline", label: "Guide detail · first in-article banner", group: "Guide detail pages", position: "Near the article’s configured paragraph", desktopSize: "468x60", mobileSize: "320x50", defaultEnabled: true, automatic: true },
  { key: "blog.detail.inline.2", label: "Guide detail · second in-article banner", group: "Guide detail pages", position: "Later in the article when there is room", desktopSize: "468x60", mobileSize: "320x50", defaultEnabled: false, automatic: true },
  { key: "blog.detail.inline.3", label: "Guide detail · third in-article banner", group: "Guide detail pages", position: "Before the final section of longer articles", desktopSize: "468x60", mobileSize: "320x50", defaultEnabled: false, automatic: true },
  { key: "blog.detail.sidebar", label: "Guide detail · sidebar", group: "Guide detail pages", position: "Below the article table of contents", desktopSize: "300x600", mobileSize: "300x250", defaultEnabled: true, automatic: true },
  { key: "program.list.inline", label: "Program list · between results", group: "Catalog placements", position: "After the fourth program result", desktopSize: "728x90", mobileSize: "320x50", defaultEnabled: false, automatic: true },
  { key: "program.list.inline.2", label: "Program list · second banner", group: "Catalog placements", position: "After the eighth program result", desktopSize: "728x90", mobileSize: "320x50", defaultEnabled: false, automatic: true },
  { key: "program.list.inline.3", label: "Program list · third banner", group: "Catalog placements", position: "After the twelfth program result", desktopSize: "728x90", mobileSize: "320x50", defaultEnabled: false, automatic: true },
  { key: "program.list.end", label: "Program list · end banner", group: "Catalog placements", position: "Below the results and pagination", desktopSize: "728x90", mobileSize: "320x50", defaultEnabled: false, automatic: true },
  { key: "scholarship.list.inline", label: "Scholarship list · below results", group: "Catalog placements", position: "After the scholarship cards", desktopSize: "728x90", mobileSize: "320x50", defaultEnabled: false, automatic: true },
  { key: "destination.list.inline", label: "Destinations · below results", group: "Destination pages", position: "After the destination cards", desktopSize: "728x90", mobileSize: "320x50", defaultEnabled: false, automatic: true },
  { key: "destination.detail.inline", label: "Country detail · below programs", group: "Destination pages", position: "Between the country’s program listings and university section", desktopSize: "728x90", mobileSize: "320x50", defaultEnabled: false, automatic: true },
  { key: "blog.list.inline", label: "Guide list · first banner", group: "Guide list pages", position: "After the fourth guide card", desktopSize: "728x90", mobileSize: "320x50", defaultEnabled: false, automatic: true },
  { key: "blog.list.inline.2", label: "Guide list · second banner", group: "Guide list pages", position: "After the eighth guide card", desktopSize: "728x90", mobileSize: "320x50", defaultEnabled: false, automatic: true },
  { key: "blog.list.end", label: "Guide list · end banner", group: "Guide list pages", position: "Below the results and pagination", desktopSize: "728x90", mobileSize: "320x50", defaultEnabled: false, automatic: true },
] as const;

export type AdPlacementKey = (typeof adPlacementDefinitions)[number]["key"];
export type AdPlacementDefinition = (typeof adPlacementDefinitions)[number];
