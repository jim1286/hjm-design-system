import { expect, it } from "vitest";
import { defineHjmDesignProfile, resolveDesignProfileSurfaceMaterial } from "../src/design-profile.js";
import { contrastRatio, paletteContrastRules } from "../src/palette-contrast.js";
import { THEMES } from "../src/colors.js";
import { heading, radius, shadow, typography } from "../src/foundations.js";
import { productProfileInput } from "./fixtures/product-profile.js";

it("is the HJM default when a product hands in nothing", () => {
  const profile = defineHjmDesignProfile();
  expect(profile.palette).toEqual(THEMES);
  expect(profile.tokens).toMatchObject({ radius, typography, heading, shadow });
  expect(profile.material).toEqual({ canvas: null, card: null, surface: null });
  expect(profile.controls).toBeUndefined();
});

it("keeps what the product names and fills every other role from the default, per theme", () => {
  const product = defineHjmDesignProfile(productProfileInput);
  expect(product.id).toBe("berry-market");
  for (const theme of ["light", "dark"] as const) {
    expect(product.palette[theme]).toMatchObject(productProfileInput.palette[theme]);
    expect(product.palette[theme].border).toBe(THEMES[theme].border);
    expect(product.palette[theme].dangerFill).toBe(THEMES[theme].dangerFill);
  }
  expect(product.tokens.radius).toEqual({ ...radius, sm: 2, md: 4, lg: 6 });
  expect(product.tokens.shadow).toEqual(shadow);
  expect(product.interactions).toEqual({ contentTransition: "rise", selectionMotion: "slide" });

  const lightOnly = defineHjmDesignProfile({ palette: { light: { primary: "#9d174d" } }, compositions: { collection: "grid" } });
  expect(lightOnly.palette.light.primary).toBe("#9d174d");
  expect(lightOnly.palette.dark).toEqual(THEMES.dark);
  expect(lightOnly.compositions).toEqual({ collection: "grid", toolbar: "inline" });
  // One product's choice must not leak into the default the next caller gets.
  expect(defineHjmDesignProfile().compositions.collection).toBe("rows");
  expect(Object.isFrozen(product.tokens.radius)).toBe(true);
});

it("owns its resolved copy without freezing caller arrays or material state", () => {
  const families = ["My Font", "sans-serif"];
  const layers = ["noise"] as const;
  const material = { layers, intensity: 0.1 };
  const custom = defineHjmDesignProfile({ tokens: { fontFamily: { ui: families } }, material: { card: material } });
  families.push("Another Font");
  material.intensity = 0.3;
  expect(custom.tokens.fontFamily.ui).toEqual(["My Font", "sans-serif"]);
  expect(custom.material.card?.intensity).toBe(0.1);
  expect(Object.isFrozen(material)).toBe(false);
  expect(Object.isFrozen(layers)).toBe(false);
});

it("rejects configurations that weaken readability or specify unimplemented variants", () => {
  expect(() => defineHjmDesignProfile({ palette: { light: { primary: "#ffffff", onPrimary: "#ffffff" } } })).toThrow(/contrast/);
  expect(() => defineHjmDesignProfile({ tokens: { radius: { full: 2 } } })).toThrow(/full radius/);
  expect(() => defineHjmDesignProfile({ tokens: { typography: { body: { fontSize: 8 } } } })).toThrow(/typography/);
  expect(() => defineHjmDesignProfile({ material: { canvas: { intensity: 1.5 } } })).toThrow(/intensity/);
  // Persisted JSON can outlive a package version; fail rather than silently changing layout.
  expect(() => defineHjmDesignProfile(JSON.parse('{"compositions":{"collection":"masonry"}}'))).toThrow(/collection/);
  expect(() => defineHjmDesignProfile(JSON.parse('{"extends":"retro"}'))).toThrow(/extends/);
});

it("fills headings from the default and lets explicit visual levels override typography aliases", () => {
  const custom = defineHjmDesignProfile({ tokens: {
    typography: { heading: { fontSize: 22, lineHeight: 30 }, title: { fontWeight: "700" } },
    heading: { level1: { lineHeight: 34 }, level3: { fontSize: 23 } },
  } });
  // Deprecated level1/2 follow the typography heading alias like level3; explicit heading values win.
  expect(custom.tokens.heading.level1).toEqual({ fontSize: 22, lineHeight: 34, fontWeight: "600", letterSpacing: -0.2 });
  expect(custom.tokens.heading.level2).toEqual({ fontSize: 22, lineHeight: 30, fontWeight: "600", letterSpacing: -0.2 });
  expect(custom.tokens.heading.level3).toEqual({ fontSize: 23, lineHeight: 30, fontWeight: "600", letterSpacing: -0.2 });
  expect(custom.tokens.heading.level4).toEqual(heading.level4);
  expect(custom.tokens.heading.level5.fontWeight).toBe("700");
  expect(Object.isFrozen(custom.tokens.heading.level1)).toBe(true);
});

