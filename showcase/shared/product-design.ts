export const productDesignOptions = [
  { id: "default", label: "기본" },
  { id: "field-notes", label: "제품 예시" },
] as const;
export type PreviewProductDesign = typeof productDesignOptions[number]["id"];

// One fixture brand, not a real product's assets. It names every axis a product usually owns, so the
// two choices differ in colour, corners and elevation at a glance.
const fieldNotes = {
  id: "field-notes",
  palette: {
    light: {
      bg: "#faf6ec", surface: "#fffdf7", surfaceAlt: "#efe8d6", surfaceAccent: "#d9e8cd", border: "#ddd3bd", borderControl: "#857a60",
      text: "#26231a", textBody: "#3a3628", textMuted: "#544e3c", textSub: "#686049", textWeak: "#857a60",
      primary: "#285c35", contentBrand: "#23512d",
    },
    dark: {
      bg: "#12170f", surface: "#1b2217", surfaceAlt: "#252d20", surfaceAccent: "#2f4a2f", border: "#3d4735", borderControl: "#7c8870",
      text: "#f2f5ec", textBody: "#e0e5d8", textMuted: "#c9d0be", textSub: "#a3ad97", textWeak: "#8b967e",
      primary: "#477c54", contentBrand: "#a8d994",
    },
  },
  tokens: {
    radius: { sm: 2, md: 4, lg: 6, xl: 10 },
    shadow: {
      raised: { color: "#3b2f16", opacity: 0.18, radius: 0, offsetY: 3 },
      floating: { color: "#3b2f16", opacity: 0.26, radius: 6, offsetY: 6 },
    },
  },
  controls: { button: { appearance: "raised", shape: "rounded" } },
  material: {
    canvas: { layers: ["grain"], seed: "field-notes", intensity: 0.08, active: false },
    surface: { blurStrength: 0.5, fillOpacity: 0.9 },
  },
  interactions: { contentTransition: "rise", selectionMotion: "slide" },
  compositions: { collection: "cards", toolbar: "collapsible" },
  screens: { overview: "landscape" },
} as const;

/** Input for `defineHjmDesignProfile`. Shared fixtures carry no package dependency, so each showcase resolves it;
 * `undefined` is the HJM default. */
export function previewProductInput(id: PreviewProductDesign) {
  return id === "default" ? undefined : fieldNotes;
}
