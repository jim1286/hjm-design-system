import { defineHjmDesignProfile } from "@hjmds/design-contracts/design-profile";

/** A product profile that differs from the HJM default in every value the renderer tests read back. */
export const productProfile = defineHjmDesignProfile({
  id: "product",
  tokens: {
    radius: { sm: 3, md: 29, lg: 31 },
    shadow: { floating: { color: "#123456", opacity: 0.21, radius: 19, offsetY: 7 } },
  },
  interactions: { selectionMotion: "none" },
  compositions: { collection: "cards", toolbar: "collapsible" },
});

/** Light inks are darkened because the default ones make the renderer raise the requested fill to opaque. */
export const translucentProfile = defineHjmDesignProfile({
  id: "translucent",
  palette: { light: { textSub: "#5b6879", textWeak: "#6b7684", borderControl: "#6b7684" } },
  material: { surface: { blurStrength: 0.75, fillOpacity: 0.88, insetShadows: [] } },
});