it("caps every default and product type step at typography.heading (2026-10-17 display tier removed)", () => {
  const { tokens } = defineHjmDesignProfile();
  for (const step of [...Object.values(tokens.typography), ...Object.values(tokens.heading)]) expect(step.fontSize).toBeLessThanOrEqual(24);
  expect(() => defineHjmDesignProfile({ tokens: { heading: { level1: { fontSize: 25, lineHeight: 32 } } } })).toThrow(/typography/);
  expect(() => defineHjmDesignProfile({ tokens: { typography: { heading: { fontSize: 30, lineHeight: 40 } } } })).toThrow(/typography/);
});

it("rejects invalid heading metrics and unknown persisted heading levels", () => {
  expect(() => defineHjmDesignProfile({ tokens: { heading: { level1: { fontSize: 8 } } } })).toThrow(/typography/);
  expect(() => defineHjmDesignProfile({ tokens: { heading: { level2: { fontSize: 20, lineHeight: 16 } } } })).toThrow(/typography/);
  expect(() => defineHjmDesignProfile(JSON.parse('{"tokens":{"heading":{"level1":{"fontWeight":"900"}}}}'))).toThrow(/fontWeight/);
  expect(() => defineHjmDesignProfile(JSON.parse('{"tokens":{"heading":{"level6":{"fontSize":20}}}}'))).toThrow(/heading level/);
});

it("copies the surface treatment independently of optional textures and fills its missing fields", () => {
  const insetShadows = [{ color: "#112233", opacity: 0.15, radius: 8, offsetX: -2, offsetY: 3 }];
  const card = { layers: ["glow"], intensity: 0.1 } as const;
  const profile = defineHjmDesignProfile({ material: { card, surface: { blurStrength: 0.5, fillOpacity: 0.9, insetShadows } } });
  insetShadows[0]!.radius = 17;
  expect(profile.material.surface?.insetShadows[0]?.radius).toBe(8);
  expect(Object.isFrozen(insetShadows[0])).toBe(false);
  expect(Object.isFrozen(profile.material.surface?.insetShadows)).toBe(true);
  expect(profile.material.card).toEqual(card);
  expect(defineHjmDesignProfile({ material: { surface: { blurStrength: 0.25 } } }).material.surface).toEqual({ blurStrength: 0.25, fillOpacity: 1, insetShadows: [] });
  expect(defineHjmDesignProfile({ material: { surface: null } }).material.surface).toBeNull();
});

it("raises translucent fill for actual palette contrast over arbitrary backdrop colors", () => {
  const profile = defineHjmDesignProfile({ ...productProfileInput, material: { surface: { blurStrength: 0.5, fillOpacity: 0.85 } } });
  // The dark product and both default palettes cannot read at 0.85; the default light one needs a solid fill.
  for (const [palette, raised] of [
    [profile.palette.light, false], [profile.palette.dark, true], [THEMES.light, true], [THEMES.dark, true],
  ] as const) {
    const resolved = resolveDesignProfileSurfaceMaterial(profile, palette)!;
    expect(resolved.fillOpacity > 0.85).toBe(raised);
    for (const backdrop of ["#000000", "#ffffff", "#ff0000", "#00ff00", "#0000ff", "#c3e5a1", "#564b72"]) {
      const composite = "#" + [1, 3, 5].map(offset => Math.round(Number.parseInt(palette.bg.slice(offset, offset + 2), 16) * resolved.fillOpacity + Number.parseInt(backdrop.slice(offset, offset + 2), 16) * (1 - resolved.fillOpacity)).toString(16).padStart(2, "0")).join("");
      for (const rule of paletteContrastRules.filter(rule => rule.background === "bg")) expect(contrastRatio(palette[rule.foreground], composite)).toBeGreaterThanOrEqual(rule.minimum);
    }
  }
  expect(resolveDesignProfileSurfaceMaterial(profile, profile.palette.dark)!.fillOpacity).toBeLessThan(1);
  expect(resolveDesignProfileSurfaceMaterial(undefined, THEMES.light)).toBeNull();
  // Without blur a tint alone would only imitate glass, so the fill stays solid.
  const plain = defineHjmDesignProfile({ material: { surface: { fillOpacity: 0.85 } } });
  expect(resolveDesignProfileSurfaceMaterial(plain, THEMES.light)!.fillOpacity).toBe(1);
});

it("rejects persisted invalid material before either renderer touches an optional host", () => {
  for (const surface of [
    { blurStrength: 1.1 }, { fillOpacity: 0.2 }, { insetShadows: null },
    { insetShadows: [{ color: "red", opacity: 0.2, radius: 8, offsetX: 0, offsetY: 3 }] },
    { insetShadows: [{ color: "#112233", opacity: 0.2, radius: 8, offsetX: 97, offsetY: 3 }] },
  ]) expect(() => defineHjmDesignProfile(JSON.parse(JSON.stringify({ material: { surface } })))).toThrow(/surface material|inset shadow/);
});
