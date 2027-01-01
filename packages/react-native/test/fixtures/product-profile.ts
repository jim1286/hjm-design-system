import { defineHjmDesignProfile } from "@hjmds/design-contracts/design-profile";
import { fontFamily } from "@hjmds/design-contracts/foundations";

// Every value differs from the HJM default, so a renderer that ignores the injected profile cannot pass by coincidence.
export const roundProduct = defineHjmDesignProfile({
  id: "round-product",
  palette: {
    light: { bg: "#fbf7f2", surface: "#fffdfa", primary: "#7a3b12", contentBrand: "#6d3410", borderControl: "#857463", textWeak: "#857463" },
    dark: { bg: "#17120e", surface: "#201a15", primary: "#9a5a2c", contentBrand: "#f0c29c" },
  },
  tokens: {
    radius: { sm: 5, md: 27, lg: 39, xl: 43 },
    shadow: { raised: { color: "#3a2415", opacity: 0.16, radius: 14, offsetY: 5 }, floating: { color: "#123456", opacity: 0.21, radius: 19, offsetY: 7 } },
  },
  compositions: { collection: "cards", toolbar: "collapsible" },
  screens: { overview: "landscape" },
});

// The opposite end: zero corners, zero shadow and no motion are valid product choices, not missing values.
export const flatProduct = defineHjmDesignProfile({
  id: "flat-product",
  tokens: {
    radius: { sm: 0, md: 0, lg: 0, xl: 0 }, fontFamily: { ui: fontFamily.code },
    shadow: { raised: { opacity: 0 }, floating: { radius: 0, offsetY: 0, opacity: 0 } },
  },
  interactions: { selectionMotion: "none" },
  compositions: { collection: "grid" },
  screens: { overview: "editorial" },
});
