import { expect, it } from "vitest";
import { defineHjmDesignProfile, hjmDesignPresets, resolveDesignProfileSurfaceMaterial } from "../src/design-profile.js";
import { checkPaletteContrast, contrastRatio, paletteContrastRules } from "../src/palette-contrast.js";
import { ACCENTS, THEMES } from "../src/colors.js";
import { heading } from "../src/foundations.js";

it("keeps the neutral palette compatible and gives each requested preset a distinct arrangement", () => {
  expect(Object.keys(hjmDesignPresets).filter(id => id !== "neutral")).toHaveLength(10);
  expect(hjmDesignPresets.neutral.palette).toEqual(THEMES);
  expect(new Set(["retro", "paper", "forest"].map(name => hjmDesignPresets[name as "retro" | "paper" | "forest"].screens.overview)).size).toBe(3);
  for (const preset of Object.values(hjmDesignPresets)) {
    expect(checkPaletteContrast(preset.palette.light)).toEqual([]);
    expect(checkPaletteContrast(preset.palette.dark)).toEqual([]);
  }
});

it("keeps the fixed accent inks readable on terminal's tinted light canvas", () => {
  // ACCENTS are not part of the profile palette, which is why terminal light is tinted rather than a dark console.
  for (const background of ["bg", "surface"] as const) {
    for (const ink of Object.values(ACCENTS.light)) expect(contrastRatio(ink, hjmDesignPresets.terminal.palette.light[background])).toBeGreaterThanOrEqual(4.5);
  }
});

it("inherits all axes but lets an app replace only one choice without modifying the built-in", () => {
  const custom = defineHjmDesignProfile({ extends: "forest", id: "my-app", compositions: { collection: "rows" }, interactions: { selectionMotion: "none" } });
  expect(custom.id).toBe("my-app");
  expect(custom.palette).toEqual(hjmDesignPresets.forest.palette);
  expect(custom.compositions).toEqual({ collection: "rows", toolbar: "collapsible" });
  expect(custom.interactions).toEqual({ contentTransition: "rise", selectionMotion: "none" });
  expect(hjmDesignPresets.forest.compositions.collection).toBe("cards");
  expect(Object.isFrozen(custom.tokens.radius)).toBe(true);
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
  expect(() => defineHjmDesignProfile(JSON.parse('{"extends":"missing"}'))).toThrow(/preset/);
});

it("inherits headings independently and lets explicit visual levels override typography aliases", () => {
  const custom = defineHjmDesignProfile({ extends: "editorial", tokens: {
    typography: { heading: { fontSize: 22, lineHeight: 30 }, title: { fontWeight: "600" } },
    heading: { level1: { lineHeight: 34 }, level3: { fontSize: 23 } },
  } });
  expect(hjmDesignPresets.neutral.tokens.heading).toEqual(heading);
  // Deprecated level1/2 follow the typography heading alias like level3; explicit heading values win.
  expect(custom.tokens.heading.level1).toEqual({ fontSize: 22, lineHeight: 34, fontWeight: "500", letterSpacing: -0.2 });
  expect(custom.tokens.heading.level2).toEqual({ fontSize: 22, lineHeight: 30, fontWeight: "500", letterSpacing: -0.2 });
  expect(custom.tokens.heading.level3).toEqual({ fontSize: 23, lineHeight: 30, fontWeight: "500", letterSpacing: -0.2 });
  expect(custom.tokens.heading.level5.fontWeight).toBe("600");
  expect(defineHjmDesignProfile({ extends: "editorial" }).tokens.heading).toEqual(hjmDesignPresets.editorial.tokens.heading);
  expect(Object.isFrozen(custom.tokens.heading.level1)).toBe(true);
});

it("caps every preset and custom type step at typography.heading (2026-10-17 display tier removed)", () => {
  for (const preset of Object.values(hjmDesignPresets)) {
    for (const step of [...Object.values(preset.tokens.typography), ...Object.values(preset.tokens.heading)]) expect(step.fontSize).toBeLessThanOrEqual(24);
  }
  expect(hjmDesignPresets.editorial.tokens.heading.level1.fontSize).toBe(24);
  // Brutalist keeps only its heavy heading weight; sizes follow the shared scale.
  expect(hjmDesignPresets.brutalist.tokens.heading.level1).toEqual({ fontSize: 24, lineHeight: 32, fontWeight: "800", letterSpacing: -0.2 });
  expect(hjmDesignPresets.brutalist.tokens.heading.level4.fontWeight).toBe("500");
  expect(() => defineHjmDesignProfile({ tokens: { heading: { level1: { fontSize: 25, lineHeight: 32 } } } })).toThrow(/typography/);
  expect(() => defineHjmDesignProfile({ tokens: { typography: { heading: { fontSize: 30, lineHeight: 40 } } } })).toThrow(/typography/);
});

