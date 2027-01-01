import { ACCENTS, accentFill, accentTint, compositeColor, withAlpha, type ResolvedTheme, type ThemeColors } from "./colors.js";
import { control, easing, fontWeight, motion, progressMotion, radius, spacing, stroke, typography } from "./foundations.js";
import type { FontWeightValue, GlyphSize, PressMotion, PressScale, TextVariant } from "./foundations.js";
import { quietBorder } from "./semantic-colors.js";
import { resolveStatusSurface, type StatusSurfaceTone } from "./status-surface.js";

export type ButtonTone = "primary" | "secondary" | "outline" | "ghost" | "weak" | "danger" | "dangerWeak" | "dangerSecondary" | "link";
/** Corner geometry of the control frame. Mirrors `IconButtonShape`. */
export type ButtonAppearance = "flat" | "raised";
export type ButtonShape = "rounded" | "pill";
/**
 * Where the label sits inside the frame. `center` is the action default;
 * `leading` is for a full-width row action whose label reads as list copy.
 */
export type ButtonAlign = "center" | "leading";
export type ButtonSize = keyof typeof control.buttonHeight;
export type SurfaceTone = "default" | "raised" | "accent" | "sunken" | "subtle" | "selected" | "filled";
export type SurfacePadding = "none" | keyof typeof spacing;
export type SurfaceRadius = keyof typeof radius;
export type FieldVariant = "surface" | "inset";
export type FieldShape = "medium" | "large" | "full";

/** A tinted plate is a share of its colour; a dark page needs twice the share before the plate shows. */
const weakFill = { light: accentTint.weak, dark: accentTint.strong } as const;
/** `danger` text is its own plate's colour, so on dark it stops at 12%: from 14% the label drops under 4.5:1. */
const dangerWeakFill = { light: accentTint.weak, dark: 0.12 } as const;
const solidFill = { light: 1, dark: 1 } as const;

