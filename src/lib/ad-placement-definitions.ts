export const adPlacementDefinitions = [
  { key: "program.detail.inline", label: "Program detail · in content", group: "Program detail pages", position: "After the program overview", desktopSize: "728x90", mobileSize: "320x50", defaultEnabled: true },
  { key: "program.detail.sidebar", label: "Program detail · sidebar", group: "Program detail pages", position: "Below fees and application actions", desktopSize: "300x600", mobileSize: "300x250", defaultEnabled: true },
  { key: "scholarship.detail.inline", label: "Scholarship detail · in content", group: "Scholarship detail pages", position: "Between scholarship details and related listings", desktopSize: "728x90", mobileSize: "320x50", defaultEnabled: true },
  { key: "scholarship.detail.sidebar", label: "Scholarship detail · sidebar", group: "Scholarship detail pages", position: "Below award details", desktopSize: "300x600", mobileSize: "300x250", defaultEnabled: true },
  { key: "blog.detail.inline", label: "Blog detail · in article", group: "Blog detail pages", position: "After the article’s configured paragraph", desktopSize: "728x90", mobileSize: "320x50", defaultEnabled: true },
  { key: "blog.detail.sidebar", label: "Blog detail · sidebar", group: "Blog detail pages", position: "Below the article table of contents", desktopSize: "300x600", mobileSize: "300x250", defaultEnabled: true },
  { key: "program.list.inline", label: "Program list · between results", group: "Optional list page placements", position: "After the third program card", desktopSize: "728x90", mobileSize: "320x50", defaultEnabled: false },
  { key: "scholarship.list.inline", label: "Scholarship list · between results", group: "Optional list page placements", position: "After the scholarship cards", desktopSize: "728x90", mobileSize: "320x50", defaultEnabled: false },
  { key: "blog.list.inline", label: "Blog list · between results", group: "Optional list page placements", position: "After the third article card", desktopSize: "728x90", mobileSize: "320x50", defaultEnabled: false },
] as const;

export type AdPlacementKey = (typeof adPlacementDefinitions)[number]["key"];
export type AdPlacementDefinition = (typeof adPlacementDefinitions)[number];
