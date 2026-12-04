export const adsterraFormats = ["BANNER", "NATIVE", "POPUNDER", "SOCIAL_BAR", "SMARTLINK"] as const;
export type AdsterraFormat = (typeof adsterraFormats)[number];

export const adsterraBannerSizes = [
  { value: "160x300", label: "160 × 300 · Small skyscraper" },
  { value: "160x600", label: "160 × 600 · Wide skyscraper" },
  { value: "300x250", label: "300 × 250 · Medium rectangle" },
  { value: "320x50", label: "320 × 50 · Mobile leaderboard" },
  { value: "468x60", label: "468 × 60 · Banner" },
  { value: "728x90", label: "728 × 90 · Leaderboard" },
] as const;

export const adsterraFormatLabels: Record<AdsterraFormat, string> = {
  BANNER: "Display banner",
  NATIVE: "Native banner",
  POPUNDER: "Popunder",
  SOCIAL_BAR: "Social Bar",
  SMARTLINK: "Smartlink",
};

export type AdsterraUnit = {
  id: string;
  name: string;
  format: AdsterraFormat;
  size: string;
  code: string;
  active: boolean;
  legacy?: boolean;
};