/** Small renderer entry point for the three foundational visual recipes. */
export const buttonRecipe = {
  slots: ["root", "face", "side", "leading", "label", "trailing", "spinner"] as const,
  defaults: { tone: "primary", size: "medium", shape: "pill", align: "center", appearance: "flat", pressMotion: "scale" } as const,
  // A solid underside belongs to the button, rather than a product's second press/state engine.
  raised: { depths: { small: 3, medium: 4, large: 5 }, sideShade: 0.25, settleDuration: 120 },
  // Every tone keeps this frame, transparent where the tone has no border, so swapping tone never changes the
  // button's size: Native drew it only for bordered tones and a 팔로잉 (secondary) button stood 2pt wider than the
  // 팔로우 (primary) one in the same column (2026-12-09 Utilverse QA). Web's `.hjm-button` always had it.
  frameBorderWidth: 1,
  tones: {
    primary: { background: "primary", backgroundAlpha: solidFill, content: "onPrimary", border: null, borderAlpha: 1, paddingHorizontal: null },
    // The quieter partner of `primary`: the base surface, body-coloured copy and the control outline at half strength
    // (2026-12-23; the full outline read as strong as the main action). Neutral on purpose, so two actions side by
    // side never share the brand colour; the tinted alternative is `weak`.
    secondary: { background: "surface", backgroundAlpha: solidFill, content: "text", border: "borderControl", borderAlpha: quietBorder.opacity, paddingHorizontal: null },
    // secondary ringed by the card hairline, as IconButton `outline`: header chrome beside the round screen exit
    // (2026-12-09 Utilverse 만들기 뚝딱권 count, "옅게 바꿔줘"), where the icon and label already name the control.
    outline: { background: "bg", backgroundAlpha: solidFill, content: "text", border: "border", borderAlpha: 1, paddingHorizontal: null },
    ghost: { background: null, backgroundAlpha: solidFill, content: "textMuted", border: null, borderAlpha: 1, paddingHorizontal: null },
    // Brand action that must not compete with the screen's main one: a tinted plate instead of a second solid fill.
    weak: { background: "primary", backgroundAlpha: weakFill, surface: "info", content: "contentBrand", border: null, borderAlpha: 1, paddingHorizontal: null },
    danger: { background: "dangerFill", backgroundAlpha: solidFill, content: "onDanger", border: null, borderAlpha: 1, paddingHorizontal: null },
    // Tinted with `danger`, the text role, not `dangerFill`: the fill is a fixed dark red that vanishes on a dark page.
    dangerWeak: { background: "danger", backgroundAlpha: dangerWeakFill, surface: "danger", content: "danger", border: null, borderAlpha: 1, paddingHorizontal: null },
    // The destructive action beside a screen's primary one (2026-12-08 Utilverse draft 삭제 next to 홈에 추가하기):
    // secondary's hierarchy in the theme's danger colour. No fill, so it never reads as a second filled action and
    // never puts a plate behind the label; `danger` text on `bg`/`surface` clears 4.5:1 in both themes.
    dangerSecondary: { background: null, backgroundAlpha: solidFill, content: "danger", border: "danger", borderAlpha: 1, paddingHorizontal: null },
    // A link-tone control is inline copy, so the size axis' horizontal padding
    // would push it out of alignment with the text around it.
    link: { background: null, backgroundAlpha: solidFill, content: "contentBrand", border: null, borderAlpha: 1, paddingHorizontal: 0 },
  },
  // 2026-10-28: selecting a toggle must preserve its tone's background/border; a second selection plate
  // obscured Spint's already-filled flower. Accessible state and foreground/glyph evidence remain.
  states: {
    selected: { content: "text" },
  },
  sizes: {
    small: {
      height: control.buttonHeight.small,
      hitSlop: control.buttonHitSlop.small,
      paddingHorizontal: spacing.sm,
      textVariant: "label",
      glyph: "sm",
    },
    medium: {
      height: control.buttonHeight.medium,
      hitSlop: control.buttonHitSlop.medium,
      paddingHorizontal: spacing.md,
      textVariant: "body",
      glyph: "sm",
    },
    large: {
      height: control.buttonHeight.large,
      hitSlop: control.buttonHitSlop.large,
      paddingHorizontal: spacing.lg,
      textVariant: "bodyLarge",
      glyph: "md",
    },
  },
  shapes: { rounded: "md", pill: "full" },
  /**
   * The capsule is the default (2027-01-01 user decision): an input is the rounded rectangle, a button never is. A theme
   * that draws tighter corners than HJM's own keeps `rounded` (`resolveDefaultButtonShape`).
   *
   * `rounded` corners per size (10 / 12 / 16): one corner on every height made the small button look like a pill and
   * the large one square (2026-12-23). `share` scales the radius token, so a profile's own radii still decide.
   * Read through `resolveButtonRadius`; `shapes.rounded` stays the medium token.
   */
  corners: {
    small: { token: "md", share: 10 / 12 },
    medium: { token: "md", share: 1 },
    large: { token: "lg", share: 1 },
  },
  /** Press scale role: a full-width button moves by the smaller `wide` share. `pressMotion: "none"` keeps colour only. */
  press: { scale: "control", fullWidthScale: "wide" },
  /** Label → spinner → check at a fixed width. A result is never held back to finish the motion. */
  progress: progressMotion,
  aligns: { center: "center", leading: "flex-start" },
  opacity: { disabled: 0.5, pressed: 0.86 },
  /**
   * 긴 라벨의 처리 규칙. 지금까지 이 판단이 없어서 Web은 무한히 줄바꿈하고 RN은 한 줄로
   * 잘렸다 — 같은 번역문이 두 표면에서 다르게 보였다.
   *
   * 자르지 않고 **두 줄까지 접는다**. 잘린 행동 라벨("삭제하..."))은 무엇을 하는 버튼인지
   * 잃는다. 대신 무제한 줄바꿈도 막는다 — 하단 CTA 행처럼 버튼이 남의 레이아웃을 밀어내는
   * 자리가 있고, 두 줄을 넘는 라벨은 레이아웃이 아니라 카피의 문제다.
   *
   * 큰 글자 설정에서는 상한을 **푼다**. 사용자가 키운 글자에서 두 줄로 자르면 내용이
   * 사라지고, 그건 WCAG 1.4.4를 어긴다. 제품 카피가 아니라 사용자 설정이 원인이기 때문에
   * 같은 규칙을 적용할 수 없다.
   */
  label: { overflow: "wrap", maxLines: 2, liftCapOnLargeText: true },
} as const satisfies {
  slots: readonly string[];
  defaults: { tone: ButtonTone; size: ButtonSize; shape: ButtonShape; align: ButtonAlign; appearance: ButtonAppearance; pressMotion: PressMotion };
  raised: { depths: Record<ButtonSize, number>; sideShade: number; settleDuration: number };
  frameBorderWidth: number;
  tones: Record<
    ButtonTone,
    {
      background: keyof ThemeColors | null;
      /** Strength of `background` per theme; 1 except for tinted tones. */
      backgroundAlpha: Record<ResolvedTheme, number>;
      /** The plate drawn for a tinted tone: the shared status ground, the same tint a Chip, Tag or Notice stands on. */
      surface?: StatusSurfaceTone;
      content: keyof ThemeColors;
      border: keyof ThemeColors | null;
      borderAlpha: number;
      /** `null` keeps the size axis' padding. */
      paddingHorizontal: number | null;
    }
  >;
  states: {
    selected: {
      content: keyof ThemeColors;
    };
  };
  sizes: Record<
    ButtonSize,
    {
      height: number;
      hitSlop: number;
      paddingHorizontal: number;
      textVariant: TextVariant;
      /** Edge of a bare glyph in leading/trailing (useGlyphAppearance); HJM's own button glyphs already used `sm`. */
      glyph: GlyphSize;
    }
  >;
  shapes: Record<ButtonShape, keyof typeof radius>;
  corners: Record<ButtonSize, { token: keyof typeof radius; share: number }>;
  press: { scale: PressScale; fullWidthScale: PressScale };
  progress: typeof progressMotion;
  aligns: Record<ButtonAlign, "center" | "flex-start">;
  opacity: { disabled: number; pressed: number };
  label: { overflow: "wrap"; maxLines: number; liftCapOnLargeText: boolean };
};

