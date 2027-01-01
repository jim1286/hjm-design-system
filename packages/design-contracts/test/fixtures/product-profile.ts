import type { HjmDesignProfileInput } from "../../src/design-profile.js";

/** One invented product brand, as the data an app would own. Partial on purpose: every role it leaves out must come
 * from the HJM default. Kept as input (not a resolved profile) so a test can vary one axis of it. */
export const productProfileInput = {
  id: "berry-market",
  palette: {
    light: {
      bg: "#fffafc", surface: "#ffffff", surfaceAlt: "#fbe9f0", surfaceAccent: "#fbd5e5", borderControl: "#7d6470",
      text: "#24141b", textBody: "#36222b", textMuted: "#4d3741", textSub: "#5c4550", textWeak: "#7d6470",
      primary: "#9d174d", contentBrand: "#831843", danger: "#991b1b",
    },
    dark: {
      bg: "#170d12", surface: "#1f1319", surfaceAlt: "#2d1c24", surfaceAccent: "#5a2740", borderControl: "#a98f9b",
      text: "#fdf2f7", textBody: "#f3e2ea", textMuted: "#dfc8d3", textSub: "#c9afbb", textWeak: "#a98f9b",
      primary: "#d42a70", contentBrand: "#f9a8d4", danger: "#fca5a5",
    },
  },
  tokens: { radius: { sm: 2, md: 4, lg: 6 } },
  interactions: { contentTransition: "rise" },
  compositions: { collection: "cards", toolbar: "collapsible" },
  screens: { overview: "landscape" },
} as const satisfies HjmDesignProfileInput;
