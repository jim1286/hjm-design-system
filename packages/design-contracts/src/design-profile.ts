import { buttonRecipe, resolveDefaultButtonShape, type ButtonAppearance, type ButtonShape } from "./base-recipes.js";
import { THEMES, type ResolvedTheme, type ThemeColors } from "./colors.js";
import { radius, fontFamily, typography, heading, shadow, type FontWeightValue, type FontFamilyRoles } from "./foundations.js";
import { screenExitRecipe, type ScreenExitAppearance } from "./screen-patterns.js";
import { checkPaletteContrast, mergeBrandPalette, resolveSurfaceFillOpacity } from "./palette-contrast.js";
import { resolveEffectSurface, type EffectSurfaceDescriptor } from "./effect-surface.js";
import type { ContentTransitionPreset } from "./content-transition.js";

/** HJM ships one look; each product hands in its own colours and character as data (2027-01-01 user decision, the ten
 * built-in themes were removed because no product used them). The renderer owns each host translation.
 * Keep business state/callbacks outside it so a visual change cannot replace a draft.
 * See docs/design-profile.md for the staged renderer integration and coverage limits. */
type RadiusTokens = Readonly<Record<keyof typeof radius, number>>;
type TypeToken = Readonly<{ fontSize: number; lineHeight: number; fontWeight: FontWeightValue; letterSpacing?: number }>;
type TypographyTokens = Readonly<Record<keyof typeof typography, TypeToken>>;
type HeadingTokens = Readonly<Record<keyof typeof heading, TypeToken>>;
type ShadowToken = Readonly<{ color: string; opacity: number; radius: number; offsetY: number }>;
type ShadowTokens = Readonly<Record<keyof typeof shadow, ShadowToken>>;
type SurfaceMaterial = Readonly<{
  /** Host-relative strength; Web maps 1 to 32px, Native host calibrates its own blur. */
  blurStrength: number;
  /** Requested semantic fill; the renderer raises opacity when background contrast requires it. */
  fillOpacity: number;
  insetShadows: readonly Readonly<ShadowToken & { offsetX: number }>[];
}>;
type Palette = Readonly<Record<ResolvedTheme, Readonly<ThemeColors>>>;
export type HjmDesignProfile = Readonly<{
  id: string;
  /** Optional brand defaults. The shared renderer still owns behavior, dimensions and states. */
  controls?: Readonly<{ button?: Readonly<{ appearance: ButtonAppearance; shape: ButtonShape }>; screenExit?: Readonly<{ appearance: ScreenExitAppearance }> }>;
  palette: Palette;
  tokens: Readonly<{
    radius: RadiusTokens;
    fontFamily: FontFamilyRoles;
    typography: TypographyTokens;
    heading: HeadingTokens;
    shadow: ShadowTokens;
  }>;
  material: Readonly<Record<"canvas" | "card", EffectSurfaceDescriptor | null> & { surface?: SurfaceMaterial | null }>;
  interactions: Readonly<{
    contentTransition: ContentTransitionPreset;
    selectionMotion: "none" | "slide";
  }>;
  compositions: Readonly<{
    collection: "rows" | "cards" | "grid";
    toolbar: "inline" | "collapsible";
  }>;
  screens: Readonly<{ overview: "dashboard" | "editorial" | "landscape" }>;
}>;

/** A custom app profile is data, not a mutable global registry or renderer import.
 * Partial records fall back to the HJM default independently in light and dark. */
export type HjmDesignProfileInput = Readonly<{
  id?: string;
  controls?: Readonly<{ button?: Readonly<{ appearance?: ButtonAppearance; shape?: ButtonShape }>; screenExit?: Readonly<{ appearance?: ScreenExitAppearance }> }>;
  palette?: Readonly<Partial<Record<ResolvedTheme, Readonly<Partial<ThemeColors>>>>>;
  tokens?: Readonly<{
    radius?: Readonly<Partial<RadiusTokens>>;
    fontFamily?: Readonly<Partial<HjmDesignProfile["tokens"]["fontFamily"]>>;
    typography?: Readonly<Partial<Record<keyof typeof typography, Partial<TypeToken>>>>;
    heading?: Readonly<Partial<Record<keyof typeof heading, Partial<TypeToken>>>>;
    shadow?: Readonly<Partial<Record<keyof typeof shadow, Partial<ShadowToken>>>>;
  }>;
  material?: Readonly<Partial<Pick<HjmDesignProfile["material"], "canvas" | "card">> & { surface?: Partial<SurfaceMaterial> | null }>;
  interactions?: Readonly<Partial<HjmDesignProfile["interactions"]>>;
  compositions?: Readonly<Partial<HjmDesignProfile["compositions"]>>;
  screens?: Readonly<Partial<HjmDesignProfile["screens"]>>;
}>;