/** Corner radius of a button in the active radius tokens (a design profile's, or the defaults). */
export function resolveButtonRadius(shape: ButtonShape, size: ButtonSize, radii: Readonly<Record<keyof typeof radius, number>> = radius): number {
  if (shape === "pill") return radii.full;
  const corner = buttonRecipe.corners[size];
  return Math.round(radii[corner.token] * corner.share);
}

/** Shape of a button nobody gave a shape: a theme with square or tight corners is not handed capsules. */
export function resolveDefaultButtonShape(radii: Readonly<Record<keyof typeof radius, number>> = radius): ButtonShape {
  return radii.md < radius.md ? "rounded" : buttonRecipe.defaults.shape;
}

export type ResolvedButtonColors = Readonly<{ background: string | null; content: string; border: string | null }>;

/**
 * Paint of one tone in the active palette; `null` paints nothing. Danger and filled tones keep their ink when selected.
 * A tinted plate is mixed over the theme's `surface` and stays opaque: a see-through one took the page's own tint too,
 * which put its label at 4.39:1 on Diairy's grey-blue page.
 */
export function resolveButtonColors(
  tone: ButtonTone,
  palette: Readonly<ThemeColors>,
  theme: ResolvedTheme,
  selected = false,
): ResolvedButtonColors {
  const contract: { surface?: StatusSurfaceTone } & (typeof buttonRecipe.tones)[ButtonTone] = buttonRecipe.tones[tone];
  const paint = (key: keyof ThemeColors | null, alpha: number) => key === null ? null : alpha === 1 ? palette[key] : withAlpha(palette[key], alpha);
  const keepsInk = tone === "primary" || tone === "danger" || tone === "dangerWeak" || tone === "dangerSecondary";
  return {
    background: contract.surface !== undefined
      ? resolveStatusSurface(contract.surface, theme, { theme: palette, statusAccents: ACCENTS[theme], statusAccentFills: accentFill })
      : contract.background === null ? null : compositeColor(palette[contract.background], contract.backgroundAlpha[theme], palette.surface),
    content: palette[selected && !keepsInk ? buttonRecipe.states.selected.content : contract.content],
    border: paint(contract.border, contract.borderAlpha),
  };
}

/**
 * Raised paint needs a filled face to cover its side, so unfilled tones stay flat: frameless ghost/link and the
 * outlined dangerSecondary (the side colour would show through). The tinted weak tones stay flat too: they are the
 * quiet partner of a raised action.
 */
export function resolveButtonDepth(appearance: ButtonAppearance, tone: ButtonTone, size: ButtonSize): number {
  if (appearance !== "flat" && appearance !== "raised") throw new TypeError("Unknown Button appearance");
  const { background, backgroundAlpha } = buttonRecipe.tones[tone];
  if (appearance === "flat" || background === null || backgroundAlpha.light !== 1) return 0;
  return buttonRecipe.raised.depths[size];
}