it("rejects invalid heading metrics and unknown persisted heading levels", () => {
  expect(() => defineHjmDesignProfile({ tokens: { heading: { level1: { fontSize: 8 } } } })).toThrow(/typography/);
  expect(() => defineHjmDesignProfile({ tokens: { heading: { level2: { fontSize: 20, lineHeight: 16 } } } })).toThrow(/typography/);
  expect(() => defineHjmDesignProfile(JSON.parse('{"tokens":{"heading":{"level1":{"fontWeight":"900"}}}}'))).toThrow(/fontWeight/);
  expect(() => defineHjmDesignProfile(JSON.parse('{"tokens":{"heading":{"level6":{"fontSize":20}}}}'))).toThrow(/heading level/);
});


it("inherits and copies surface treatment independently of optional textures", () => {
  const insetShadows = [{ color: "#112233", opacity: 0.15, radius: 8, offsetX: -2, offsetY: 3 }];
  const input = { blurStrength: 0.5, fillOpacity: 0.9, insetShadows };
  const profile = defineHjmDesignProfile({ extends: "glass", material: { surface: input } });
  insetShadows[0]!.radius = 17;
  expect(profile.material.surface?.insetShadows[0]?.radius).toBe(8);
  expect(Object.isFrozen(insetShadows[0])).toBe(false);
  expect(Object.isFrozen(profile.material.surface?.insetShadows)).toBe(true);
  expect(profile.material.card).toEqual(hjmDesignPresets.glass.material.card);
  expect(defineHjmDesignProfile({ extends: "glass", material: { surface: { blurStrength: 0.25 } } }).material.surface?.fillOpacity).toBe(hjmDesignPresets.glass.material.surface?.fillOpacity);
  expect(defineHjmDesignProfile({ extends: "glass", material: { surface: null } }).material.surface).toBeNull();
});

it("raises glass opacity for actual palette contrast over arbitrary backdrop colors", () => {
  const profile = defineHjmDesignProfile({ extends: "glass", material: { surface: { fillOpacity: 0.85 } } });
  for (const palette of [profile.palette.light, profile.palette.dark, hjmDesignPresets.forest.palette.light]) {
    const resolved = resolveDesignProfileSurfaceMaterial(profile, palette)!;
    expect(resolved.fillOpacity).toBeGreaterThan(profile.material.surface!.fillOpacity);
    for (const backdrop of ["#000000", "#ffffff", "#ff0000", "#00ff00", "#0000ff", "#c3e5a1", "#564b72"]) {
      const composite = "#" + [1, 3, 5].map(offset => Math.round(Number.parseInt(palette.bg.slice(offset, offset + 2), 16) * resolved.fillOpacity + Number.parseInt(backdrop.slice(offset, offset + 2), 16) * (1 - resolved.fillOpacity)).toString(16).padStart(2, "0")).join("");
      for (const rule of paletteContrastRules.filter(rule => rule.background === "bg")) expect(contrastRatio(palette[rule.foreground], composite)).toBeGreaterThanOrEqual(rule.minimum);
    }
  }
  expect(resolveDesignProfileSurfaceMaterial(undefined, THEMES.light)).toBeNull();
  for (const theme of ["light", "dark"] as const) expect(resolveDesignProfileSurfaceMaterial(hjmDesignPresets.glass, hjmDesignPresets.glass.palette[theme])!.fillOpacity).toBeLessThan(1);
});

it("rejects persisted invalid material before either renderer touches an optional host", () => {
  for (const surface of [
    { blurStrength: 1.1 }, { fillOpacity: 0.2 }, { insetShadows: null },
    { insetShadows: [{ color: "red", opacity: 0.2, radius: 8, offsetX: 0, offsetY: 3 }] },
    { insetShadows: [{ color: "#112233", opacity: 0.2, radius: 8, offsetX: 97, offsetY: 3 }] },
  ]) expect(() => defineHjmDesignProfile(JSON.parse(JSON.stringify({ material: { surface } })))).toThrow(/surface material|inset shadow/);
});