const neutral: HjmDesignProfile = {
  id: "neutral", palette: THEMES,
  tokens: { radius, fontFamily, typography, heading, shadow },
  material: { canvas: null, card: null, surface: null },
  interactions: { contentTransition: "fade", selectionMotion: "slide" },
  compositions: { collection: "rows", toolbar: "inline" },
  screens: { overview: "dashboard" },
};

function freeze<T>(value: T): T {
  if (value !== null && typeof value === "object") {
    for (const item of Object.values(value)) freeze(item);
    Object.freeze(value);
  }
  return value;
}

function choose<T extends string>(value: T, allowed: readonly T[], field: string): void {
  if (!allowed.includes(value)) throw new TypeError(`Unsupported design profile ${field}`);
}

function merge(base: HjmDesignProfile, input: HjmDesignProfileInput): HjmDesignProfile {
  // A stored profile may still carry a removed field such as `extends`; dropping it in silence would show another look.
  for (const key of Object.keys(input)) {
    if (!["id", "palette", "tokens", "controls", "material", "interactions", "compositions", "screens"].includes(key)) throw new TypeError(`Unsupported design profile field ${key}`);
  }
  for (const role of Object.keys(input.material ?? {})) {
    if (!["canvas", "card", "surface"].includes(role)) throw new TypeError("Unsupported design profile material role");
  }
  const requestedSurface = input.material?.surface;
  if (requestedSurface !== undefined && requestedSurface !== null && (typeof requestedSurface !== "object" || Array.isArray(requestedSurface))) throw new TypeError("Invalid design profile surface material");
  for (const key of Object.keys(requestedSurface ?? {})) {
    if (!["blurStrength", "fillOpacity", "insetShadows"].includes(key)) throw new TypeError("Unsupported design profile surface material field");
  }
  const palette = {
    light: mergeBrandPalette(base.palette.light, input.palette?.light),
    dark: mergeBrandPalette(base.palette.dark, input.palette?.dark),
  };
  // fromEntries loses fixed keys; iteration over the complete base preserves every role.
  const type = Object.fromEntries(Object.entries(base.tokens.typography).map(([key, value]) => [key, { ...value, ...input.tokens?.typography?.[key as keyof TypographyTokens] }])) as unknown as TypographyTokens;
  // Every heading level follows a typography role, with explicit heading overrides last, and preserves
  // inherited heading values on empty input. Deprecated level1/2 follow `heading` like level3 since the
  // display tier was removed (2026-10-17 user decision, "큰 글자 정책은 없애").
  const aliases = { level1: "heading", level2: "heading", level3: "heading", level4: "titleLarge", level5: "title" } as const;
  for (const key of Object.keys(input.tokens?.heading ?? {})) {
    if (!Object.prototype.hasOwnProperty.call(heading, key)) throw new TypeError("Unsupported design profile heading level");
  }
  const headings = Object.fromEntries(Object.entries(base.tokens.heading).map(([key, value]) => {
    const level = key as keyof HeadingTokens;
    const alias = level in aliases ? aliases[level as keyof typeof aliases] : undefined;
    return [level, { ...value, ...(alias ? input.tokens?.typography?.[alias] : undefined), ...input.tokens?.heading?.[level] }];
  })) as unknown as HeadingTokens;
  // The complete base shadow record has the same key-preservation guarantee.
  const elevation = Object.fromEntries(Object.entries(base.tokens.shadow).map(([key, value]) => [key, { ...value, ...input.tokens?.shadow?.[key as keyof ShadowTokens] }])) as unknown as ShadowTokens;
  const requestedFonts = input.tokens?.fontFamily;
  for (const role of Object.keys(requestedFonts ?? {})) {
    if (!["ui", "code", "display", "reading"].includes(role)) throw new TypeError("Unsupported design profile font role");
    const families = requestedFonts?.[role as keyof FontFamilyRoles];
    if (families !== undefined && (!Array.isArray(families) || !families.length || families.some(family => typeof family !== "string" || !family.trim()))) throw new TypeError("Design profile font families must not be empty");
  }
  const display = requestedFonts?.display ?? base.tokens.fontFamily.display;
  const reading = requestedFonts?.reading ?? base.tokens.fontFamily.reading;
  const profile: HjmDesignProfile = {
    id: input.id ?? base.id, palette,
    ...(input.controls || base.controls ? { controls: {
      ...(input.controls?.button || base.controls?.button || !(input.controls?.screenExit || base.controls?.screenExit) ? { button: {
        appearance: input.controls?.button?.appearance ?? base.controls?.button?.appearance ?? buttonRecipe.defaults.appearance,
        shape: input.controls?.button?.shape ?? base.controls?.button?.shape ?? resolveDefaultButtonShape({ ...base.tokens.radius, ...input.tokens?.radius }),
      } } : {}),
      ...(input.controls?.screenExit || base.controls?.screenExit ? { screenExit: {
        appearance: input.controls?.screenExit?.appearance ?? base.controls?.screenExit?.appearance ?? screenExitRecipe.defaultAppearance,
      } } : {}),
    } } : {}),
    tokens: {
      radius: { ...base.tokens.radius, ...input.tokens?.radius },
      // Copy caller-owned arrays: freezing the resolved profile must never freeze app input.
      fontFamily: { ui: [...(input.tokens?.fontFamily?.ui ?? base.tokens.fontFamily.ui)], code: [...(input.tokens?.fontFamily?.code ?? base.tokens.fontFamily.code)],
        ...(display ? { display: [...display] } : {}), ...(reading ? { reading: [...reading] } : {}) },
      typography: type, heading: headings, shadow: elevation,
    },
    material: { ...base.material, ...input.material, surface: input.material?.surface === null ? null
      : input.material?.surface === undefined ? base.material.surface ?? null
      : { blurStrength: 0, fillOpacity: 1, insetShadows: [], ...base.material.surface, ...input.material.surface } },
    interactions: { ...base.interactions, ...input.interactions },
    compositions: { ...base.compositions, ...input.compositions },
    screens: { ...base.screens, ...input.screens },
  };
  for (const key of Object.keys(input.controls ?? {})) if (key !== "button" && key !== "screenExit") throw new TypeError("Unsupported design profile control");
  for (const key of Object.keys(input.controls?.screenExit ?? {})) if (key !== "appearance") throw new TypeError("Unsupported design profile screen exit setting");
  if (profile.controls?.screenExit) choose(profile.controls.screenExit.appearance, Object.keys(screenExitRecipe.appearances), "screen exit appearance");
  for (const key of Object.keys(input.controls?.button ?? {})) if (key !== "appearance" && key !== "shape") throw new TypeError("Unsupported design profile button setting");
  if (profile.controls?.button) {
    choose(profile.controls.button.appearance, ["flat", "raised"], "button appearance");
    choose(profile.controls.button.shape, ["rounded", "pill"], "button shape");
  }
  if (!profile.id.trim()) throw new TypeError("Design profile id must not be empty");
  for (const mode of ["light", "dark"] as const) {
    for (const [key, value] of Object.entries(palette[mode])) {
      if (!(key in THEMES[mode]) || !/^#[0-9a-f]{6}$/i.test(value)) throw new TypeError(`Invalid design profile palette ${mode}.${key}`);
    }
    if (checkPaletteContrast(palette[mode]).length) throw new RangeError(`Design profile ${mode} palette fails required contrast pairs`);
  }
  for (const [key, value] of Object.entries(profile.tokens.radius)) {
    if (!(key in radius) || !Number.isFinite(value) || value < 0 || value > 999) throw new RangeError("Invalid design profile radius");
  }
  // Circles/pills retain their semantic geometry; product corners apply to other roles.
  if (profile.tokens.radius.full !== radius.full) throw new RangeError("Design profile must preserve full radius");
  // No profile may enlarge text past the HJM ceiling, `typography.heading` (2026-10-17 user decision, "글자 너무 커",
  // "큰 글자 정책은 없애"). Before, up to 96 was allowed and presets drew 30–56px headings.
  for (const value of [...Object.values(type), ...Object.values(headings)]) {
    if (!Number.isFinite(value.fontSize) || value.fontSize < 11 || value.fontSize > typography.heading.fontSize || !Number.isFinite(value.lineHeight) || value.lineHeight < value.fontSize || value.lineHeight > 144) throw new RangeError("Invalid design profile typography");
    if (value.letterSpacing !== undefined && (!Number.isFinite(value.letterSpacing) || Math.abs(value.letterSpacing) > 2)) throw new RangeError("Invalid design profile letter spacing");
    choose(value.fontWeight, ["400", "500", "600", "700", "800"], "fontWeight");
  }
  for (const families of Object.values(profile.tokens.fontFamily)) {
    if (!Array.isArray(families) || !families.length || families.some(family => typeof family !== "string" || !family.trim())) throw new TypeError("Design profile font families must not be empty");
  }
  for (const token of Object.values(elevation)) {
    if (!/^#[0-9a-f]{6}$/i.test(token.color) || !Number.isFinite(token.opacity) || token.opacity < 0 || token.opacity > 1 || !Number.isFinite(token.radius) || token.radius < 0 || token.radius > 96 || !Number.isFinite(token.offsetY) || Math.abs(token.offsetY) > 96) throw new RangeError("Invalid design profile shadow");
  }
  const surface = profile.material.surface;
  if (surface) {
    // Keep a readable semantic fill rather than copying a low-alpha reference card.
    // Native can fail to supply blur and must always retain its opaque fallback.
    if (!Number.isFinite(surface.blurStrength) || surface.blurStrength < 0 || surface.blurStrength > 1 || !Number.isFinite(surface.fillOpacity) || surface.fillOpacity < 0.85 || surface.fillOpacity > 1) throw new RangeError("Invalid design profile surface material");
    if (!Array.isArray(surface.insetShadows) || surface.insetShadows.length > 2) throw new RangeError("Invalid design profile inset shadows");
    for (const token of surface.insetShadows) {
      if (!/^#[0-9a-f]{6}$/i.test(token.color) || !Number.isFinite(token.opacity) || token.opacity < 0 || token.opacity > 1 || !Number.isFinite(token.radius) || token.radius < 0 || token.radius > 96 || !Number.isFinite(token.offsetY) || Math.abs(token.offsetY) > 96 || !Number.isFinite(token.offsetX) || Math.abs(token.offsetX) > 96) throw new RangeError("Invalid design profile inset shadow");
    }
  }
  const effects = Object.fromEntries((["canvas", "card"] as const).map(role => {
    const descriptor = profile.material[role];
    if (descriptor === null) return [role, null];
    resolveEffectSurface(descriptor);
    // Deep-copy material data as well: the resolved profile must not own caller state.
    return [role, { ...descriptor, ...(descriptor.layers ? { layers: [...descriptor.layers] } : {}), ...(descriptor.colors ? { colors: descriptor.colors.map(color => ({ ...color })) } : {}) }];
  })) as Pick<HjmDesignProfile["material"], "canvas" | "card">;
  const material = { ...effects, surface: surface ? { ...surface, insetShadows: surface.insetShadows.map(token => ({ ...token })) } : null };
  choose(profile.interactions.contentTransition, ["fade", "rise", "slide", "scale"], "contentTransition");
  choose(profile.interactions.selectionMotion, ["none", "slide"], "selectionMotion");
  choose(profile.compositions.collection, ["rows", "cards", "grid"], "collection");
  choose(profile.compositions.toolbar, ["inline", "collapsible"], "toolbar");
  choose(profile.screens.overview, ["dashboard", "editorial", "landscape"], "overview");
  return freeze({ ...profile, material });
}

/** With no input this is the HJM default itself. */
export function defineHjmDesignProfile(input: HjmDesignProfileInput = {}): HjmDesignProfile {
  return merge(neutral, input);
}

/** Resolve the readable fill against black/white backdrop extremes using the
 * final product palette, including brandPalette overrides. Blur is decorative:
 * it cannot be used as evidence of text contrast over arbitrary app content. */
export function resolveDesignProfileSurfaceMaterial(profile: HjmDesignProfile | undefined, palette: Readonly<ThemeColors>): SurfaceMaterial | null {
  const material = profile?.material.surface;
  if (!material) return null;
  // Transparency requires a real backdrop effect. Plain surfaces stay solid
  // on both hosts instead of becoming tint-only imitations of a glass material.
  if (!material.blurStrength) return { ...material, fillOpacity: 1 };
  return { ...material, fillOpacity: resolveSurfaceFillOpacity(material.fillOpacity, palette) };
}