/**
 * Edge alignment for a ghost text Button at a row/header edge (2026-10-17 measured audit: a sort trigger's chevron
 * sat 29px from the edge against a 16px inset). Same rule as `resolveIconButtonEdgeOverhang`: a frameless control
 * overhangs the edge by its own inline padding so its label/glyph, not the transparent box, sets the inset.
 * Framed tones (primary, secondary, outline, danger, dangerSecondary) align their frame instead, and `link` already has no padding: 0.
 */
export type ButtonEdge = "start" | "end" | "both";
export function resolveButtonEdgeOverhang(tone: ButtonTone, size: ButtonSize): number {
  const toneContract = buttonRecipe.tones[tone];
  if (toneContract.background !== null || toneContract.border !== null) return 0;
  const padding = toneContract.paddingHorizontal ?? buttonRecipe.sizes[size].paddingHorizontal;
  // The label starts inside the transparent frame as well as the padding.
  return padding === 0 ? 0 : padding + buttonRecipe.frameBorderWidth;
}

/** Resolves the label's line cap for one resolved environment. `null` means uncapped. */
export function resolveButtonLabelLines(largeText: boolean): number | null {
  return largeText && buttonRecipe.label.liftCapOnLargeText ? null : buttonRecipe.label.maxLines;
}

export const surfaceRecipe = {
  default: {
    background: "bg",
    border: "border",
    borderAlpha: 1,
    elevated: false,
    borderAlways: true,
    clipsContent: true,
    radius: "lg",
  },
  raised: {
    background: "bg",
    border: "border",
    borderAlpha: 1,
    elevated: true,
    // The shadow alone lifts it (2026-12-23): with a line as well the card had two outlines. `resolveSurfaceEdge` adds
    // the line back where the shadow cannot be seen.
    borderAlways: false,
    // An elevated surface must not clip: `overflow: hidden` cuts off its own
    // shadow. Every other tone clips so a child image cannot spill past the
    // rounded corner, which consumers were fixing in product styles.
    clipsContent: false,
    radius: "lg",
  },
  // Resting surfaces keep canvas fills; elevation and borders carry hierarchy.
  // Persistent selection has its own neutral tone below.
  sunken: {
    background: "bg",
    border: "border",
    borderAlpha: 1,
    elevated: false,
    borderAlways: true,
    clipsContent: true,
    radius: "lg",
  },
  accent: {
    background: "bg",
    border: "primary",
    borderAlpha: 1,
    elevated: false,
    borderAlways: true,
    clipsContent: true,
    radius: "lg",
  },
  // The chosen card of a set: the plain card with a brand line. A grey plate made the chosen card look switched off
  // beside white ones (2026-12-24 Utilverse balance game), and content blocks are not filled grey. `surface` and not `bg`,
  // so it stays white on a grey canvas; `contentBrand` because that role is checked for contrast on it. The line is twice
  // as wide because some themes draw every card in the brand colour (Utilverse lemon, brutalist), where colour alone says
  // nothing. Renderers add the width inward, so choosing a card does not move its content.
  selected: {
    background: "surface", border: "contentBrand", borderAlpha: 1, borderWidth: stroke.strong,
    elevated: false, borderAlways: true, clipsContent: true, radius: "lg",
  },
  subtle: {
    background: "bg",
    border: "border",
    borderAlpha: 1,
    elevated: false,
    borderAlways: true,
    clipsContent: true,
    radius: "lg",
  },
  // A white card on a grey grouped canvas (iOS inset-grouped, Toss). 2026-12-07 user approval for the Utilverse
  // mini-app UI: every other tone paints the canvas `bg` with a border, so on a theme whose canvas is grey
  // (bg #f2f2f7, surface #ffffff) a card read as an outline on the same grey, and products drew their own
  // `surface`-filled View. It fills the theme's `surface` role; the fill is the hierarchy where
  // the ground differs from `surface` (grey grouped canvases, dark). Where the ground is the same colour (a white canvas,
  // the HJM default light theme; or a raised overlay that paints `surface`) the card draws its `border` hairline instead
  // (`edgeOnMatchingGround`, `cardEdge`), so it never vanishes and never needs a grey fill (2026-12-09 Utilverse white
  // canvas; before this, products had to switch to `default` per theme). `bordered` still forces either way.
  // Corner 24 → 16 (2026-12-23), the same as every other card and the `filled` List, so mixed cards line up.
  filled: {
    background: "surface",
    border: "border",
    borderAlpha: 1,
    elevated: false,
    borderAlways: false,
    edgeOnMatchingGround: true,
    clipsContent: true,
    radius: "lg",
  },
} as const satisfies Record<
  SurfaceTone,
  {
    background: keyof ThemeColors;
    border: keyof ThemeColors;
    borderAlpha: number;
    elevated: boolean;
    clipsContent: boolean;
    borderAlways: boolean;
    /** Line width when it is not `stroke.default`; the extra is drawn over the content edge. */
    borderWidth?: number;
    /** Draw `border` only when `background` resolves to the colour of the ground under the card (`cardEdge`). */
    edgeOnMatchingGround?: true;
    /** Corner radius used when the caller omits `radius`; `surfaceDefaults.radius` is the default tone's value. */
    radius: SurfaceRadius;
  }
>;

/**
 * Whether a surface draws its hairline. A shadow and a line around one card read as two outlines (2026-12-23), so an
 * elevated surface takes the line only where its shadow cannot separate it: on a dark theme, or when the design profile
 * draws no shadow. Flat surfaces follow `bordered`, then the tone. Overlays pass `elevated: true`.
 */
export function resolveSurfaceEdge({ elevated, shadowVisible, theme, bordered, borderAlways = false }: Readonly<{
  elevated: boolean;
  /** The resolved shadow has an opacity above 0. */
  shadowVisible: boolean;
  theme: ResolvedTheme;
  /** The caller's explicit choice; `false` always wins. */
  bordered?: boolean | undefined;
  borderAlways?: boolean;
}>): boolean {
  if (bordered === false) return false;
  if (elevated) return theme === "dark" || !shadowVisible;
  return bordered ?? borderAlways;
}

/** Text placement inside a field control. */
export type FieldAlign = "start" | "center";

export const fieldRecipe = {
  slots: [
    "root",
    "label",
    "control",
    "leading",
    "input",
    "trailing",
    "hint",
    "error",
  ] as const,
  defaults: { variant: "surface", shape: "medium", align: "start" } as const,
  variants: {
    /**
     * The interior is the theme's `surface` (white in light, the theme's base surface in dark) whatever the screen
     * behind it is, and the control outline always separates it (2026-12-09 user rule "입력창 안쪽은 흰색이 기본이다").
     * Inputs used to sit on `bg`, so a tinted canvas tinted every field, and the 2026-12-07 `filled` variant painted a
     * grey `surfaceAlt` pill without an outline; both made the interior follow the background, so `filled` was removed.
     * Disabled and read-only fields keep their own state treatment.
     */
    surface: { background: "surface" },
    inset: { background: "surface" },
  },
  shapes: {
    medium: "md",
    large: "lg",
    full: "full",
  },
  states: {
    idle: { border: "borderControl" },
    /**
     * Focus is the brand's border role (`border.focus`, the same `contentBrand` every HJM focus ring uses, so a
     * product theme or a scoped `brandPalette` carries through) at `stroke.focus`, twice the resting stroke. At the
     * resting 1 only the hue changed — from `borderControl` that is 1.0–1.5:1 away from it — so focus was easy to miss
     * (2026-12-13 Utilverse device review: "입력 강조가 어색해"). Renderers draw the extra width inward over the padding
     * and never resize the frame: see `resolveFieldFrameState`.
     */
    focused: { border: "contentBrand", borderWidth: stroke.focus },
    // Error and focus can share a hue in a product palette; thickness keeps validation distinct without color alone.
    // Focus is 2 as well since 2026-12-13: width sets an invalid field apart from resting ones, and the focus halo
    // sets the focused field apart from an invalid one.
    invalid: { border: "danger", borderWidth: 2 },
  },
  /**
   * Soft ring outside the frame while its editor holds focus, in the state's own border colour (brand, or danger on
   * an invalid field) at `accentTint.strong`. It follows the frame radius, takes no layout space and is not drawn
   * at rest. Added with the heavier focus stroke (2026-12-13) so focus reads as a calm, unmistakable state, the way
   * current mobile products mark the field being typed into; the solid 2px Web ring it replaces doubled the border
   * into a 3px band. A renderer that cannot draw an unclipped, radius-following ring omits it rather than faking it.
   */
  focusHalo: { width: 3, opacity: accentTint.strong },
  /**
   * Caret and selection take the focus colour. Android paints `selectionColor` as an opaque highlight over the text,
   * so the highlight there is the colour at `accentTint.border`; caret and handles stay opaque. iOS derives its own
   * highlight from the tint, and Web only takes the caret.
   */
  caret: { color: "contentBrand", highlightOpacity: accentTint.border },
  minHeight: control.fieldHeight,
  /** Stroke and halo colour ease in; the frame never resizes. Reduced motion keeps this colour-only change. */
  transition: { duration: motion.fast, easing: "standard" },
  multilineMinHeight: 80,
  /**
   * Upper bound for a growing multiline field, expressed in visible lines. A
   * consumer otherwise reaches for `inputStyle={{ maxHeight }}`, which moves a
   * recipe-owned dimension into product code. `null` keeps unbounded growth.
   */
  multilineMaxVisibleLines: null as number | null,
  borderWidth: 1,
  /**
   * @deprecated The frame no longer draws a separate solid ring (`states.focused` + `focusHalo` since 2026-12-13).
   * Kept for API compatibility; nothing in HJM reads them. Remove at the next major.
   */
  focusRingWidth: 2,
  /** @deprecated See `focusRingWidth`. */
  focusRingOffset: 2,
  paddingHorizontal: spacing.md,
  paddingVertical: spacing.sm,
  /**
   * One-line inset. `paddingVertical` is the multiline one. Smaller so larger text, not the inset, is what grows a
   * one-line field past `minHeight`.
   */
  singleLinePaddingVertical: spacing.xs,
  textVariant: "body",
  label: {
    color: "textBody",
    textVariant: "body",
    fontWeight: fontWeight.medium,
    gap: spacing.xs,
  },
  /**
   * A field with a visible label carries it inside the frame, above the value (2027-01-01 user decision). Label and
   * value are one object, and the whole is shorter than a 44 frame under its label line. Search, the composer, fields
   * named only for assistive tech and controls that centre a value between steppers keep `minHeight`.
   * `corner.share` scales the radius token, as `buttonRecipe.corners`.
   */
  inside: {
    minHeight: 56,
    corner: { token: "md", share: 14 / 12 },
    paddingHorizontal: 14,
    paddingVertical: 7,
    textVariant: "bodyLarge",
    label: { color: "textMuted", textVariant: "caption", fontWeight: fontWeight.medium },
  },
  support: {
    hintColor: "textMuted",
    errorColor: "danger",
    textVariant: "label",
    // formSupportContract.gap: 6 put a TextField's hint 2 above a Select's or NumberField's beside it, and off Web's 8.
    gap: spacing.xs,
  },
  placeholder: { color: "textMuted" },
  disabledOpacity: 0.6,
  /**
   * Which slots `disabledOpacity` fades (2026-10-06). Label and control dim; the
   * hint and the error keep their contrast, because they are the text that says
   * why the field is locked or what to fix. Renderers used to fade the whole
   * frame, so the small support text (`support.textVariant`) — already the
   * lowest-contrast text in the field — lost contrast too. Fading nothing was
   * rejected: the label and the control are what tell the user the field is off.
   *
   * Every field-family input follows this scope. The amount is the component
   * recipe's own `states.disabledOpacity` where it has one (SearchField,
   * PasswordField, OtpField, NumberField, Select); otherwise this recipe's
   * `disabledOpacity` (TextField, TextArea, Field, Combobox, DatePicker, TagsInput).
   */
  disabledScope: {
    dimmed: ["label", "control"],
    unchanged: ["hint", "error"],
  },
} as const satisfies {
  slots: readonly string[];
  defaults: { variant: FieldVariant; shape: FieldShape; align: FieldAlign };
  variants: Record<FieldVariant, { background: keyof ThemeColors }>;
  shapes: Record<FieldShape, keyof typeof radius>;
  states: {
    idle: { border: keyof ThemeColors };
    focused: { border: keyof ThemeColors; borderWidth: number };
    invalid: { border: keyof ThemeColors; borderWidth: number };
  };
  focusHalo: { width: number; opacity: number };
  caret: { color: keyof ThemeColors; highlightOpacity: number };
  minHeight: number;
  transition: { duration: number; easing: keyof typeof easing };
  multilineMinHeight: number;
  multilineMaxVisibleLines: number | null;
  borderWidth: number;
  focusRingWidth: number;
  focusRingOffset: number;
  paddingHorizontal: number;
  paddingVertical: number;
  singleLinePaddingVertical: number;
  textVariant: keyof typeof typography;
  label: {
    color: keyof ThemeColors;
    textVariant: keyof typeof typography;
    fontWeight: FontWeightValue;
    gap: number;
  };
  inside: {
    minHeight: number;
    corner: { token: keyof typeof radius; share: number };
    paddingHorizontal: number;
    paddingVertical: number;
    textVariant: keyof typeof typography;
    label: { color: keyof ThemeColors; textVariant: keyof typeof typography; fontWeight: FontWeightValue };
  };
  support: {
    hintColor: keyof ThemeColors;
    errorColor: keyof ThemeColors;
    textVariant: keyof typeof typography;
    gap: number;
  };
  placeholder: { color: keyof ThemeColors };
  disabledOpacity: number;
  disabledScope: {
    dimmed: readonly ("label" | "control")[];
    unchanged: readonly ("hint" | "error")[];
  };
};

/** Corner of a frame that holds its own label. */
export function resolveFieldInsideRadius(radii: Readonly<Record<keyof typeof radius, number>> = radius): number {
  return Math.round(radii[fieldRecipe.inside.corner.token] * fieldRecipe.inside.corner.share);
}

/** Ink of the inside label: quiet at rest, the frame's own state colour while focused or invalid. */
export function resolveFieldInsideLabelColor({ focused, invalid }: FieldFrameStateInput): keyof ThemeColors {
  return invalid ? fieldRecipe.states.invalid.border : focused ? fieldRecipe.states.focused.border : fieldRecipe.inside.label.color;
}

export type FieldFrameStateInput = Readonly<{
  /** The field's own editor holds focus (not an affix button inside the frame). */
  focused: boolean;
  /** Inline error, `aria-invalid`/`invalid`, or a character count over its limit. */
  invalid: boolean;
}>;

export type FieldFrameState = Readonly<{
  border: keyof ThemeColors;
  /**
   * The visible stroke. The frame's own border stays `fieldRecipe.borderWidth`; a renderer draws the rest inward over
   * the padding, so content and neighbouring fields never move when focus or validity changes.
   */
  borderWidth: number;
  /** Ring outside the frame in the `border` colour at `opacity`; null when the field is not focused. */
  halo: Readonly<{ width: number; opacity: number }> | null;
}>;

/**
 * One resolution of the field frame's state treatment for every field-like control on both renderers (2026-12-13).
 * Invalid outranks focus for colour and width, and a focused invalid field keeps its halo in the danger colour, so
 * typing into a field that is in error still shows where the caret is. Native drew the invalid width by growing the
 * frame's own border, which moved the text 1pt and grew a one-line field 2pt; NumberField did the same on focus.
 */
export function resolveFieldFrameState({ focused, invalid }: FieldFrameStateInput): FieldFrameState {
  const halo = focused ? fieldRecipe.focusHalo : null;
  if (invalid) return { border: fieldRecipe.states.invalid.border, borderWidth: fieldRecipe.states.invalid.borderWidth, halo };
  if (focused) return { border: fieldRecipe.states.focused.border, borderWidth: fieldRecipe.states.focused.borderWidth, halo };
  return { border: fieldRecipe.states.idle.border, borderWidth: fieldRecipe.borderWidth, halo: null };
}

/**
 * Renderer-neutral Surface geometry. Tone colors stay in `surfaceRecipe` for
 * compatibility; these axes make the previously implicit Web/Native defaults
 * explicit without changing that public recipe shape.
 */
export const surfaceDefaults = {
  tone: "default",
  padding: "none",
  radius: "lg",
  bordered: false,
} as const satisfies {
  tone: SurfaceTone;
  padding: SurfacePadding;
  radius: SurfaceRadius;
  bordered: boolean;
};

export const surfaceGeometry = {
  paddings: { none: 0, ...spacing },
  radii: radius,
} as const satisfies {
  paddings: Record<SurfacePadding, number>;
  radii: Record<SurfaceRadius, number>;
};
