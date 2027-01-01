import { resolveColorReference, solidAccentColor, type ColorReference, type ColorReferencePalette } from "./color-references.js";
import { accentTint, compositeColor, THEMES, type ResolvedTheme, type ThemeColors } from "./colors.js";
import { contrastRatio } from "./palette-contrast.js";
import {
  thumbContract,
  collectionItemContract,
  fieldFrameContract,
  floatingSurfaceContract,
  focusIndicatorContract,
  formSupportContract,
  selectionTreatmentContract,
} from "./component-contracts.js";
import { rowTitleWeight,
  backdrop,
  control,
  glyph,
  heroNumeric,
  layer,
  largeTextThreshold,
  layout,
  fontWeight,
  motion,
  motionPreset,
  opacity,
  overlayMotion,
  skeletonMotion,
  radius,
  shadow,
  spacing,
  stroke,
  typography,
  type FontWeightValue,
  type GlyphSize,
  type TextVariant,
} from "./foundations.js";
import { buttonRecipe } from "./base-recipes.js";
import { semanticColors } from "./semantic-colors.js";
import type { StatusSurfaceTone } from "./status-surface.js";
import { tooltipDescriptorDefaults } from "./tooltip.js";
import { bottomNavigationRecipeDefaults } from "./bottom-navigation-defaults.js";

export { resolveDefaultButtonShape, resolveFieldInsideLabelColor, resolveFieldInsideRadius } from "./base-recipes.js";
export { resolveStatusSurface, statusSurfaceRecipe, type StatusSurfaceTone } from "./status-surface.js";
export {
  iconButtonEdges,
  iconButtonRecipe,
  resolveDefaultIconButtonShape,
  resolveIconButtonBadgeOffset,
  resolveIconButtonDotOffset,
  resolveIconButtonEdgeOverhang,
  resolveIconButtonPresentation,
  validateIconButtonElevation,
  type IconButtonEdge,
  type IconButtonShape,
  type IconButtonSize,
  type IconButtonTone,
  type ResolvedIconButtonPresentation,
} from "./icon-button-recipe.js";
export {
  counterBadgeDefaults,
  counterBadgeRecipe,
  formatCounterBadgeCount,
  type CounterBadgeSize,
  type CounterBadgeTone,
  type CounterBadgeVariant,
} from "./counter-badge-recipe.js";
export {
  progressRecipe,
  resolveProgressSegments,
  type ProgressShape,
  type ProgressSize,
  type ProgressTone,
} from "./progress-recipe.js";
export type {
  BottomNavigationDensity,
  BottomNavigationDistribution,
  BottomNavigationPresentation,
} from "./bottom-navigation-defaults.js";

export type TextTone =
  | "primary"
  | "body"
  | "muted"
  | "subtle"
  | "weak"
  | "brand"
  | "danger"
  // Meaning-bearing tones (2026-12-17): a Utilverse mini-app asked for "번 돈을 초록색으로" and had no tone to answer
  // with, so it fell back to brand. These read the feedback foregrounds; a product's own domain colour still goes in `color`.
  | "success"
  | "info"
  | "warning"
  | "inverse";
export type TextEmphasis = "regular" | "medium" | "strong";

export const textRecipe = {
  slots: ["root"] as const,
  defaults: { variant: "body", tone: "primary", emphasis: "regular" },
  tones: {
    primary: semanticColors.content.primary,
    body: semanticColors.content.body,
    muted: semanticColors.content.secondary,
    subtle: semanticColors.content.tertiary,
    weak: semanticColors.content.decorative,
    brand: semanticColors.content.brand,
    danger: semanticColors.content.danger,
    success: semanticColors.feedback.success.foreground,
    info: semanticColors.feedback.info.foreground,
    warning: semanticColors.feedback.warning.foreground,
    inverse: semanticColors.content.inverse,
  },
  // The strongest inline emphasis matches the title weight and never exceeds it (2026-10-17, "왜 폰트가 진해").
  // Titles are 600 since 2027-01-01, so `strong` is a step above `medium` again instead of its twin.
  emphasis: {
    regular: fontWeight.regular,
    medium: fontWeight.medium,
    strong: typography.title.fontWeight,
  },
  /**
   * Variants whose omitted `emphasis` renders the variant's typography weight even without a design profile.
   * Label's 500 equals the `medium` emphasis step, but the shared `regular` default drew form labels at
   * body weight (2026-10-17 user decision: label 500 on Web and Native). The title steps joined 2027-01-01: a Text drawn
   * as `heading` came out 400 and stood lighter than the rows under it. Body variants keep `regular`.
   */
  variantWeight: ["label", "title", "titleLarge", "heading"],
} as const satisfies {
  slots: readonly ["root"];
  defaults: {
    variant: TextVariant;
    tone: TextTone;
    emphasis: TextEmphasis;
  };
  tones: Record<TextTone, ColorReference>;
  emphasis: Record<TextEmphasis, FontWeightValue>;
  variantWeight: readonly TextVariant[];
};

/**
 * Weight Text renders when the caller omits `emphasis`; `undefined` means `textRecipe.defaults.emphasis` applies.
 * Inside a design profile every variant follows the profile's typography weight; outside one only
 * `textRecipe.variantWeight` variants do. An explicit `emphasis` always wins and never reaches this resolver.
 */
export function resolveTextDefaultWeight(
  variant: TextVariant,
  typographyTokens: Readonly<Record<TextVariant, Readonly<{ fontWeight: FontWeightValue }>>>,
  designProfileActive: boolean,
): FontWeightValue | undefined {
  return designProfileActive || (textRecipe.variantWeight as readonly TextVariant[]).includes(variant)
    ? typographyTokens[variant].fontWeight
    : undefined;
}

export type IconTone =
  | "primary"
  | "secondary"
  | "decorative"
  | "brand"
  | "info"
  | "success"
  | "warning"
  | "danger"
  | "inverse";
export type IconWeight = "regular" | "strong";

export const iconRecipe = {
  slots: ["root"] as const,
  defaults: {
    size: "md",
    tone: "secondary",
    weight: "regular",
    decorative: true,
  },
  sizes: glyph,
  tones: {
    primary: semanticColors.content.primary,
    secondary: semanticColors.content.secondary,
    decorative: semanticColors.content.decorative,
    brand: semanticColors.content.brand,
    info: semanticColors.feedback.info.foreground,
    success: semanticColors.feedback.success.foreground,
    warning: semanticColors.feedback.warning.foreground,
    danger: semanticColors.content.danger,
    inverse: semanticColors.content.inverse,
  },
  weights: { regular: 2, strong: 2.5 },
  stroke: {
    lineCap: "round",
    lineJoin: "round",
    scaling: "proportional",
  },
} as const satisfies {
  slots: readonly ["root"];
  defaults: {
    size: GlyphSize;
    tone: IconTone;
    weight: IconWeight;
    decorative: boolean;
  };
  sizes: Record<GlyphSize, number>;
  tones: Record<IconTone, ColorReference>;
  weights: Record<IconWeight, number>;
  stroke: {
    lineCap: "round";
    lineJoin: "round";
    scaling: "proportional";
  };
};

export type StackAxis = "block" | "inline";
export type StackGap = keyof typeof spacing;
export type StackAlign = "start" | "center" | "end" | "stretch";
export type StackJustify = "start" | "center" | "end" | "between";

export const stackRecipe = {
  slots: ["root"] as const,
  defaults: { axis: "block", gap: "md", align: "stretch", justify: "start", wrap: false },
  axes: { block: "column", inline: "row" },
  gaps: spacing,
  align: ["start", "center", "end", "stretch"] as const,
  justify: ["start", "center", "end", "between"] as const,
} as const satisfies {
  slots: readonly ["root"];
  defaults: {
    axis: StackAxis;
    gap: StackGap;
    align: StackAlign;
    justify: StackJustify;
    wrap: boolean;
  };
  axes: Record<StackAxis, "column" | "row">;
  gaps: Record<StackGap, number>;
  align: readonly StackAlign[];
  justify: readonly StackJustify[];
};

export type LinkTone = "brand" | "neutral";
export type LinkVariant = "inline" | "standalone";
/** `medium` (default) is the renderer's existing link size; `small` steps down to `label` (linkRecipe.sizes). */
export type LinkSize = "medium" | "small";

export const linkRecipe = {
  slots: ["root", "leading", "label", "trailing"] as const,
  defaults: { tone: "brand", variant: "inline" },
  tones: {
    brand: semanticColors.content.brand,
    neutral: semanticColors.content.body,
  },
  variants: {
    inline: {
      textVariant: "body",
      fontWeight: fontWeight.medium,
      underline: "always",
      minHeight: null,
      minWidth: null,
    },
    /** 그 자체가 동작이므로 두 축 모두 최소 터치 타깃. 높이만 잡으면 짧은 라벨이 좁아진다. */
    standalone: {
      textVariant: "body",
      fontWeight: fontWeight.medium,
      underline: "hover",
      minHeight: control.minTouchTarget,
      minWidth: control.minTouchTarget,
    },
  },
  gap: spacing.xxs,
  icon: { glyph: "xs", inheritsTone: true },
  /**
   * `size="small"`: a link inside a metadata line (a repository head's "forked from", 2026-12-07 Utilverse) at the
   * `label` step beside label-sized text. `medium` (default) keeps each renderer's existing size: the variant's `body`
   * on Web, `bodyLarge` on Native as since 1.x.
   */
  sizes: { small: { textVariant: "label" } },
  states: {
    pressedOpacity: opacity.pressed,
    focus: focusIndicatorContract,
  },
} as const satisfies {
  slots: readonly ["root", "leading", "label", "trailing"];
  defaults: { tone: LinkTone; variant: LinkVariant };
  tones: Record<LinkTone, ColorReference>;
  variants: Record<
    LinkVariant,
    {
      textVariant: TextVariant;
      fontWeight: FontWeightValue;
      underline: "always" | "hover";
      minHeight: number | null;
      minWidth: number | null;
    }
  >;
  gap: number;
  icon: { glyph: GlyphSize; inheritsTone: true };
  sizes: Record<Exclude<LinkSize, "medium">, { textVariant: TextVariant }>;
  states: {
    pressedOpacity: number;
    focus: typeof focusIndicatorContract;
  };
};

export const selectionGroupRecipe = {
  slots: ["root", "label", "requiredIndicator", "description", "items", "itemLabel", "itemAction", "error"] as const,
  defaults: { orientation: "vertical", presentation: "card" },
  orientations: {
    vertical: {
      direction: "column",
      // `grouped` rows sit flush inside one shared card, so the group owns
      // the only outer radius and the rows share edges instead of floating
      // apart with their own gap — the same shape as `selectionControlRecipe`'s
      // `grouped` presentation, which this gap pairs with.
      gap: { plain: spacing.xxs, card: spacing.xs, grouped: 0, chips: spacing.xs },
    },
    horizontal: {
      direction: "row",
      // A horizontal card rail (오늘야구 일자 카드) read as scattered cards at 16; it now matches the vertical card gap
      // (2026-11-04 user request).
      // A plain option has no frame, so the space between options has to outweigh the 12 inside one, or a mark reads as the
      // previous name's (2026-12-23). Options that wrap sit as far apart as stacked ones (`vertical.gap`).
      gap: { plain: spacing.xl, card: spacing.xs, grouped: 0, chips: spacing.xs },
    },
  },
  label: formSupportContract.label,
  requiredIndicator: { color: semanticColors.content.danger },
  description: formSupportContract.hint,
  error: formSupportContract.error,
  supportGap: formSupportContract.gap,
  states: { disabledOpacity: opacity.disabled },
  /**
   * CheckboxGroup `presentation="chips"` overflow (2026-10-23), the same meaning as SegmentedControl `overflow`:
   * `wrap` breaks chips onto more lines, `scroll` keeps one horizontal line. Yajalal TeamGameFilter.tsx built a
   * multi-select chip rail from a raw ScrollView because only single-select SegmentedControl could scroll.
   * The scroll content keeps `scrollInset` (and the scroller pulls back by the same amount, so the chips stay aligned
   * with the column): the small chip hit slop (4) would otherwise be clipped by the scrollport. Native keeps it on every
   * side. Web keeps it above and below only and draws the focus ring inside the chip: pulled back sideways, the
   * scroller made a screen without padding scroll sideways (2026-12-24).
   */
  overflow: { default: "wrap", scrollInset: spacing.xxs },
  /**
   * The shared card of `presentation="grouped"` and the rule between its rows. `card` (default) is the group's own
   * bordered canvas card, as Web always drew it; Native drew none until 2026-12-07, so grouped rows floated on the
   * page (Utilverse 신고 reasons). `none` is for a group whose host already is the card (a product grouped card, a
   * sheet section): the group then draws only its rows. The separator is indented to the label's start, the iOS
   * grouped list rule, so the selection marks stand in one uninterrupted column, and ends at the row's own padding as
   * a List's does (2026-12-30: it ran into the card's border).
   */
  grouped: {
    surfaces: {
      card: { background: semanticColors.canvas, border: semanticColors.border.default, borderWidth: stroke.default, radius: "lg" },
      none: null,
    },
    separator: { color: semanticColors.border.default, width: stroke.subtle },
  },
} as const;

export type SelectionGroupOverflow = "wrap" | "scroll";
export type SelectionGroupSurface = keyof typeof selectionGroupRecipe.grouped.surfaces;
export type SelectionGroupOrientation = keyof typeof selectionGroupRecipe.orientations;
export type SelectionGroupPresentation = keyof typeof selectionGroupRecipe.orientations.vertical.gap;

export type BadgeTone =
  | "neutral"
  /**
   * One step stronger than `neutral`: solid ink plate instead of a muted
   * label + sunken plate. A product author needed this for a result screen
   * where win/loss is the fact itself, not a side note, and `neutral` plus
   * its `outline` variant read as nearly the same grey — the one place the
   * distinction had to be unmistakable at a glance. Use it where a badge must
   * outrank `neutral` without borrowing an accent or the brand tint (both of
   * which already carry other meanings — see the `brand` tone below).
   */
  | "strong"
  | "brand"
  | "info"
  | "success"
  | "warning"
  | "attention"
  | "danger";
export type BadgeSize = "small" | "medium";
/** `soft` is the default: a pale status ground with the status ink. `filled` is the solid plate for LIVE-like emphasis. */
export type BadgeVariant = "soft" | "filled" | "outline" | "plain";

/**
 * Values a `leading`/`trailing` render callback receives. `strokeWidth` follows the Icon weight scale like
 * BottomNavigation's icon context, so a product glyph renderer (Lucide etc.) draws the same line weight as HJM Icon.
 * Before 2026-10-23 the context had no stroke, so Diairy passed a whole Icon node instead of the callback.
 */
export type BadgeAdornmentContext = Readonly<{ color: string; size: number; strokeWidth: number }>;

/**
 * Product-defined classification color for one Badge (game series, contract grade…), one value per theme.
 * Classification is not a status or the brand: before 2026-10-23 Yajalal nested an HjmNativeProvider with a
 * brandPalette around a single Badge to paint it, which also re-scoped every token under it (brand-boundary §1).
 * The product owns the hue; HJM owns the frame and picks/validates the label ink (WCAG AA 4.5).
 */
export type BadgeCategoryColor = Readonly<Record<ResolvedTheme, string>>;
export type ResolvedBadgeCategoryColor = Readonly<{
  /** Plate fill; null for the outline variant. */
  background: string | null;
  content: string;
  /** Outline stroke; null for the filled variant. */
  border: string | null;
}>;

export const badgeRecipe = {
  slots: ["root", "icon", "label", "trailing"] as const,
  defaults: { tone: "neutral", size: "medium", variant: "soft" },
  variants: {
    // 2027-01-01 user decision, replacing the solid default of 2026-10-18: rows of solid plates outshouted the copy
    // they describe. `surface` is the status ground (`resolveStatusSurface`), `ink` the outline copy colour.
    soft: { usesToneBackground: true, borderFallback: null },
    filled: {
      usesToneBackground: true,
      borderFallback: null,
    },
    outline: {
      usesToneBackground: false,
      borderFallback: semanticColors.border.default,
    },
    // Live status next to a score needs semantic ink without a surrounding plate (2026-10-26).
    plain: { usesToneBackground: false, borderFallback: null },
  },
  /** `strong` stays the solid plate in `soft` too: on a pale ground it read the same as neutral. */
  soft: {
    surfaces: { neutral: "info", strong: null, brand: "info", info: "info", success: "success", warning: "warning", attention: "attention", danger: "danger" },
    neutralInk: semanticColors.content.body,
    fontWeight: fontWeight.semibold,
    /** Share of a product category colour over the theme surface. */
    categoryShare: { light: 0.12, dark: 0.22 },
  },
  // 2026-10-18: match the Today Baseball status plate reference: solid fill,
  // white copy and compact rounded corners. Outline retains its tone-colored copy.
  tones: {
    neutral: { content: semanticColors.content.statusInverse, outlineContent: semanticColors.content.secondary, background: semanticColors.surface.statusNeutral, border: null },
    strong: { content: semanticColors.content.statusInverse, outlineContent: semanticColors.content.primary, background: semanticColors.surface.statusStrong, border: null },
    brand: { content: semanticColors.content.inverse, outlineContent: semanticColors.content.brand, background: semanticColors.action.brand.background, border: null },
    info: { content: semanticColors.content.statusInverse, outlineContent: semanticColors.feedback.info.foreground, background: solidAccentColor("info"), border: semanticColors.feedback.info.border },
    success: { content: semanticColors.content.statusInverse, outlineContent: semanticColors.feedback.success.foreground, background: solidAccentColor("success"), border: semanticColors.feedback.success.border },
    warning: { content: semanticColors.content.statusInverse, outlineContent: semanticColors.feedback.warning.foreground, background: solidAccentColor("warning"), border: semanticColors.feedback.warning.border },
    attention: { content: semanticColors.content.statusInverse, outlineContent: semanticColors.feedback.attention.foreground, background: solidAccentColor("attention"), border: semanticColors.feedback.attention.border },
    danger: { content: semanticColors.action.danger.content, outlineContent: semanticColors.content.danger, background: semanticColors.action.danger.background, border: semanticColors.feedback.danger.border },
  },
  sizes: {
    small: {
      minHeight: 20,
      paddingHorizontal: spacing.xs,
      gap: spacing.xxs,
      iconSize: glyph.xs,
      textVariant: "caption",
    },
    medium: {
      minHeight: 24,
      paddingHorizontal: spacing.xs,
      gap: spacing.xxs,
      iconSize: glyph.xs,
      textVariant: "caption",
    },
  },
  radius: "sm",
  borderWidth: stroke.default,
  fontWeight: fontWeight.bold,
  /** Adornment line weight handed to `leading`/`trailing` callbacks (Icon `regular`). */
  iconStrokeWidth: iconRecipe.weights.regular,
  /**
   * `categoryColor` ink. Filled plates take whichever of the light ink (`onStatusFill`, as the status plates) or the
   * dark ink (light theme `text`) reads better on the product fill; outline badges use the color itself as label and
   * stroke. Either way the label must reach `minimumContrast` or the badge throws — the product must pick another
   * shade per theme instead of shipping an unreadable classification.
   */
  category: { darkInk: THEMES.light.text, minimumContrast: 4.5 },
} as const;

/** Resolves a product classification color for the active theme and verifies label contrast (AA 4.5). */
export function resolveBadgeCategoryColor(
  color: BadgeCategoryColor,
  options: Readonly<{ theme: ResolvedTheme; variant: BadgeVariant; palette: Readonly<ThemeColors> }>,
): ResolvedBadgeCategoryColor {
  const { theme, variant, palette } = options;
  const value = color?.[theme];
  if (typeof value !== "string") throw new TypeError(`Badge categoryColor needs a ${theme} color`);
  const minimum = badgeRecipe.category.minimumContrast;
  if (variant === "soft") {
    const background = compositeColor(value, badgeRecipe.soft.categoryShare[theme], palette.surface);
    // A light classification (gold) keeps its hue in the ground and takes the theme's text colour as ink.
    return { background, content: contrastRatio(value, background) >= minimum ? value : palette.text, border: null };
  }
  if (variant !== "filled") {
    for (const background of [palette.bg, palette.surface]) {
      const ratio = contrastRatio(value, background);
      if (ratio < minimum) {
        throw new RangeError(`Badge categoryColor ${value} reads ${ratio.toFixed(2)}:1 on the ${theme} background ${background}; outline labels need ${minimum}:1`);
      }
    }
    return { background: null, content: value, border: variant === "outline" ? value : null };
  }
  const [content, ratio] = [palette.onStatusFill, badgeRecipe.category.darkInk]
    .map(ink => [ink, contrastRatio(ink, value)] as const)
    .reduce((best, next) => (next[1] > best[1] ? next : best));
  if (ratio < minimum) {
    throw new RangeError(`Badge categoryColor ${value} (${theme}) reaches only ${ratio.toFixed(2)}:1 with either label ink; filled badges need ${minimum}:1`);
  }
  return { background: value, content, border: null };
}

export type SearchFieldSize = "medium" | "large";

/** Search is a field specialization with stable affordance and clear targets. */
export const searchFieldRecipe = {
  slots: ["root", "leading", "input", "trailing", "clear", "spinner"] as const,
  defaults: { size: "medium", shape: "medium" },
  sizes: {
    medium: {
      minHeight: fieldFrameContract.minHeight,
      paddingHorizontal: fieldFrameContract.paddingHorizontal,
      gap: spacing.xs,
      glyph: "sm",
      clearDiameter: 36,
      clearHitSlop: 4,
      textVariant: "body",
    },
    large: {
      minHeight: control.buttonHeight.large,
      paddingHorizontal: spacing.md,
      gap: spacing.sm,
      glyph: "sm",
      clearDiameter: control.minTouchTarget,
      clearHitSlop: 0,
      textVariant: "bodyLarge",
    },
  },
  colors: {
    // The interior is `surface` with the control outline whatever the page behind it is, like every field
    // (fieldRecipe.variants, 2026-12-09 "입력창 안쪽은 흰색이 기본이다"). The 2026-12-07 `filled` appearance (a borderless
    // surface pill) was removed with it.
    background: semanticColors.surface.default,
    content: semanticColors.content.primary,
    placeholder: semanticColors.content.secondary,
    leading: semanticColors.content.decorative,
    clear: semanticColors.content.secondary,
    border: semanticColors.border.control,
    focus: focusIndicatorContract.color,
    invalid: semanticColors.border.danger,
  },
  /**
   * 모양은 **축이다** — 값 하나로 못 박지 않는다.
   *
   * 원래 여기는 `radius: "full"` 하나였다. 그런데 `fieldRecipe`는 같은 결정을
   * `shapes: { medium, large, full }` 축으로 열어 두고 있었고, 그래서 **한 앱 안에서
   * 평범한 입력과 찾기 입력이 서로 다른 모양이 되는 것을 계약이 막지 못했다.** 실제로
   * 갈라졌다 — app-rn은 `"md"`로 그리고 있었는데 이 계약은 `"full"`이라고 말하고
   * 있었고, 어느 쪽이 옳은지 양쪽 문서 어디에도 없었다.
   *
   * 찾기 입력이 알약이어야 하는지는 **제품이 정할 일**이고(iOS 관례는 알약, 이 앱은
   * 사각), 계약이 할 일은 그 선택지를 `fieldRecipe`와 **같은 이름으로** 주는 것이다.
   * 그러면 두 입력의 모양을 나란히 맞추는 것과 일부러 다르게 하는 것이 둘 다 표현된다.
   */
  shapes: { medium: "md", large: "lg", full: "full" },
  borderWidth: stroke.default,
  focusRingWidth: focusIndicatorContract.width,
  focusRingOffset: focusIndicatorContract.offset,
  states: {
    disabledOpacity: opacity.disabled,
    pressedOpacity: opacity.pressed,
  },
} as const satisfies {
  slots: readonly ["root", "leading", "input", "trailing", "clear", "spinner"];
  defaults: { size: SearchFieldSize; shape: "medium" | "large" | "full" };
  sizes: Record<
    SearchFieldSize,
    {
      minHeight: number;
      paddingHorizontal: number;
      gap: number;
      glyph: GlyphSize;
      clearDiameter: number;
      clearHitSlop: number;
      textVariant: TextVariant;
    }
  >;
  colors: Record<
    "background" | "content" | "placeholder" | "leading" | "clear" | "border" | "focus" | "invalid",
    ColorReference
  >;
  shapes: Record<"medium" | "large" | "full", keyof typeof radius>;
  borderWidth: number;
  focusRingWidth: number;
  focusRingOffset: number;
  states: { disabledOpacity: number; pressedOpacity: number };
};

export type ChipSize = keyof typeof control.chipHeight;

export const chipRecipe = {
  slots: ["root", "leading", "indicator", "label", "trailing"] as const,
  defaults: { size: "small", selected: false },
  /**
   * `height` is the minimum visible height; a label taller than it grows the chip (Web `min-block-size`,
   * Native `minHeight` from 1.13.1). Native used it as a fixed height and clipped labels at large text
   * (utilverse 1.13.0 adoption, 2026-10-06), unlike Web and Button.
   */
  sizes: {
    small: {
      height: control.chipHeight.small,
      hitSlop: 4,
      paddingHorizontal: spacing.sm,
      // Only a label that wraps to a second line reaches it; one line keeps `height`.
      paddingVertical: spacing.xxs,
      gap: spacing.xxs,
      textVariant: "body",
    },
    medium: {
      height: control.chipHeight.medium,
      hitSlop: 0,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.xxs,
      gap: spacing.xs,
      textVariant: "body",
    },
  },
  pressScale: "control",
  states: {
    // 2027-01-01 user decision: a resting chip is a pale brand plate without a line, a chosen one the solid brand plate.
    // Lines belong to inputs; with the hairline a chip, a field and a quiet button were the same white outlined box.
    // `border.none` keeps `borderWidth` as a transparent frame, which forced-colors still draws.
    idle: {
      background: semanticColors.selection.background,
      content: semanticColors.content.secondary,
      border: semanticColors.border.none,
    },
    selected: {
      background: semanticColors.action.brand.background,
      content: semanticColors.action.brand.content,
      border: semanticColors.border.none,
    },
    // `selectionTone="brand"` (2026-11-26, 오늘야구 기록실 팀 필터). Since 2027-01-01 the default selection is the same plate.
    selectedBrand: {
      background: semanticColors.action.brand.background,
      content: semanticColors.action.brand.content,
      border: semanticColors.action.brand.background,
    },
    pressedOpacity: opacity.pressed,
    disabledOpacity: opacity.disabled,
  },
  radius: "full",
  borderWidth: stroke.default,
  // Selected keeps one step above idle (500 → 600) so the state still carries a weight cue on the lighter scale.
  label: { fontWeight: fontWeight.medium, selectedFontWeight: fontWeight.semibold },
  selectionIndicator: {
    color: semanticColors.action.brand.content,
    glyph: "xs",
  },
  /**
   * The widest a chip gets on a row that scrolls sideways; a longer name ends in an ellipsis and stays whole for a
   * screen reader. Without it an 80-character nickname outgrew the screen and showed neither end (Choose Window saved
   * places, 2026-12-23). Wrapping rows are bounded by their parent and keep wrapping the label.
   */
  railMaxWidth: 240,
  focus: focusIndicatorContract,
} as const;

/**
 * Divider line pattern (2026-10-23). `dashed` separates parts of one surface that continue the same story ("the next
 * story starts here") where a solid rule would split a card into two. Diairy drew it twice — Web `.cozy-nest-next`
 * `border-block-start: 1px dashed` and an SVG `DashedRule` on Native because RN `borderStyle: "dashed"` on one side
 * renders solid on iOS (2026-09-19 simulator) — with different dash lengths.
 */
export type DividerLineStyle = "solid" | "dashed";

export const dividerRecipe = {
  slots: ["root", "label"] as const,
  defaults: { orientation: "horizontal", inset: "none", lineStyle: "solid" },
  color: semanticColors.border.default,
  thickness: stroke.subtle,
  insets: {
    none: 0,
    start: spacing.md,
    both: spacing.md,
  },
  /** Dash and gap along the line, at `thickness`; the pattern starts with a dash at the line's start edge. */
  lineStyles: {
    dashed: { dash: 4, gap: 4 },
  },
} as const satisfies {
  slots: readonly string[];
  defaults: { orientation: "horizontal" | "vertical"; inset: "none" | "start" | "both"; lineStyle: DividerLineStyle };
  color: ColorReference;
  thickness: number;
  insets: Record<"none" | "start" | "both", number>;
  lineStyles: Record<Exclude<DividerLineStyle, "solid">, { dash: number; gap: number }>;
};

export function validateDividerLineStyle(value: unknown): asserts value is DividerLineStyle {
  if (value !== "solid" && value !== "dashed") throw new TypeError(`Unsupported Divider lineStyle: ${String(value)}`);
}

/**
 * How far a ListRow surface (pressed, hover, focus ring) reaches past the row text on each inline side.
 * 2026-10-17 user decision: the row text sits on its container's content edge (the 16 screen gutter on a default
 * screen) and only the surface bleeds outward by this amount. Rows used to put it inside as padding, so row text
 * started at 16 + 8 = 24 while section titles and result headers started at 16. Containers that clip (grouped List,
 * VirtualList) keep exactly this much inline room so the bleed is never cut.
 */
const listRowSurfaceBleed = spacing.xs;
/** ListRow leading frame and the gap before its text column; the indented separator reuses both. */
const listRowLeadingSize = 40;
const listRowGap = spacing.sm;

export const listRecipe = {
  slots: ["root", "item", "separator"] as const,
  // `appearance: "filled"`: a list is one bordered card unless the caller says otherwise (2026-12-09 user decision,
  // Utilverse ranking review: rows lying bare on the screen read as loose settings rows). A list already inside a
  // card or sheet, or one that wants bare rows, states `appearance="plain"`.
  defaults: { separator: "indented", appearance: "filled" },
  /**
   * What a `filled` list becomes inside a Card or Surface (2026-12-23): the outer card is already its frame, and a card
   * drawn inside a card read as two nested boxes. A nested Card the product writes itself keeps its own frame.
   */
  nestedAppearance: { filled: "plain" },
  /**
   * Separators are measured from the list's content edge, where the row text sits, and each one belongs to the row
   * above it (iOS cell separator). "full" spans the row surface (content edge ± bleed). "indented" follows that row's
   * text column: it starts at the text — `leadingInsetStart` (leading 40 + gap 12) when the row has a leading
   * element, `insetStart` 0 when it has none — and ends on the row's trailing content edge (0).
   * 2026-10-17 user report: a fixed 52 start cut the line off midway under rows without leading (text at 16, line
   * from 68), and the −8 end ran past the trailing content.
   */
  separators: {
    none: null,
    // Controls and router-owned rows already contain their own padding; their separators stay on the content edge.
    content: { insetStart: 0, leadingInsetStart: 0, insetEnd: 0 },
    full: { insetStart: -listRowSurfaceBleed, leadingInsetStart: -listRowSurfaceBleed, insetEnd: -listRowSurfaceBleed },
    indented: { insetStart: 0, leadingInsetStart: listRowLeadingSize + listRowGap, insetEnd: 0 },
  },
  // A grouped list paints its own rounded surface and clips to it, so it leaves the row bleed as inline padding:
  // rows keep their full surface inside the radius and the text stays 8 inside the group edge as before.
  grouped: { paddingInline: listRowSurfaceBleed },
  /**
   * The rounded card each appearance paints behind its rows (`null`: rows sit on the host); every card clips.
   * `grouped` keeps only the row bleed (`grouped.paddingInline`). `filled` is Surface tone `filled` for a list: the
   * theme's `surface` role on a grey grouped canvas (2026-12-07 user approval, Utilverse
   * mini-apps: `grouped` paints the canvas `bg`, so on a grey canvas the rows had no card and products wrapped the
   * list in their own white View). Its row text sits `md` 16 inside the card, the same inset as a filled Surface's
   * `padding="md"` content, so text lines up between a card and a list; `xs` above and below keeps the first and last
   * row off the corner. The corner is `lg` 16, the same as a card (2026-12-23; it was 24, rounder than the cards beside it).
   */
  /**
   * `raisedBackground`: the card's fill when the list sits on a raised overlay (Sheet or Dialog `surface="elevated"`),
   * which already paints `surface`. `edge`: the hairline drawn around the card whenever its fill is the same colour as
   * the ground under it (`cardEdge`): on a raised overlay, and on a canvas whose `bg` equals `surface` (a white page, the
   * HJM default light theme, Utilverse 2026-12-09). A card of the ground's own colour had no outline, so its rows floated
   * with nothing around them (2026-12-07 Utilverse 프로필 사진 sheet: "하단 시트 좀 어색한데"); the earlier step up to
   * `surfaceAlt` painted a neutral grey block instead (2026-12-08 portfolio rule "회색 채움을 배경색으로 쓰지 않는다",
   * FLOW_QA_UX_IMPROVEMENTS C13 H1). On a grey grouped canvas the white card already stands out and draws no edge.
   * `grouped` keeps its canvas card.
   */
  appearances: {
    plain: null,
    grouped: { background: "bg", raisedBackground: "bg", edge: null, radius: "lg", paddingInline: listRowSurfaceBleed, paddingBlock: 0 },
    filled: { background: "surface", raisedBackground: "surface", edge: "border", radius: "lg", paddingInline: spacing.md, paddingBlock: spacing.xs },
  },
  background: null,
} as const;

/**
 * The edge a card needs on its ground, from resolved colours: `edge` when the card's fill is the same colour as the ground
 * it sits on (the canvas `bg`, or `surface` inside a raised overlay), otherwise `null`. A card of its ground's colour has
 * no visible outline, so the hairline is what makes it a card; where the fill already differs no line is added
 * (listRecipe.appearances `edge`, quickActionsRecipe.tile `edge`, surfaceRecipe `filled`; 2026-12-09).
 */
export function cardEdge(fill: string, ground: string, edge: string | null): string | null {
  if (edge === null) return null;
  return fill.toLowerCase() === ground.toLowerCase() ? edge : null;
}

/** How much of `surface.brand` a grouped canvas takes: enough to set white cards off, short of reading as a blue page. */
export const groupedCanvasShare = 0.3;
/**
 * The page colour behind carded groups (2026-12-31 user: "배경색도 대비가 있게"). A theme whose `bg` already differs from its cards
 * keeps it (dark, Diairy's cream). Where both are the same white the canvas takes a light brand tint, not a neutral grey
 * (2026-12-08 portfolio rule "회색 채움을 배경색으로 쓰지 않는다"). A host that paints beside the screen (status bar strip,
 * bottom navigation) uses the same function.
 */
export function groupedCanvas({ bg, surface, surfaceAccent }: Readonly<{ bg: string; surface: string; surfaceAccent: string }>): string {
  return bg.toLowerCase() === surface.toLowerCase() ? compositeColor(surfaceAccent, groupedCanvasShare, bg) : bg;
}

export type ListRowDensity = "compact" | "comfortable" | "relaxed" | "spacious";
/** Frame geometry the ListRow paints around its leading slot. */
export type ListRowLeadingShape = "square" | "circle";
/**
 * Fixed mark at the row's trailing end. `disclosure`: activating the row opens another screen (iOS disclosure
 * indicator). 2026-10-23 audit: products drew the chevron into `trailing` themselves (Yajalal ChevronRight ×10,
 * Utilverse UiGlyph "next" ×24, Spint ×3), each with its own size, color and RTL handling.
 */
export type ListRowTrailingAccessory = "none" | "disclosure";
/** One type step of a row's text (listRowRecipe.textSizes). */
export type ListRowTextStep = "regular" | "large";
/**
 * One step for every text of the row, or a step for each slot by name; a slot left out is `regular`. By slot since
 * 2026-12-24: a Utilverse 고치기 asking for one value larger (「쓴 곳 글씨를 더 크게」) could only raise all three.
 */
export type ListRowTextSize = ListRowTextStep | Readonly<Partial<Record<"title" | "description" | "trailing", ListRowTextStep>>>;

export const listRowRecipe = {
  slots: ["root", "leading", "content", "title", "description", "trailing", "accessory"] as const,
  defaults: { density: "comfortable", selected: false, tone: "default", trailingAccessory: "none", textSize: "regular" },
  // Destructive destinations keep semantic emphasis without renderer-specific title styles.
  // `brand` marks an in-list command such as Telegram's "Add Members" above a member list (2026-10-23 chat room).
  // warning·success·info (2026-12-20 Utilverse QA round 35): a mini-app asked for an orange / green / purple row and the
  // title had no tone to answer with. They read Text's tones of the same name, so a row and a Text in one colour match.
  tones: {
    default: { titleColor: semanticColors.content.body },
    danger: { titleColor: textRecipe.tones.danger },
    brand: { titleColor: textRecipe.tones.brand },
    warning: { titleColor: textRecipe.tones.warning },
    success: { titleColor: textRecipe.tones.success },
    info: { titleColor: textRecipe.tones.info },
    // subtle (2026-12-23 Utilverse QA): "다 읽은 책은 회색으로" had no grey to answer with and was drawn in the accent.
    // Text's `muted` sits too close to the title ink to read as grey, as `completed` found, so this is the step below it.
    subtle: { titleColor: textRecipe.tones.subtle },
  },
  /**
   * `descriptionTone` / `trailingTextTone`: the colour of the value text, apart from the title (2026-12-20 Utilverse QA
   * round 35). Only the title took a tone, so a mini-app asked to "show unpaid amounts in blue" moved the amount out of
   * `trailingText` into a `trailing` node to colour it, and with both given `trailingText` wins: the amount vanished
   * from the row and from its spoken name. Same names and colours as Text's tones; omitted, the slot keeps its recipe ink
   * (`description.color`, `trailing.textColor`). The text itself carries the meaning (an amount, "미납"), so the colour
   * is never the only evidence.
   */
  valueTones: {
    danger: textRecipe.tones.danger,
    warning: textRecipe.tones.warning,
    success: textRecipe.tones.success,
    info: textRecipe.tones.info,
    brand: textRecipe.tones.brand,
    subtle: textRecipe.tones.subtle,
  },
  density: {
    compact: {
      oneLineMinHeight: control.minTouchTarget,
      twoLineMinHeight: 60,
      paddingHorizontal: listRowSurfaceBleed,
      paddingVertical: spacing.xxs,
    },
    comfortable: {
      oneLineMinHeight: layout.rowHeight.singleLine,
      twoLineMinHeight: layout.rowHeight.twoLine,
      paddingHorizontal: listRowSurfaceBleed,
      // 12 since 2026-12-23. The minimum heights already hold it, so only rows with wrapped copy grow.
      paddingVertical: spacing.sm,
    },
    /*
      토스 TDS의 ListRow는 세로 여백을 네 단계로 둔다. HJM이 두 단계만 갖고 있던 동안
      제품은 그 사이 값을 제품 CSS로 만들었다(설정 목록은 넓게, 검색 결과는 좁게).
      숫자는 이미 있는 spacing 스케일(sm/md)을 그대로 쓰고 새 값을 만들지 않는다.
      최소 높이는 여백에 맞춰 함께 올라간다 — 여백만 키우면 한 줄 행이 위아래로 치우친다.
    */
    relaxed: {
      oneLineMinHeight: layout.rowHeight.singleLine + spacing.xs,
      twoLineMinHeight: layout.rowHeight.twoLine + spacing.xs,
      paddingHorizontal: listRowSurfaceBleed,
      paddingVertical: spacing.sm,
    },
    spacious: {
      oneLineMinHeight: layout.rowHeight.singleLine + spacing.md,
      twoLineMinHeight: layout.rowHeight.twoLine + spacing.md,
      paddingHorizontal: listRowSurfaceBleed,
      paddingVertical: spacing.md,
    },
  },
  // Loading uses the same row/line boxes as content; only the copy width is illustrative.
  loading: { titleWidthPercent: 60, descriptionWidthPercent: 40, trailingWidth: spacing.xxl },
  /**
   * Inline placement (2026-10-17 user decision, see `listRowSurfaceBleed`): the content box sits on the container's
   * content edge and the surface bleeds outward by `paddingHorizontal` — renderers draw the row with that padding and
   * the same negative inline margin, so the pressed fill keeps 8 of room beyond the text.
   */
  surfaceBleed: listRowSurfaceBleed,
  gap: listRowGap,
  leadingSize: listRowLeadingSize,
  /**
   * Frame geometry for the leading slot. The size was already declared here but
   * no renderer bound it, so every consumer re-derived the avatar box (radius,
   * clipping, centering) in product styles.
   */
  leadingShapes: { square: null, circle: "full" },
  /**
   * `leadingIcon`: a row's Lucide glyph drawn by ListRow inside the leading frame, so products stop painting their own
   * coloured plates (Utilverse RowIcon/RowGlyph, 2026-12-07). `plate` is the iOS Settings mark: one flat fill per row
   * (2026-12-07 user direction: per-row colours, no gradients) with a white glyph at 60% of a 30 plate and the launcher
   * squircle share (iconTileRecipe.shapes.squircle 0.22). The glyph is always white, so a product fill must keep white at
   * 3:1 or more (WCAG non-text contrast); without a fill the plate is the brand tint `surface.brand` with the brand ink (body ink until 2027-01-01)
   * (2026-12-08 portfolio rule "회색 채움을 배경색으로 쓰지 않는다": the neutral `surfaceAlt` plate was a grey block;
   * Utilverse FLOW_QA_UX_IMPROVEMENTS C13 H2). `glyph` is the action-sheet row mark: the bare glyph at `glyph.sm` in the
   * row colour, or the danger ink on a danger row.
   */
  leadingIcon: {
    plate: { size: 30, radiusShare: 0.22, glyphSize: 18, strokeWidth: stroke.strong, content: "#ffffff", neutralBackground: semanticColors.surface.brand, neutralContent: semanticColors.content.brand },
    glyph: { size: glyph.sm, strokeWidth: stroke.strong, defaultContent: semanticColors.content.body, dangerContent: semanticColors.content.danger },
  },
  title: { color: semanticColors.content.body, textVariant: "bodyLarge", fontWeight: rowTitleWeight },
  description: { color: semanticColors.content.secondary, textVariant: "body" },
  /**
   * `textSize`: the type step of each text slot. `regular` is the `title` / `description` / `trailing` variants above;
   * `large` moves each one step up the type scale (2026-12-18 Utilverse QA round 18: a "목록 글씨 크게" 고치기 could
   * raise every Text on the screen except the rows, whose sizes only the recipe set). Row heights are minimums, so a
   * larger line grows the row instead of clipping it.
   */
  textSizes: {
    regular: { title: "bodyLarge", description: "body", trailing: "body" },
    large: { title: "title", description: "bodyLarge", trailing: "bodyLarge" },
  },
  trailing: {
    textColor: semanticColors.content.secondary,
    iconColor: semanticColors.content.decorative,
    glyph: "sm",
    // The value is what the row is read for (an amount, a time), and at caption 11 it was the smallest text in it
    // (2026-12-23). Tabular digits keep values aligned down the column.
    textVariant: "body",
    fontWeight: fontWeight.medium,
    numericVariant: "tabular",
  },
  /**
   * Order inside the row command: leading → content → trailing → accessory; a `trailingAction` stays outside, after
   * it. The mark is decorative (the row's link/button role already says it is activatable), follows the reading
   * direction (`chevronEnd` mirrors in RTL) and sits `gap` after any trailing value, the iOS detail → chevron pairing.
   */
  accessories: {
    disclosure: { icon: "chevronEnd", glyph: "sm", weight: "regular", color: semanticColors.content.decorative, gap: spacing.xs },
  },
  /**
   * The selected row's mark (2026-12-08 user decision): a trailing Lucide check in the brand content colour, iOS
   * Settings style, with no row fill and no border. The earlier `selection.background` fill + 1pt `borderControl` box
   * had square corners and read as a crude grey box inside a rounded `List appearance="filled"` card (Utilverse timer:
   * "둥근 카드 안에서 각진 회색 상자가 거칠다"). The check is the non-colour evidence; the row's selected / pressed /
   * current state is what assistive tech announces, so the mark is decorative.
   * A row that states `selected` (true or false) is part of a selectable set and keeps the mark's box while unselected,
   * so choosing a row never moves trailing content or rewraps the title (the row height stays).
   * Order inside the row command: trailing → check → disclosure chevron. Selection (this row's state) and disclosure
   * (activating opens another screen) are independent facts, so the check never replaces the chevron; the chevron stays
   * the outermost mark as before. A mark that follows a trailing value or another mark sits `gap` after it, the iOS
   * detail → accessory pairing; otherwise the row gap applies.
   */
  selectionMark: selectionTreatmentContract.chosen.mark,
  /**
   * `completed`: a checklist row that is done (2026-12-13 Utilverse QA: a finished item looked the same as an open one
   * apart from the product's leading circle). The title takes the tertiary ink with a line through it, the iOS
   * Reminders / Things pattern; the row keeps full opacity because half opacity already means `disabled` and a done
   * item is still pressable (to undo it). The leading mark stays the product's. The state is spoken through the row
   * command's checked / pressed state, so the strike is the visual twin, not the only evidence.
   * Tertiary, not secondary (same day, device check): `textMuted` sat so close to the title ink that the strike, drawn
   * in the text colour, merged into the Hangul strokes and a done "우유" was read as unstruck. `textSub` is the lightest
   * ink still held to text AA 4.5 (palette-contrast `readable`); `textWeak` is the disabled/decorative tier, exempt.
   */
  completed: { titleColor: semanticColors.content.tertiary, titleDecoration: "line-through" },
  states: {
    /** Fill only: a row never changes size, or it would pull away from its neighbours. */
    pressedBackground: semanticColors.interaction.pressed,
    /** The fill is drawn over the row's surface bleed, so it is a rounded plate inside the card, not a full-width band. */
    pressedRadius: "md",
    /** Extra inset of that plate from the row's edges: none, so 8 (`surfaceBleed`) stays beyond the text. */
    pressedInset: 0,
    disabledOpacity: opacity.disabled,
  },
} as const satisfies {
  slots: readonly string[];
  defaults: { density: ListRowDensity; selected: boolean; tone: "default" | "danger"; trailingAccessory: ListRowTrailingAccessory; textSize: ListRowTextSize };
  tones: Record<"default" | "danger" | "brand" | "warning" | "success" | "info" | "subtle", { titleColor: ColorReference }>;
  valueTones: Record<"danger" | "warning" | "success" | "info" | "brand" | "subtle", ColorReference>;
  density: Record<ListRowDensity, {
    oneLineMinHeight: number;
    twoLineMinHeight: number;
    paddingHorizontal: number;
    paddingVertical: number;
  }>;
  loading: { titleWidthPercent: number; descriptionWidthPercent: number; trailingWidth: number };
  surfaceBleed: number;
  gap: number;
  leadingSize: number;
  leadingShapes: Record<ListRowLeadingShape, keyof typeof radius | null>;
  leadingIcon: {
    plate: { size: number; radiusShare: number; glyphSize: number; strokeWidth: number; content: string; neutralBackground: ColorReference; neutralContent: ColorReference };
    glyph: { size: number; strokeWidth: number; defaultContent: ColorReference; dangerContent: ColorReference };
  };
  title: unknown;
  description: unknown;
  textSizes: Record<ListRowTextStep, Record<"title" | "description" | "trailing", TextVariant>>;
  trailing: unknown;
  accessories: Record<Exclude<ListRowTrailingAccessory, "none">, {
    icon: "chevronEnd";
    glyph: GlyphSize;
    weight: IconWeight;
    color: ColorReference;
    gap: number;
  }>;
  selectionMark: { icon: "check"; glyph: GlyphSize; weight: IconWeight; color: ColorReference; gap: number };
  completed: { titleColor: ColorReference; titleDecoration: "line-through" };
  states: unknown;
};

/**
 * `selected` marks the chosen value of a pick list; `completed` marks a done item of a checklist. A row is in one kind of
 * list, and both would claim the same command state (Native checked/selected, Web aria-pressed), so a row takes one.
 */
export function validateListRowCompletion(selected: boolean | undefined, completed: boolean | undefined): void {
  if (selected !== undefined && completed !== undefined) throw new TypeError("ListRow takes selected (a pick list) or completed (a checklist), not both");
}

/** The step of each text slot a row's `textSize` asks for. */
export function resolveListRowTextSteps(textSize: ListRowTextSize): Readonly<Record<"title" | "description" | "trailing", ListRowTextStep>> {
  if (typeof textSize === "string") return { title: textSize, description: textSize, trailing: textSize };
  return { title: textSize.title ?? "regular", description: textSize.description ?? "regular", trailing: textSize.trailing ?? "regular" };
}

/**
 * The width, in the title's own em, that a ListRow title keeps beside a long value (2026-12-24 web sweep: an e-mail
 * address as the value left "로그인 이메일" one letter wide, six lines tall). The value takes its own width until the
 * title would go below this, then wraps. The estimate stays under the title's real width, so a row that fits on one line
 * never changes; a title that is not plain text has no floor.
 */
export function resolveListRowTitleFloor(title: unknown): number {
  if (typeof title !== "string") return 0;
  let width = 0, joined = false, flag = false;
  for (const letter of title.trim().normalize("NFC")) {
    const mark = drawnOnLetter.test(letter), region = /[\u{1f1e6}-\u{1f1ff}]/u.test(letter), pair: boolean = flag && region;
    if (!joined && !pair && (!mark || besideLetter.test(letter))) width += titleLetterFloor(letter);
    // A ZWJ picture is one glyph, together with the selectors and skin tones after it; so may two consonants round a virama be.
    if (stacksNext.test(letter)) joined = true;
    else if (!mark) joined = false;
    flag = !pair && region;
  }
  return Math.min(listRowTitleFloorMax, Math.round(width * 100) / 100);
}
/** Accents, vowel signs, joiners, skin tones, and the vowels and finals of a decomposed Hangul syllable. */
const drawnOnLetter = /[\p{M}\p{Cf}\u{1f3fb}-\u{1f3ff}\u1160-\u11ff\ud7b0-\ud7fb]/u;
/** Vowel signs drawn beside their letter in Devanagari, Bengali, Gujarati, Telugu and Malayalam; narrower ones count as none. */
const besideLetter = /(?=\p{Mc})[\u0900-\u09ff\u0a80-\u0aff\u0c00-\u0c7f\u0d00-\u0d7f]/u;
/** ZWJ and the viramas of South and South-East Asian scripts, but not Tamil, which shows its own as a dot. */
const stacksNext = /[\u200d\u094d\u09cd\u0a4d\u0acd\u0b4d\u0c4d\u0ccd\u0d4d\u0dca\u1039\u17d2]/;
/**
 * Widths in em a letter is never drawn narrower than, measured per letter in the Apple system fonts, Arial, Times and
 * Noto at 400 and 600 (2026-12-24); Arabic in every joined form. The first match wins; a script not listed takes 0.15.
 */
const titleLetterFloors: readonly (readonly [RegExp, number])[] = [
  // Hangul, kana, Han, full-width forms and pictures. Half-width kana sit outside the ranges.
  [/[\u1100-\u115f\u3041-\u30fa\u3400-\u9fff\uac00-\ud7a3\uf900-\ufaff\uff10-\uff5a\u{1f000}-\u{3ffff}]/u, 0.85],
  [/[ijlftrI\u0131\u0142\u0399\u03b9\u0406\u0456-\u0458\u04c0\u05d2\u05d5\u05d6\u05d9\u05df\u05e0\u0559\u056c\u0575\u0579\u0582]/, 0.2],
  [/[A-Za-z0-9+=<>~#$%&@?_\u00c0-\u024f\u0370-\u052f\u1e00-\u1fff]/, 0.4],
  [/[ -~]/, 0.2],
  [/[\u0633-\u0636]/, 0.5],
  [/[\u062c-\u0632\u0637-\u063a\u0643\u0645\u0648]/, 0.3],
  // The four letters of "Allah" are one ligature 0.79 wide.
  [/[\u0620-\u06d5]/, 0.19],
  [besideLetter, 0.2],
  [/[\u0eb3\u0d3d\u0d4e]/, 0.15],
  [/[\u0e40\u0ec0-\u0ec4\u0930\u0931\u0c80\u179a\u179c]/, 0.3],
  // Hebrew, Armenian, Georgian, Ethiopic, Devanagari to Sinhala, Thai, Lao, Tibetan, Myanmar, Khmer.
  [/[\u0531-\u0587\u05d0-\u05f2\u0904-\u0dc6\u0e01-\u0e46\u0e81-\u0edf\u0f40-\u0f6c\u1000-\u10ff\u1200-\u135a\u1780-\u17b3\u1c90-\u1cbf]/, 0.4],
];
/** By the letter under the accent. */
function titleLetterFloor(letter: string): number {
  const base = letter.normalize("NFD")[0]!;
  return titleLetterFloors.find(([script]) => script.test(/[\u00c0-\u1fff]/.test(letter) ? base : letter))?.[1] ?? 0.15;
}
/** Five Hangul syllables: enough for a short label to stay whole and for a longer one to break into readable lines. */
const listRowTitleFloorMax = 5;

/**
 * ChoiceRow per-item picture (2026-10-23: utilverse's shell theme row showed ThemeArtwork per choice and so rebuilt
 * ListRow + Sheet + RadioGroup instead of ChoiceRow). The sheet draws each item's `leading` in the same box as the
 * row's ListRow leading (40, centered, clipped), so the selected art reads the same in the row and in the sheet.
 * When any item has a picture, items without one keep the empty box so every label starts on one line.
 */
export const choiceRowRecipe = {
  itemLeading: { size: listRowLeadingSize, align: "center" },
} as const satisfies { itemLeading: { size: number; align: "center" } };

export function validateListRowTrailingAccessory(value: unknown): asserts value is ListRowTrailingAccessory {
  if (value !== "none" && value !== "disclosure") throw new TypeError(`Unsupported ListRow trailingAccessory: ${String(value)}`);
}


export type AccordionDensity = "compact" | "comfortable";

export const accordionRecipe = {
  slots: ["root", "item", "header", "trigger", "title", "indicator", "panel", "divider"] as const,
  defaults: { density: "comfortable", allowsMultipleExpanded: false },
  density: {
    compact: { triggerMinHeight: control.minTouchTarget, paddingVertical: spacing.xs },
    comfortable: { triggerMinHeight: layout.rowHeight.singleLine, paddingVertical: spacing.sm },
  },
  paddingHorizontal: spacing.xs,
  gap: spacing.sm,
  title: { color: semanticColors.content.body, textVariant: "bodyLarge", fontWeight: rowTitleWeight },
  indicator: { color: semanticColors.content.secondary, glyph: "sm" },
  panel: {
    color: semanticColors.content.body,
    textVariant: "body",
    paddingBottom: spacing.md,
    paddingInlineStart: spacing.xs,
  },
  divider: semanticColors.border.default,
  states: {
    pressedBackground: semanticColors.interaction.pressed,
    focus: focusIndicatorContract,
    disabledOpacity: opacity.disabled,
  },
  /** `enter` / `exit` as Collapsible. The flat fields repeat `enter` for API compatibility. */
  transition: { ...overlayMotion.disclosure.enter, enter: overlayMotion.disclosure.enter, exit: overlayMotion.disclosure.exit },
} as const;

export type MenuItemTone = "neutral" | "danger";

export const menuRecipe = {
  slots: [
    "trigger",
    "content",
    "title",
    "viewport",
    "section",
    "sectionLabel",
    "item",
    "leading",
    "copy",
    "label",
    "description",
    "trailing",
    "shortcut",
    "indicator",
    "dangerIndicator",
    "separator",
  ] as const,
  defaults: { density: "comfortable", itemTone: "neutral" },
  // 2026-10-20: one menu contract, three intentional placements. Item count never changes the presentation.
  presentations: {
    grouped: { maxWidth: 288, padding: spacing.sm, gap: spacing.xs, rowHeight: 52 },
    anchored: { maxWidth: 280, padding: spacing.xs, gap: spacing.xs, rowHeight: 48 },
    // `padding` is a card without a heading. A title or subtitle stands on the same card as the items, never on the
    // scrim, and insets it by `spacing.sm`; the footer close is a card of its own `gap` below.
    bottom: { maxWidth: 420, padding: 0, gap: spacing.xs, rowHeight: 56 },
  },
  surface: floatingSurfaceContract,
  density: {
    compact: { ...collectionItemContract, minHeight: control.minTouchTarget },
    comfortable: { ...collectionItemContract, minHeight: layout.rowHeight.singleLine },
  },
  tones: {
    neutral: collectionItemContract.label.color,
    danger: collectionItemContract.danger,
  },
  sectionLabel: {
    color: semanticColors.content.secondary,
    textVariant: "label",
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  // ContextMenu's `title`: what the held thing is, above the items (2026-12-18 Utilverse QA round 15: a tile's hold menu
  // listed 홈에서 빼기 with nothing saying which mini app it was about). One muted line, not an item: it is not focusable
  // and runs nothing, like the iOS context menu's title.
  title: {
    color: semanticColors.content.secondary,
    textVariant: "label",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    maxLines: 1,
  },
  leading: { color: semanticColors.content.secondary, glyph: "sm" },
  shortcut: { color: semanticColors.content.secondary, textVariant: "caption" },
  // The chosen item's check (selectionTreatmentContract.chosen): brand colour, `glyph.sm`, no fill or weight change.
  indicator: { color: selectionTreatmentContract.chosen.mark.color, glyph: selectionTreatmentContract.chosen.mark.glyph },
  separator: semanticColors.border.default,
  // Fills the glyph column of a menu whose items have glyphs when the danger item brings none (2027-01-01). Beside a
  // product's own trash it was a second mark, and a text-only menu was indented whole for it; there the separated place
  // and the verb say it. Any leading glyph of a danger item takes the danger ink.
  dangerIndicator: {
    color: collectionItemContract.danger,
    glyph: "sm",
    mark: "alert",
  },
  minWidth: 220,
  maxWidth: 320,
  maxHeight: 360,
  sideOffset: spacing.xs,
  collisionPadding: spacing.xs,
  states: { disabledOpacity: opacity.disabled },
  transition: { enter: overlayMotion.menu.enter, exit: overlayMotion.menu.exit },
} as const satisfies {
  slots: readonly string[];
  defaults: { density: "compact" | "comfortable"; itemTone: MenuItemTone };
  presentations: Record<"grouped" | "anchored" | "bottom", { maxWidth: number; padding: number; gap: number; rowHeight: number }>;
  surface: typeof floatingSurfaceContract;
  density: Record<
    "compact" | "comfortable",
    Omit<typeof collectionItemContract, "minHeight"> & { minHeight: number }
  >;
  tones: Record<MenuItemTone, ColorReference>;
  sectionLabel: {
    color: ColorReference;
    textVariant: TextVariant;
    paddingHorizontal: number;
    paddingVertical: number;
  };
  title: {
    color: ColorReference;
    textVariant: TextVariant;
    paddingHorizontal: number;
    paddingVertical: number;
    maxLines: 1;
  };
  leading: { color: ColorReference; glyph: GlyphSize };
  shortcut: { color: ColorReference; textVariant: TextVariant };
  indicator: { color: ColorReference; glyph: GlyphSize };
  separator: ColorReference;
  dangerIndicator: {
    color: ColorReference;
    glyph: GlyphSize;
    mark: "alert";
  };
  minWidth: number;
  maxWidth: number;
  maxHeight: number;
  sideOffset: number;
  collisionPadding: number;
  states: { disabledOpacity: number };
  transition: { enter: typeof overlayMotion.menu.enter; exit: typeof overlayMotion.menu.exit };
};

export type MenuDensity = keyof typeof menuRecipe.density;
export type MenuPresentation = keyof typeof menuRecipe.presentations;

export type SelectSize = "medium" | "large";
export type SelectDensity = "compact" | "comfortable";

/**
 * Select is visually one field plus one collection, even though Web renders
 * the collection in a popover and Native renders it in a modal sheet.
 */
export const selectRecipe = {
  slots: [
    "root",
    "label",
    "trigger",
    "leading",
    "value",
    "placeholder",
    "busyIndicator",
    "indicator",
    "description",
    "error",
    "popover",
    "viewport",
    "section",
    "sectionLabel",
    "option",
    "optionLeading",
    "optionCopy",
    "optionLabel",
    "optionDescription",
    "selectionIndicator",
    "stateMessage",
  ] as const,
  defaults: { size: "medium", density: "comfortable" },
  adaptive: { web: "popover", native: "sheet" },
  frame: fieldFrameContract,
  sizes: {
    medium: {
      minHeight: fieldFrameContract.minHeight,
      paddingHorizontal: fieldFrameContract.paddingHorizontal,
      textVariant: "body",
      glyph: "sm",
    },
    large: {
      minHeight: control.buttonHeight.large,
      paddingHorizontal: spacing.lg,
      textVariant: "bodyLarge",
      glyph: "md",
    },
  },
  support: formSupportContract,
  value: {
    color: semanticColors.content.body,
    placeholderColor: semanticColors.content.secondary,
    gap: spacing.sm,
  },
  leading: { color: semanticColors.content.secondary },
  indicator: { color: semanticColors.content.secondary },
  busyIndicator: { color: semanticColors.content.brand, glyph: "sm" },
  popover: {
    ...floatingSurfaceContract,
    minWidth: 220,
    maxWidth: 420,
    maxHeight: 360,
    sideOffset: spacing.xs,
    collisionPadding: spacing.xs,
  },
  density: {
    compact: { ...collectionItemContract, minHeight: control.minTouchTarget },
    comfortable: { ...collectionItemContract, minHeight: layout.rowHeight.singleLine },
  },
  sectionLabel: {
    color: semanticColors.content.secondary,
    textVariant: "label",
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  optionLeading: { color: semanticColors.content.secondary, glyph: "sm" },
  // A chosen option keeps its label weight and colour (selectionTreatmentContract.chosen, 2026-12-08): the old
  // `selectedFontWeight` (600) plus the selection fill was removed because a weight change rewraps the label and a fill
  // read as the `current` treatment. The trailing check is the only mark, the same brand check as ListRow.
  optionLabel: { fontWeight: fontWeight.medium },
  selectionIndicator: { color: selectionTreatmentContract.chosen.mark.color, glyph: selectionTreatmentContract.chosen.mark.glyph },
  stateMessage: {
    color: semanticColors.content.secondary,
    textVariant: "body",
    minHeight: control.minTouchTarget,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
  },
  states: {
    hoverBackground: semanticColors.interaction.hover,
    pressedBackground: semanticColors.interaction.pressed,
    focus: focusIndicatorContract,
    invalidBorder: semanticColors.border.danger,
    disabledOpacity: opacity.disabled,
  },
  transition: {
    web: { enter: overlayMotion.menu.enter, exit: overlayMotion.menu.exit },
    native: { enter: overlayMotion.sheet.enter, exit: overlayMotion.sheet.exit },
  },
} as const satisfies {
  slots: readonly string[];
  defaults: { size: SelectSize; density: SelectDensity };
  adaptive: { web: "popover"; native: "sheet" };
  frame: typeof fieldFrameContract;
  sizes: Record<
    SelectSize,
    {
      minHeight: number;
      paddingHorizontal: number;
      textVariant: TextVariant;
      glyph: GlyphSize;
    }
  >;
  support: typeof formSupportContract;
  value: { color: ColorReference; placeholderColor: ColorReference; gap: number };
  leading: { color: ColorReference };
  indicator: { color: ColorReference };
  busyIndicator: { color: ColorReference; glyph: GlyphSize };
  popover: typeof floatingSurfaceContract & {
    minWidth: number;
    maxWidth: number;
    maxHeight: number;
    sideOffset: number;
    collisionPadding: number;
  };
  density: Record<
    SelectDensity,
    Omit<typeof collectionItemContract, "minHeight" | "selectedBackground" | "highlightedBackground"> & { minHeight: number; selectedBackground: ColorReference; highlightedBackground: ColorReference }
  >;
  sectionLabel: {
    color: ColorReference;
    textVariant: TextVariant;
    paddingHorizontal: number;
    paddingVertical: number;
  };
  optionLeading: { color: ColorReference; glyph: GlyphSize };
  optionLabel: { fontWeight: FontWeightValue };
  selectionIndicator: { color: ColorReference; glyph: GlyphSize };
  stateMessage: {
    color: ColorReference;
    textVariant: TextVariant;
    minHeight: number;
    paddingHorizontal: number;
    paddingVertical: number;
  };
  states: {
    hoverBackground: ColorReference;
    pressedBackground: ColorReference;
    focus: typeof focusIndicatorContract;
    invalidBorder: ColorReference;
    disabledOpacity: number;
  };
  transition: {
    web: { enter: typeof overlayMotion.menu.enter; exit: typeof overlayMotion.menu.exit };
    native: { enter: typeof overlayMotion.sheet.enter; exit: typeof overlayMotion.sheet.exit };
  };
};

/** Editable input anatomy layered on the exact same collection grammar. */
export const comboboxRecipe = {
  slots: [
    "root",
    "label",
    "field",
    "leading",
    "input",
    "indicator",
    "clear",
    "loadingIndicator",
    "description",
    "error",
    "popover",
    "viewport",
    "section",
    "sectionLabel",
    "option",
    "optionLeading",
    "optionCopy",
    "optionLabel",
    "optionDescription",
    "selectionIndicator",
    "stateMessage",
  ] as const,
  defaults: selectRecipe.defaults,
  adaptive: selectRecipe.adaptive,
  frame: selectRecipe.frame,
  sizes: selectRecipe.sizes,
  support: selectRecipe.support,
  input: selectRecipe.value,
  leading: selectRecipe.leading,
  indicator: selectRecipe.indicator,
  clear: {
    diameter: control.buttonHeight.small,
    hitSlop: control.buttonHitSlop.small,
    glyph: "xs",
    color: semanticColors.content.secondary,
  },
  loadingIndicator: { color: semanticColors.content.brand, glyph: "sm" },
  popover: selectRecipe.popover,
  density: selectRecipe.density,
  sectionLabel: selectRecipe.sectionLabel,
  optionLeading: selectRecipe.optionLeading,
  optionLabel: selectRecipe.optionLabel,
  selectionIndicator: selectRecipe.selectionIndicator,
  stateMessage: selectRecipe.stateMessage,
  states: selectRecipe.states,
  transition: selectRecipe.transition,
} as const satisfies {
  slots: readonly string[];
  defaults: typeof selectRecipe.defaults;
  adaptive: typeof selectRecipe.adaptive;
  frame: typeof selectRecipe.frame;
  sizes: typeof selectRecipe.sizes;
  support: typeof selectRecipe.support;
  input: typeof selectRecipe.value;
  leading: typeof selectRecipe.leading;
  indicator: typeof selectRecipe.indicator;
  clear: { diameter: number; hitSlop: number; glyph: GlyphSize; color: ColorReference };
  loadingIndicator: { color: ColorReference; glyph: GlyphSize };
  popover: typeof selectRecipe.popover;
  density: typeof selectRecipe.density;
  sectionLabel: typeof selectRecipe.sectionLabel;
  optionLeading: typeof selectRecipe.optionLeading;
  optionLabel: typeof selectRecipe.optionLabel;
  selectionIndicator: typeof selectRecipe.selectionIndicator;
  stateMessage: typeof selectRecipe.stateMessage;
  states: typeof selectRecipe.states;
  transition: typeof selectRecipe.transition;
};

/**
 * Track padding of the connected control. 2026-12-09 user request ("토글이랑 안에 여백 좀 줄이자", Utilverse word-card
 * 공부/단어 toggle): the 4pt spacing.xxs inset read as a loose gap around the selected thumb, so the track hugs the
 * thumb at 2pt. The outer height stays the Button/Chip step; the thumb grows by the 2 × 2pt given back.
 */
const segmentedTrackPadding = 2;
/** Block-side inset of the connected track: `container.padding` + `container.borderWidth`. */
const segmentedTrackInset = segmentedTrackPadding + stroke.subtle;

export const segmentedControlRecipe = {
  // Text navigation reuses radio selection, without cloning a product-only tab engine.
  text: { gap: spacing.md, indicatorWidth: 16, indicatorHeight: 2, indicatorRadius: radius.full,
    minHeight: control.minTouchTarget, labelGap: spacing.xxs, regular: {idle:"400",selected:"600"}, strong:{idle:"500",selected:"700"} },
  slots: ["root", "item", "label", "indicator"] as const,
  // The thumb slides to its new place by default (2026-12-23); `selectionMotion="none"` still switches it instantly.
  defaults: { size: "medium", selectionMotion: "slide" },
  /** Spring that carries the thumb (`spring.move`). Selection itself changes at once. */
  indicatorSpring: "move",
  // Category filters share the single-selection engine, with a compact surface inside a 44 target.
  // See usage/components/segmented-control.md; no separate filter-selection state is introduced.
  // Match Chip's visible size step in mixed filter rails; the inset keeps a separate 44pt touch box.
  // The old 8pt inset drew 28pt pills next to a 36pt small action chip (Utilverse, 2026-10-20).
  // Spint review (2026-10-20): restore the original inset and use a smaller category label instead.
  // Strong selection uses the product primary/onPrimary contrast pair (Diairy/Spint review, 2026-10-21).
  selectedBrand: { background: semanticColors.action.brand.background, content: semanticColors.action.brand.content },
  pills: { textVariant: "label", paddingHorizontal: { small: spacing.sm, medium: spacing.md }, gap: spacing.xs, radius: radius.full, inset: spacing.xxs, minHeight: control.minTouchTarget,
    // Utilverse's pastel scene swallowed the sunken fill without an outline (2026-10-20).
    // 2027-01-01: pills are Chips that always hold one value, so they wear the Chip's two plates. The selected pill is the
    // solid brand plate; the resting plate is tinted, so it no longer needs the line that kept a white pill visible.
    background: chipRecipe.states.idle.background, border: semanticColors.border.none, borderWidth: stroke.subtle,
    selectedBackground: chipRecipe.states.selected.background, selectedContent: chipRecipe.states.selected.content,
    /**
     * Pills are content-width, so large text keeps the row: it wraps inside a block and stays one line
     * inside a horizontal scroller (SearchScreen `filtersOverflow="scroll"`, a product rail). `adaptive`
     * stacking is for the equal-width connected track only. Stacking pills too turned a seven-theme
     * filter rail into a ~440pt column at accessibility-large (utilverse 1.13.0 adoption, 2026-10-06),
     * and the product swapped in a Select to escape it. Rejected: a pills-only scroll prop, because
     * the host already owns the rail and a second scroller inside it would nest horizontal scrolling.
     */
    largeTextLayout: "wrap" as const },
  adaptive: {
    // Equal-width rows stop being comparable when every short label wraps one
    // Hangul syllable per line. Native renderers stack the options before that
    // point so each choice remains a readable phrase and a 44pt target.
    // Applies to presentation="connected" only; pills follow `pills.largeTextLayout`.
    largeTextLayout: "stacked" as const,
    stackAtFontScale: largeTextThreshold,
  },
  // 2027-01-01 user decision: a pale brand groove holding a white raised thumb with brand copy. The solid brand thumb
  // (2026-10-23) was the primary button's picture, so a view switch read as the screen's main action.
  container: {
    background: semanticColors.selection.background,
    border: semanticColors.border.none,
    borderWidth: stroke.subtle,
    radius: "full",
    padding: segmentedTrackPadding,
    gap: spacing.xxs,
  },
  /**
   * `height` is the connected control's outer height (track border + padding included) and matches the Button /
   * IconButton / Chip height of the same size step, so a segmented control and a chip in one row line up.
   * `minHeight` is the option inside the track (height − 2 × (`container.padding` + `container.borderWidth`)) and `hitSlop` extends each
   * option vertically to the 44 touch target. Before 2026-10-17 `minHeight` was the option itself, so the track
   * drew 46/54 next to 36/44 chips and buttons (DiscoveryGallery sort row, user request "높이 맞춰").
   */
  sizes: {
    small: {
      height: control.buttonHeight.small,
      minHeight: control.buttonHeight.small - 2 * segmentedTrackInset,
      hitSlop: (control.minTouchTarget - (control.buttonHeight.small - 2 * segmentedTrackInset)) / 2,
      paddingHorizontal: spacing.sm,
      textVariant: "label",
    },
    medium: {
      height: control.buttonHeight.medium,
      minHeight: control.buttonHeight.medium - 2 * segmentedTrackInset,
      hitSlop: (control.minTouchTarget - (control.buttonHeight.medium - 2 * segmentedTrackInset)) / 2,
      paddingHorizontal: spacing.md,
      textVariant: "body",
    },
  },
  item: {
    radius: "full",
    gap: spacing.xxs,
    idleContent: semanticColors.content.secondary,
    fontWeight: fontWeight.medium,
    /**
     * The thumb is an object on the groove: lift, brand copy and one weight step say which option is held, so no ring is
     * needed. Read through `resolveSegmentedThumb`; a dark theme has no surface lighter than its groove.
     */
    selectedBackground: semanticColors.surface.default,
    selectedContent: semanticColors.content.brand,
    /** Share of `text` mixed over the groove for the dark thumb. */
    selectedDarkShare: 0.18,
    thumbShadow: thumbContract.shadow,
    /** Kept for API compatibility; `selectedBorderWidth` 0 draws nothing. */
    selectedBorder: semanticColors.border.focus,
    selectedBorderWidth: 0,
    selectedFontWeight: fontWeight.semibold,
    focusRing: semanticColors.border.focus,
    pressedOpacity: opacity.pressed,
    disabledOpacity: opacity.disabled,
  },
} as const;

/**
 * Corners of a groove of options and of one option in it (SegmentedControl, ToggleGroup): capsules beside capsule
 * buttons, the theme's own corners where buttons keep theirs (`resolveDefaultButtonShape`).
 */
export function resolveOptionCorners(radii: Readonly<Record<keyof typeof radius, number>> = radius): Readonly<{ container: number; item: number }> {
  return radii.md < radius.md
    ? { container: radii.lg, item: radii.md }
    : { container: radii[segmentedControlRecipe.container.radius], item: radii[segmentedControlRecipe.item.radius] };
}

/** Thumb of the connected SegmentedControl: its plate and the copy that reads on it. */
export function resolveSegmentedThumb(theme: ResolvedTheme, palette: Readonly<ThemeColors>): Readonly<{ background: string; content: string }> {
  const background = theme === "light" ? palette.surface : compositeColor(palette.text, segmentedControlRecipe.item.selectedDarkShare, palette.surfaceSelected);
  return { background, content: contrastRatio(palette.contentBrand, background) >= 4.5 ? palette.contentBrand : palette.text };
}

export const switchRecipe = {
  // Settings rows are controls, not prominent reading content. Spint's native row
  // used bodyLarge while Web inherited its parent; one role prevents that drift.
  rowLabelTextVariant: "body",
  slots: ["root", "track", "thumb", "label", "description"] as const,
  defaults: { size: "medium" },
  // One default on both renderers: label/description first, track at the trailing edge
  // (2026-10-17 web/native comparison: Web defaulted to an inline track-first switch, so the
  // same settings toggle rendered mirrored). Compact toolbars can still pass `inline`.
  presentationDefaults: { web: "row", native: "row" },
  // Descriptions beside a fixed track become a narrow column at larger text sizes.
  // Reuse the provider's large-text boundary so Web CSS and Native reflow together.
  minTouchTarget: control.minTouchTarget,
  /** Spring that carries the thumb (`spring.move`). */
  thumbSpring: "move",
  /** Every outline of the track and thumb. The off track is a plate of its own now, so nothing needs a line. */
  borderWidth: 0,
  thumbShadow: thumbContract.shadow,
  /** Below this a white thumb is lost on its track (`resolveSwitchThumbColor`). Its place and the track colour say the rest. */
  thumbMinimumContrast: 1.8,
  stackedTextScale: largeTextThreshold,
  sizes: {
    small: { width: 44, height: 26, thumb: 22, inset: 2 },
    medium: { width: 48, height: 28, thumb: 24, inset: 2 },
  },
  colors: {
    // Off is one mid-tone plate, 3:1 against the surface it sits on, holding a white thumb in both themes (2026-12-23).
    // Before that both planes were near the page colour (1.10:1 on dark) and only outlines kept the shape readable.
    // The border roles repeat their own plate, so a renderer that still strokes them shows no line.
    trackOff: semanticColors.border.control,
    trackOffBorder: semanticColors.border.control,
    // A lit track is a filled brand plate, same role as a checked checkbox
    // (`selectionControlRecipe.states.checkedBackground`).
    trackOn: semanticColors.action.brand.background,
    trackOnBorder: semanticColors.action.brand.background,
    thumbOff: thumbContract.background,
    thumbOffBorder: thumbContract.background,
    thumbOn: thumbContract.background,
    // A disabled switch still has to report what it is set to, so disabled
    // state changes hue instead of fading uniformly with `states.disabledOpacity`
    // — a product author found that a flat opacity made "on" and "off" nearly
    // identical, turning a saved setting unreadable while its backing request
    // was in flight. The on track keeps a recognisable (if muted) brand wash
    // and the off track drops to the hairline tone.
    trackOffDisabled: semanticColors.border.default,
    trackOffBorderDisabled: semanticColors.border.default,
    trackOnDisabled: { ...semanticColors.action.brand.background, alpha: 0.38 },
    trackOnBorderDisabled: { ...semanticColors.action.brand.background, alpha: 0.38 },
    thumbDisabled: thumbContract.background,
    thumbDisabledBorder: thumbContract.background,
  },
  states: {
    disabledOpacity: opacity.disabled,
    pressedOpacity: opacity.pressed,
  },
  rowMinHeight: control.minTouchTarget,
  // A described switch is a two-line row: the copy (body 20 + gap 4 + caption 16 = 40) with 8 on both sides
  // (its own value since list rows moved to 12, because 8 answers the spacing report below). The padding is drawn by the row itself
  // so it survives larger text, and the minimum keeps neighbouring rows equal (a product author found
  // content-only height gave them different heights). It used to borrow ListRow's 68, which is sized
  // for a bodyLarge title + body description; on the smaller switch copy that left 14 above and below,
  // and stacked rows read as widely spaced (2026-10-17 user report, notification settings: 84 pitch
  // for 40 of copy, together with a Stack gap the rows must not have).
  rowPaddingVertical: spacing.xs,
  rowTwoLineMinHeight:
    typography.body.lineHeight + spacing.xxs + typography.caption.lineHeight
    + 2 * spacing.xs,
} as const;

/**
 * The switch thumb: white in both themes, unless the product's plate under it is itself so light that a white thumb
 * disappears (a mono or lemon dark theme paints `primary` near white: 1.1:1, so on and off looked the same). There it
 * takes the ink the palette already guarantees on that plate: `onPrimary` when on, the page colour when off.
 */
export function resolveSwitchThumbColor(checked: boolean, palette: ColorReferencePalette): string {
  const thumb = resolveColorReference(checked ? switchRecipe.colors.thumbOn : switchRecipe.colors.thumbOff, palette);
  const track = resolveColorReference(checked ? switchRecipe.colors.trackOn : switchRecipe.colors.trackOff, palette);
  if (contrastRatio(thumb, track) >= switchRecipe.thumbMinimumContrast) return thumb;
  return checked ? palette.theme.onPrimary : palette.theme.bg;
}

export type SelectionControlKind = "checkbox" | "radio";

export const selectionControlRecipe = {
  slots: [
    "root",
    "control",
    "indicator",
    "leading",
    "content",
    "label",
    "description",
  ] as const,
  defaults: { kind: "checkbox", size: "medium", presentation: "card" },
  sizes: {
    small: {
      rowMinHeight: control.minTouchTarget,
      control: 20,
      hitSlop: 12,
      glyph: "xs",
      gap: spacing.xs,
      paddingHorizontal: spacing.sm,
      paddingVertical: spacing.xs,
      labelVariant: "label",
      descriptionVariant: "caption",
    },
    medium: {
      rowMinHeight: layout.rowHeight.singleLine,
      control: control.selectionIndicator,
      hitSlop: 10,
      glyph: "sm",
      gap: spacing.sm,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      labelVariant: "body",
      descriptionVariant: "label",
    },
  },
  shapes: { checkbox: "sm", radio: "full" },
  // Web drew 2px and Native 1px; Agreement and TransferList now reuse this indicator, so the width is one value.
  indicatorBorderWidth: stroke.strong,
  presentations: {
    // Nullable and multi-select chip collections keep the existing radio/checkbox engines;
    // SegmentedControl deliberately always selects one value, so it cannot represent them.
    chips: {
      background: chipRecipe.states.idle.background,
      border: chipRecipe.states.idle.border,
      borderWidth: chipRecipe.borderWidth,
      radius: chipRecipe.radius,
      useSizePadding: true,
      selectedFill: false,
      labelColor: null,
    },
    plain: {
      background: null,
      border: null,
      borderWidth: 0,
      radius: "md",
      useSizePadding: false,
      selectedFill: false,
      labelColor: null,
    },
    card: {
      background: semanticColors.canvas,
      border: semanticColors.border.default,
      borderWidth: stroke.default,
      radius: "md",
      useSizePadding: true,
      selectedFill: true,
      labelColor: null,
    },
    // A row inside a card shared by the whole group (paired with
    // `selectionGroupRecipe.orientations.*.gap.grouped`). The item owns its
    // own padding so the selected fill runs the full width of the group, and
    // only the first and last rows round — an item-level radius on every row
    // left a visible white sliver in the group's corners. `labelColor` is
    // pinned here (rather than left to the row) because a grouped row's
    // label sits directly on the shared card background, not on its own
    // plate — the row needs to know the label reads correctly there.
    // `selectedFill` false: the radio dot or check mark already says which row is chosen, so a selected grouped or
    // plain row keeps the card's surface. The neutral grey plate on the chosen row read as a grey block inside the
    // white card (2026-12-09 Utilverse 공개 범위 sheet, user: "여기 배경색 없애"; portfolio rule: no grey fills).
    // `card` items are separate plates, so their selected plate still marks the choice.
    grouped: {
      background: null,
      border: null,
      borderWidth: 0,
      radius: "lg",
      useSizePadding: true,
      selectedFill: false,
      labelColor: semanticColors.content.primary,
    },
  },
  label: {
    color: semanticColors.content.body,
    fontWeight: fontWeight.medium,
    checkedFontWeight: fontWeight.semibold,
  },
  leading: { size: "md", color: semanticColors.content.secondary },
  description: { color: semanticColors.content.secondary },
  indicators: {
    checkbox: { checked: "check", mixed: "dash" },
    radio: { checked: "dot", mixed: null },
  },
  radioDotRatio: 0.42,
  states: {
    idleBackground: semanticColors.canvas,
    idleBorder: semanticColors.content.secondary,
    checkedBackground: semanticColors.action.brand.background,
    checkedBorder: semanticColors.border.focus,
    indicator: semanticColors.action.brand.content,
    // Date rails can explicitly request brand emphasis without changing other choice surfaces (2026-10-29).
    selectedBrand: { background: semanticColors.action.brand.background, content: semanticColors.action.brand.content },
    // The full plate uses neutral selection; the compact checked glyph remains primary.
    selectedBackground: semanticColors.selection.background,
    selectedBorder: semanticColors.selection.border,
    hoverBackground: semanticColors.interaction.hover,
    pressedBackground: semanticColors.interaction.pressed,
    invalidBorder: semanticColors.border.danger,
    focus: focusIndicatorContract,
    disabledOpacity: opacity.disabled,
  },
} as const;

/**
 * Persistent top-level navigation. The recipe reserves an optional center gap
 * for a sibling primary action but never treats that action as a destination.
 */
export const bottomNavigationRecipe = {
  slots: [
    "root",
    "surface",
    "list",
    "item",
    "indicator",
    "icon",
    "label",
    "badge",
  ] as const,
  defaults: bottomNavigationRecipeDefaults,
  // Selected full-item cards retain the existing navigation state engine (Spint, 2026-10-12).
  // Capsule navigation is ordinary selection; tile is an explicit strong brand treatment.
  selectionCapsule: { background: semanticColors.selection.background, content: semanticColors.selection.content },
  selectionTile: {
    background: semanticColors.surface.brand,
    // Background tone is independent of selected-tile emphasis; products need no palette override.
    neutralBackground: semanticColors.surface.default,
    selectedBackground: semanticColors.action.brand.background,
    selectedContent: semanticColors.action.brand.content,
    padding: spacing.xxs,
    gap: spacing.xxs,
    radius: "lg" as const,
  },
  /**
   * Opt-in thick plank for tile selection (Spint wooden sign, 2026-10-13). The
   * lower edges replace the floating shadow so the bar reads as one flat object.
   * The selected edge darkens the brand fill with `interaction.depth` because no
   * palette role names a "pressed brand" shade.
   */
  raisedSurface: {
    background: semanticColors.surface.sunken,
    border: semanticColors.border.control,
    depth: 4,
    selectedDepth: 3,
    selectedDepthColor: semanticColors.interaction.depth,
  },
  /**
   * Raised center destination (`prominent` item, Diairy write tab, 2026-10-18). The circle is the bar
   * height plus one 4pt step so it outranks the 40pt indicators beside it. Renderers lift it by
   * `diameter - indicator.minHeight` so its label stays on the same line as the other labels. It keeps brand
   * fill in both states because a dimmed circle would read as a large idle icon, not the product's main entry;
   * selection evidence stays on the label (weight and color), as for other items.
   */
  prominentDestination: {
    diameter: control.barHeight + spacing.xxs,
    icon: "lg" as const,
    background: semanticColors.action.brand.background,
    content: semanticColors.action.brand.content,
    shadow: floatingSurfaceContract.shadow,
  },
  /**
   * App-icon slots for `configuration.iconSize` (Utilverse dock artwork, 2026-10-18). `standard` keeps the
   * density glyph; 44 is the minimum touch target and 52 the bar height, the sizes the dock used.
   */
  iconSizes: {
    large: control.minTouchTarget,
    xlarge: control.barHeight,
  },
  /**
   * Floating frames for `configuration.shape` (Utilverse home shells, 2026-10-18). `surfacePadding` is the inner
   * gap between the frame and the destination row; the two tighter frames pair with `density: "compact"` for the
   * desktop-shell docks. Radii are theme radius tokens, so a design profile's radius scale still applies.
   * `standard` is absent on purpose: it keeps `presentations.floating`.
   */
  shapes: {
    rounded: { radius: "xl" as const, surfacePadding: spacing.xs },
    pill: { radius: "full" as const, surfacePadding: spacing.xs },
    compact: { radius: "lg" as const, surfacePadding: spacing.xxs },
    square: { radius: "sm" as const, surfacePadding: spacing.xxs },
  },
  /**
   * Round frame for the renderer `leadingAction` slot beside a capsule (Utilverse "back to home", 2026-12-07). It
   * repeats `presentations.capsule` paint (surface, hairline, floating shadow) at the capsule's own height, so the
   * frame and the capsule read as a pair instead of a product-drawn circle that drifts from the bar in dark mode or a
   * profile. The product supplies the control inside (an icon-only `IconButton`) and owns its accessible name.
   */
  leadingAction: {
    radius: "full" as const,
    gap: spacing.xs,
  },
  adaptive: {
    web: "fixed-compact-viewport",
    native: "navigator-tab-bar",
  },
  presentations: {
    capsule: {
      background: semanticColors.surface.default,
      border: semanticColors.border.default,
      // Floats on its shadow alone; the line is for a dark theme (floatingSurfaceContract).
      borderWidth: floatingSurfaceContract.borderWidth,
      darkBorderWidth: floatingSurfaceContract.darkBorderWidth,
      borderEdges: ["all"] as const,
      radius: "full" as const,
      shadow: floatingSurfaceContract.shadow,
      maxWidth: 480,
      contentMaxWidth: null,
      outerPaddingHorizontal: spacing.md,
      outerPaddingTop: spacing.xs,
    },
    bar: {
      background: semanticColors.canvas,
      border: semanticColors.border.default,
      borderWidth: stroke.default,
      borderEdges: ["block-start"] as const,
      radius: null,
      shadow: null,
      maxWidth: null,
      /**
       * The bar surface and its top edge span the viewport, but the destinations stay in a centered 480 column
       * (the capsule width): on a 1280 desktop two items otherwise sat at opposite screen edges (2026-10-17 review D8).
       */
      contentMaxWidth: 480,
      outerPaddingHorizontal: 0,
      outerPaddingTop: 0,
    },
    floating: {
      background: semanticColors.canvas,
      border: semanticColors.border.default,
      // Floats on its shadow alone; the line is for a dark theme (floatingSurfaceContract).
      borderWidth: floatingSurfaceContract.borderWidth,
      darkBorderWidth: floatingSurfaceContract.darkBorderWidth,
      borderEdges: ["all"] as const,
      radius: "xl" as const,
      shadow: floatingSurfaceContract.shadow,
      maxWidth: 384,
      contentMaxWidth: null,
      outerPaddingHorizontal: spacing.md,
      outerPaddingTop: spacing.xs,
    },
  },
  distributions: {
    equal: { centerGap: 0, requiresEvenItemCount: false },
    "center-gap": {
      centerGap: control.barHeight + spacing.md,
      requiresEvenItemCount: true,
    },
  },
  density: {
    compact: {
      itemMinWidth: 52,
      itemMinHeight: 52,
      padding: spacing.xxs,
      gap: 2,
      icon: "sm" as const,
      label: "caption" as const,
    },
    regular: {
      itemMinWidth: 56,
      itemMinHeight: 64,
      padding: spacing.xs,
      gap: spacing.xxs,
      icon: "md" as const,
      label: "caption" as const,
    },
  },
  colors: {
    idle: semanticColors.content.secondary,
    selectedIcon: semanticColors.content.brand,
    selectedLabel: semanticColors.content.brand,
  },
  /**
   * Stable icon/badge layout anchor. Selection never paints this slot as a
   * pill: the icon and label below own the non-color selected evidence.
   */
  indicator: {
    minWidth: 40,
    minHeight: 28,
    radius: "full" as const,
    visual: "none" as const,
    background: null,
    border: null,
    borderWidth: 0,
  },
  icon: {
    /**
     * Adapters apply at least one supported emphasis. Stroke-oriented glyphs
     * use strokeWidth; renderers without stroke control use scale instead.
     */
    selectedEmphasis: {
      minimumAdaptations: 1,
      strokeWidth: { idle: stroke.strong, selected: 3 },
      scale: { idle: 1, selected: 1.06 },
    },
    /**
     * `configuration.iconEmphasis: "lift"` (Utilverse dock artwork, 2026-10-18): the selected icon rises one 4pt
     * step on top of the selected scale, and idle icons dim. Full-color artwork cannot take the selected tint, so
     * without the dim only the label would mark the current destination. 0.82 is the dock's measured idle opacity.
     */
    liftEmphasis: {
      translateY: -spacing.xxs,
      idleOpacity: 0.82,
    },
  },
  label: {
    fontWeight: fontWeight.medium,
    selectedFontWeight: fontWeight.semibold,
    textAlign: "center",
    wrap: true,
    fixedLines: null,
  },
  badge: {
    size: "small" as const,
    variant: "floating" as const,
    anchor: { blockStart: -spacing.xxs, inlineEnd: -spacing.xs },
    // The dot (badge `dot`) is a fifth of the numeral's width, so at the numeral's anchor it floated off the glyph;
    // here it sits on the 24 glyph's top-end corner inside the 40×28 indicator (2026-12-09, unreleased).
    dotAnchor: { blockStart: 0, inlineEnd: spacing.xxs },
    subtreeHiddenFromAccessibility: true,
  },
  safeArea: {
    mode: "additive",
    minimumBottomPadding: spacing.xs,
  },
  keyboard: { defaultBehavior: "hide", movesAboveKeyboard: false },
  largeText: {
    allowFontScaling: true,
    // Persistent navigation has to keep every destination visible at once.
    // Let labels respond to Dynamic Type, but cap the visual chrome before a
    // three-character destination turns into a three-line column. The full,
    // uncapped label remains the item's accessible name.
    maxFontSizeMultiplier: 1.4,
    fixedItemHeight: false,
    labelWraps: true,
  },
  direction: {
    itemOrder: "logical",
    badgeAnchor: "inline-end",
  },
  states: {
    hoverBackground: semanticColors.interaction.hover,
    pressedBackground: semanticColors.interaction.pressed,
    focus: focusIndicatorContract,
    disabledOpacity: opacity.disabled,
    selectedNonColorEvidence: {
      target: "icon-and-label" as const,
      label: "font-weight" as const,
      icon: "emphasis" as const,
    },
    selectedFocusSeparation: {
      selectedTarget: "icon-and-label" as const,
      focusTarget: "item",
      minimumGap: focusIndicatorContract.offset,
    },
  },
  transition: motionPreset.micro,
} as const;

export const tabsRecipe = {
  slots: ["root", "list", "tab", "label", "indicator", "panel"] as const,
  defaults: { size: "medium", layout: "content", overflow: "scroll", indicator: "underline", selectionMotion: "slide" },
  /** Spring that carries the mark (`spring.move`). */
  indicatorSpring: "move",
  /**
   * Selection mark. `filled` paints the selected tab as a brand-tinted pill instead of the 2pt underline and
   * drops the list divider, which only anchors underlines (Diairy nest tabs, 2026-10-18: the app's tab bar
   * already marks the current place with this pill, so in-screen tabs looked like a second product).
   */
  indicators: {
    underline: { listDivider: true, background: null, selectedContent: semanticColors.content.primary, radius: null },
    filled: { listDivider: false, background: semanticColors.selection.background, selectedContent: semanticColors.selection.content, radius: "full" as const },
    solid: { listDivider: false, background: semanticColors.action.brand.background, selectedContent: semanticColors.action.brand.content, radius: "full" as const },
  },
  sizes: {
    small: {
      minHeight: control.minTouchTarget,
      paddingHorizontal: spacing.sm,
      textVariant: "label",
    },
    medium: {
      minHeight: 48,
      paddingHorizontal: spacing.md,
      textVariant: "body",
    },
  },
  colors: {
    idle: semanticColors.content.secondary,
    selected: semanticColors.content.primary,
    // Body ink, not the brand: the label already turns primary, and a brand line under every tab bar spent the accent.
    indicator: semanticColors.content.primary,
    divider: semanticColors.border.default,
  },
  gap: spacing.xs,
  icon: { glyph: "xs" },
  label: { fontWeight: fontWeight.medium, selectedFontWeight: fontWeight.semibold },
  layouts: {
    content: { fitted: false },
    fitted: { fitted: true },
  },
  overflow: {
    scroll: { scrollable: true, wrap: false },
    clip: { scrollable: false, wrap: false },
  },
  indicatorHeight: stroke.strong,
  /** `appearance="gooey"`: a little more than the plain line, so its stretch reads; 6 weighed more than the labels. */
  gooeyIndicatorHeight: 3,
  states: {
    pressedBackground: semanticColors.interaction.pressed,
    focus: focusIndicatorContract,
    disabledOpacity: opacity.disabled,
  },
} as const;

export type NoticeTone = "info" | "success" | "warning" | "attention" | "danger";

export const noticeRecipe = {
  slots: ["root", "icon", "content", "title", "description", "action"] as const,
  defaults: { tone: "info", appearance: "panel" },
  // Saved results belong beside their owner without a second banner-sized surface.
  // Both renderers reuse Badge for the short status; panels remain the default for guidance/errors.
  // 2026-10-25 개편(다에리 오프라인 오류 화면 사용자 지적): tint 면 + tone 테두리 + tone 색 제목이 겹쳐
  // 오류 한 줄이 화면에서 가장 시끄러웠다. 테두리를 없애고 tone은 면·아이콘에만 남긴다.
  appearances: { panel: { padding: spacing.md, borderWidth: 0 }, status: { padding: 0, borderWidth: 0 } },
  tones: {
    ...semanticColors.feedback,
    // 해야 할 일(초대·답장)은 경고가 아니다. 주황이라 warning과 거의 같은 색이었다(2027-01-01). 브랜드 색을 쓴다.
    attention: semanticColors.feedback.info,
    info: {
      ...semanticColors.feedback.info,
      // 파란 wash는 선택 상태 tint보다 진해 안내가 조작 대상을 앞섰다. info는 accent를 아이콘에 남기고
      // 면은 브랜드 색을 다른 tone과 같은 비율(accentTint.weak)로 옅게 섞는다. surface.brand는 고른 상태의 짙기라
      // info만 다른 네 tone보다 진했다(2026-12-23). 회색 면은 쓰지 않는다(2026-12-08 포트폴리오 규칙).
      background: { ...semanticColors.content.brand, alpha: accentTint.weak },
    },
  },
  /**
   * 면은 `tones.background`가 아니라 이 이름으로 `resolveStatusSurface`에서 읽는다(2027-01-01 사용자 결정). 짙은 글자색을 10% 섞은
   * 면은 탁했고 warning과 attention이 같은 베이지였다. 늘 불투명하다.
   */
  surfaces: { info: "info", success: "success", warning: "warning", attention: "info", danger: "danger" },
  radius: "md",
  padding: spacing.md,
  gap: spacing.sm,
  contentGap: spacing.xxs,
  iconSize: "sm",
  // 앞쪽 막대는 그리지 않는다(2026-12-23). 옅은 면과 아이콘이 이미 tone을 전해 막대가 세 번째 표시였다. 이름은 호환용.
  accentBar: { width: 0, radius: "full" },
  // 행동은 문구와 같은 줄 끝(두 플랫폼 공통). 문구 칸이 이 비율보다 좁아지면 다음 줄로 감긴다.
  contentMinWidthPercent: 60,
  // 제목은 본문색이다. 붉은 문장은 경고 강도보다 읽기 부담이 컸고, tone은 면·아이콘이 이미 전한다.
  title: { textVariant: "body", color: semanticColors.content.primary, fontWeight: rowTitleWeight },
  description: { color: semanticColors.content.body, textVariant: "body" },
} as const;

export const skeletonRecipe = {
  slots: ["root", "line"] as const,
  // animated는 0.9.12까지 false였다. 정지한 블록은 로딩이 아니라 깨진 화면으로
  // 읽힌다. 전환 근거와 소비 측 migration은
  // .changeset/skeleton-pulse-by-default.md에 있다.
  defaults: { shape: "block", animated: true, lines: 1 },
  // 2026-10-17 사용자 요청: canvas 채움 + 1px 테두리는 흰 배경에서 거의 보이지 않아 로딩 모양을 알 수 없었다.
  // 2026-09-29 "넓은 회색 면은 canvas" 방향의 예외로, 자리표시는 채운 면이어야 모양이 읽힌다(skeleton.md 근거).
  background: semanticColors.surface.placeholder,
  // `aspectRatio`가 있으면 높이 대신 폭에 비례한다(media). `button`은 medium 버튼 높이와 Button 기본 모양의 모서리다.
  // 2026-10-17: 번뚝처럼 알약 버튼을 쓰는 제품은 자리표시도 알약이어야 하므로 모서리는 `buttonShape` 축
  // (buttonRecipe.shapes와 같은 이름·같은 기본값)으로 고르고, 이 값은 그 기본값에서 나온다.
  shapes: {
    block: { radius: "md", defaultHeight: spacing.xxl, aspectRatio: null },
    text: { radius: "sm", defaultHeight: spacing.md, aspectRatio: null },
    circle: { radius: "full", defaultHeight: glyph.xxl, aspectRatio: null },
    media: { radius: "md", defaultHeight: null, aspectRatio: 16 / 9 },
    button: { radius: buttonRecipe.shapes[buttonRecipe.defaults.shape], defaultHeight: control.buttonHeight.medium, aspectRatio: null },
  },
  // `lines` > 1 (text 전용): 줄 사이 간격과 짧게 끝나는 마지막 줄. 16 막대 + 8 간격 = 본문 큰 글자 줄 높이 24.
  lines: { gap: spacing.xs, lastLineWidthPercent: 60 },
  animation: {
    duration: motion.slow * 4,
    easing: "standard",
    fromOpacity: 0.56,
    toOpacity: 1,
    reducedMotion: "static",
  },
  /**
   * First load only (`skeletonMotion`): nothing for `delay`, then at least `minimum`, then a `crossfade` to the content.
   * A placeholder that flashed for a moment on a fast load read as a flicker.
   */
  timing: { delay: skeletonMotion.showDelay, minimum: skeletonMotion.minVisible, crossfade: skeletonMotion.crossfade },
} as const;

export const emptyStateRecipe = {
  slots: ["root", "preview", "illustration", "icon", "title", "description", "action"] as const,
  defaults: { density: "regular" },
  density: {
    compact: { paddingVertical: spacing.xl },
    regular: { paddingVertical: spacing.xxxl },
  },
  paddingHorizontal: spacing.xl,
  gap: spacing.xs,
  /**
   * Copy to action. The one `gap` (8) kept the title and description together but put the button 8 under the copy as
   * if it were a third line of text (2026-12-07 Utilverse 즐겨찾기); the action starts its own block at the stack gap.
   */
  actionGap: spacing.md,
  /** A single glyph stands on a pale brand disc (2027-01-01): a lone grey line icon made an empty screen look broken. */
  icon: { size: "lg", color: semanticColors.content.brand, plate: { size: 64, background: semanticColors.selection.background, gap: spacing.xs } },
  /** First use only: one or two example rows of what will stand here, seen but not touched. */
  preview: { opacity: 0.5, gap: spacing.md },
  title: { textVariant: "bodyLarge", color: semanticColors.content.primary, fontWeight: typography.title.fontWeight },
  description: { textVariant: "body", color: semanticColors.content.secondary },
} as const;

export const spinnerRecipe = {
  slots: ["root"] as const,
  defaults: { size: "medium", tone: "brand" },
  sizes: { small: glyph.xs, medium: glyph.sm, large: glyph.lg },
  tones: {
    brand: semanticColors.content.brand,
    neutral: semanticColors.content.secondary,
    inverse: semanticColors.content.inverse,
  },
  strokeWidth: stroke.strong,
  animation: {
    duration: 800,
    easing: "standard",
    reducedMotion: "static",
  },
} as const;

export type LoadMoreDensity = "compact" | "regular";

export const loadMoreRecipe = {
  slots: [
    "root",
    "status",
    "spinner",
    "trigger",
    "error",
    "retry",
    "end",
  ] as const,
  defaults: { mode: "automatic", density: "regular" },
  density: {
    compact: { paddingVertical: spacing.sm, gap: spacing.xs },
    regular: { paddingVertical: spacing.lg, gap: spacing.sm },
  },
  status: {
    color: semanticColors.content.secondary,
    textVariant: "label",
  },
  error: {
    color: semanticColors.content.danger,
    textVariant: "label",
  },
  end: {
    color: semanticColors.content.secondary,
    textVariant: "caption",
  },
  trigger: {
    minHeight: control.minTouchTarget,
    paddingHorizontal: spacing.md,
    radius: "md",
    color: semanticColors.content.brand,
    textVariant: "label",
    fontWeight: fontWeight.medium,
  },
  spinner: { size: "small", tone: "brand" },
  states: {
    focus: focusIndicatorContract,
    pressedOpacity: opacity.pressed,
    disabledOpacity: opacity.disabled,
  },
} as const satisfies {
  slots: readonly string[];
  defaults: { mode: "automatic" | "manual"; density: LoadMoreDensity };
  density: Record<LoadMoreDensity, { paddingVertical: number; gap: number }>;
  status: { color: ColorReference; textVariant: TextVariant };
  error: { color: ColorReference; textVariant: TextVariant };
  end: { color: ColorReference; textVariant: TextVariant };
  trigger: {
    minHeight: number;
    paddingHorizontal: number;
    radius: keyof typeof radius;
    color: ColorReference;
    textVariant: TextVariant;
    fontWeight: FontWeightValue;
  };
  spinner: { size: SpinnerSize; tone: SpinnerTone };
  states: {
    focus: typeof focusIndicatorContract;
    pressedOpacity: number;
    disabledOpacity: number;
  };
};

export const avatarRecipe = {
  slots: ["root", "image", "fallback", "badge", "group"] as const,
  /**
   * 겹쳐 쌓은 아바타 묶음이 얼마나 겹치는가. 비율로 두는 이유는 크기 축이 이미 네 단계라
   * 픽셀로 적으면 네 벌이 되기 때문이다. 남은 인원은 제품이 문구로 만든다("+3").
   */
  overlapRatio: 0.3,
  /** A square fits wholly inside a circle only when its diagonal fits the diameter (Spint drawing clipping, 2026-10-28). */
  containedImageRatio: 1 / Math.SQRT2,
  // 2026-10-25: standard member portraits are circular 48px; dense lists choose a smaller step explicitly.
  defaults: { size: "large", shape: "circle", frame: "outlined", accessoryPlacement: "bottom-end" },
  /**
   * 2026-10-23: 번뚝 UserAvatar(22·28·32·44)와 Native의 24 하한 때문에 Avatar를 쓰지 못했다. 임의 px 대신
   * 실사용 지름을 단계로 둔다. `touch` 44는 터치 대상 지름이자 Native의 기존 기본값이다(Avatar 자체는 누르는 대상이 아님).
   */
  sizes: { xxsmall: 22, xsmall: 28, small: 32, medium: 40, touch: 44, large: 48, xlarge: 64 },
  shapes: { rounded: "md", circle: "full" },
  /**
   * 2026-10-25 사용자 결정: 번뚝에서 조정한 1px·borderControl 50% 선을 기본 outlined로 통일한다.
   * surface는 바탕만, none은 바탕·테두리를 모두 뺀다.
   */
  frames: {
    outlined: { background: semanticColors.canvas, border: semanticColors.border.controlSubtle, borderWidth: 1 },
    surface: { background: semanticColors.canvas, border: null, borderWidth: 0 },
    none: { background: null, border: null, borderWidth: 0 },
  },
  /**
   * 모서리 표식(팀 배지·상태 점·편집 표시). `offset`은 Asset·IconTile과 같이 상자 모서리 **바깥으로** 나가는 거리다.
   * Avatar는 0이라 경계 상자 모서리에 붙어 행 배치가 바뀌지 않는다. 야잘알 PlayerAvatar가 `right: 0, bottom: 0`으로
   * 팀 배지를 얹던 자리다(2026-10-23).
   */
  accessory: { offset: 0 },
  background: semanticColors.canvas,
  content: semanticColors.content.secondary,
  border: semanticColors.border.default,
  /** Initials use the strong emphasis step; their size follows the avatar (Web `.hjm-avatar[data-size]` steps). */
  initialsWeight: "strong",
} as const;

/**
 * Initials text step for an avatar diameter, shared by Web size tokens and Native numeric sizes
 * (2026-10-17 comparison: Native drew 12pt brand-colored initials at every size).
 */
export type AvatarFrame = keyof typeof avatarRecipe.frames;
/** Corner a small mark sits on. Shared by Avatar and IconTile so products name the corner the same way. */
export type CornerAccessoryPlacement = "top-end" | "bottom-end";
export const cornerAccessoryPlacements = ["top-end", "bottom-end"] as const satisfies readonly CornerAccessoryPlacement[];

/**
 * Diameter for an Avatar `size`: a named step, or (Native compatibility) a number of points. Numbers below the
 * smallest step are rejected — the 24 floor rejected Burntok's 22 even though initials still fit at 22 (label 12).
 */
export function resolveAvatarSize(size: AvatarSize | number): number {
  if (typeof size === "number") {
    if (!Number.isFinite(size) || size < avatarRecipe.sizes.xxsmall) {
      throw new RangeError(`Avatar size must be at least ${avatarRecipe.sizes.xxsmall}`);
    }
    return size;
  }
  const step = (avatarRecipe.sizes as Record<string, number>)[size];
  if (step === undefined) throw new TypeError(`Unsupported Avatar size: ${String(size)}`);
  return step;
}

export function validateAvatarPresentation(options: Readonly<{ shape?: string; frame?: string; accessoryPlacement?: string }>): void {
  if (options.shape !== undefined && !(options.shape in avatarRecipe.shapes)) throw new TypeError(`Unsupported Avatar shape: ${options.shape}`);
  if (options.frame !== undefined && !(options.frame in avatarRecipe.frames)) throw new TypeError(`Unsupported Avatar frame: ${options.frame}`);
  if (options.accessoryPlacement !== undefined && !(cornerAccessoryPlacements as readonly string[]).includes(options.accessoryPlacement)) {
    throw new TypeError(`Unsupported Avatar accessoryPlacement: ${options.accessoryPlacement}`);
  }
}

export function resolveAvatarInitialsTextVariant(size: number): "label" | "body" | "title" {
  if (size < avatarRecipe.sizes.medium) return "label";
  if (size < avatarRecipe.sizes.xlarge) return "body";
  return "title";
}

/**
 * `hero` is the screen's one result number (2026-12-07 user-approved exception to the 24 type cap, see
 * `heroNumeric`). Statistic only: StatisticGroup rejects it so a screen cannot line up several hero values.
 */
export type StatisticDensity = "compact" | "comfortable" | "hero";
export type StatisticPresentation = "plain" | "surface";

export const statisticRecipe = {
  slots: [
    "group",
    "root",
    "label",
    "valueRow",
    "prefix",
    "value",
    "suffix",
    "trend",
    "trendMark",
    "hint",
  ] as const,
  defaults: { density: "comfortable", presentation: "plain", columns: 3 },
  density: {
    compact: {
      padding: spacing.sm,
      gap: spacing.xxs,
      labelVariant: "caption",
      // Small summary cards need a quieter count (Diairy today log, 2026-10-21 user feedback).
      valueVariant: "bodyLarge",
      valueSize: null,
      affixVariant: "body",
      fitValue: null,
    },
    comfortable: {
      padding: spacing.md,
      gap: spacing.xs,
      labelVariant: "label",
      // Repeated summary counts should not outweigh content titles (BurnTok review, 2026-10-25).
      valueVariant: "title",
      valueSize: null,
      affixVariant: "body",
      fitValue: null,
    },
    // A result screen's answer (Utilverse mini-apps, 2026-12-07 user approval): the value draws at `heroNumeric`
    // 44/52 over the `heading` variant's face, and the unit beside it steps up to `heading` 24 so "원" does not
    // shrink to body copy next to a 44pt figure.
    hero: {
      padding: spacing.lg,
      gap: spacing.xs,
      labelVariant: "bodyLarge",
      valueVariant: "heading",
      valueSize: { fontSize: heroNumeric.fontSize, lineHeight: heroNumeric.lineHeight },
      affixVariant: "heading",
      // At 44pt about 14 digits fill a phone line, and a longer answer broke between its digits ("0.00000003" /
      // "937008", 2026-12-09 Utilverse 단위 변환). The hero figure stays on one line and shrinks to fit instead; the
      // floor (44 × 0.4 ≈ 18pt, body size) still holds a 30-character value, so nothing is cut in practice. The other
      // densities keep `value.maxLines: null` (values wrap, never truncate).
      fitValue: { minimumFontScale: 0.4 },
    },
  },
  presentations: {
    plain: { background: null, border: null, borderWidth: 0, radius: "md" },
    surface: {
      background: semanticColors.canvas,
      border: semanticColors.border.default,
      borderWidth: stroke.default,
      radius: "md",
    },
  },
  group: {
    gap: spacing.xs,
    minItemWidth: 120,
    // Read-only social/count bars retain one row, with the value before its label.
    bar: { cellPadding: spacing.xs, valueGap: spacing.xxs, iconSize: glyph.sm },
    /**
     * `arrangement="inline"`: counts as one wrapping metadata line ("7 써본 사람 · 5 팔로워", GitHub Mobile's
     * "12 followers · 3 following"; Utilverse profile and mini-app heads drew it by hand, 2026-12-07). Value before
     * label, value strong in the primary ink, label muted. Comfortable values are `body` (a profile head), compact
     * values `label` (a repository head's metadata). With icons the items stand further apart (`iconColumnGap`) so an
     * icon reads as its own count's mark, not the previous one's. `iconSize` 16 sits between `glyph.xs` 14 and
     * `glyph.sm` 20: it matches the 14/20 label line it marks. An item with an action keeps the 44 touch height, and
     * then every item in the line does, so a mixed line keeps one baseline.
     */
    inline: {
      columnGap: spacing.sm,
      iconColumnGap: spacing.md,
      rowGap: spacing.xxs,
      valueGap: spacing.xxs,
      iconGap: spacing.xxs,
      iconSize: 16,
      valueVariant: { compact: "label", comfortable: "body" },
      labelVariant: "label",
      iconColor: semanticColors.content.secondary,
      pressedOpacity: opacity.pressed,
    },
    columns: [1, 2, 3, 4] as const,
  },
  label: {
    color: semanticColors.content.secondary,
    fontWeight: fontWeight.medium,
  },
  value: {
    color: semanticColors.content.primary,
    // The key number keeps the semibold emphasis step (600, 2026-10-17 lighter scale) at the `heading` size.
    // It used to borrow the display heading weight, which was removed with the display tier the same day.
    fontWeight: fontWeight.semibold,
    numericVariant: "tabular",
    maxLines: null,
  },
  affix: {
    color: semanticColors.content.body,
    textVariant: "body",
    fontWeight: fontWeight.medium,
  },
  hint: {
    color: semanticColors.content.secondary,
    textVariant: "caption",
  },
  trend: {
    textVariant: "caption",
    fontWeight: fontWeight.medium,
    gap: spacing.xxs,
    marks: {
      up: "trendUp",
      down: "trendDown",
      flat: "trendFlat",
    },
    tones: {
      neutral: semanticColors.content.secondary,
      success: semanticColors.feedback.success.foreground,
      warning: semanticColors.feedback.warning.foreground,
      danger: semanticColors.content.danger,
    },
  },
} as const satisfies {
  slots: readonly string[];
  defaults: {
    density: StatisticDensity;
    presentation: StatisticPresentation;
    columns: 1 | 2 | 3 | 4;
  };
  density: Record<
    StatisticDensity,
    {
      padding: number;
      gap: number;
      labelVariant: TextVariant;
      valueVariant: TextVariant;
      /** Size above the type scale; only the hero density sets it (`heroNumeric`). */
      valueSize: Readonly<{ fontSize: number; lineHeight: number }> | null;
      affixVariant: TextVariant;
      /** One line that shrinks to fit (no lower than `minimumFontScale`), or `null` to wrap like other values. */
      fitValue: Readonly<{ minimumFontScale: number }> | null;
    }
  >;
  presentations: Record<
    StatisticPresentation,
    {
      background: ColorReference | null;
      border: ColorReference | null;
      borderWidth: number;
      radius: keyof typeof radius;
    }
  >;
  group: {
    gap: number;
    minItemWidth: number;
    bar: { cellPadding: number; valueGap: number; iconSize: number };
    inline: {
      columnGap: number;
      iconColumnGap: number;
      rowGap: number;
      valueGap: number;
      iconGap: number;
      iconSize: number;
      valueVariant: Record<"compact" | "comfortable", TextVariant>;
      labelVariant: TextVariant;
      iconColor: ColorReference;
      pressedOpacity: number;
    };
    columns: readonly (1 | 2 | 3 | 4)[];
  };
  label: { color: ColorReference; fontWeight: FontWeightValue };
  value: {
    color: ColorReference;
    fontWeight: FontWeightValue;
    numericVariant: "tabular";
    maxLines: null;
  };
  affix: { color: ColorReference; textVariant: TextVariant; fontWeight: FontWeightValue };
  hint: { color: ColorReference; textVariant: TextVariant };
  trend: {
    textVariant: TextVariant;
    fontWeight: FontWeightValue;
    gap: number;
    marks: Record<"up" | "down" | "flat", string>;
    tones: Record<"neutral" | "success" | "warning" | "danger", ColorReference>;
  };
};

/**
 * Adjacent action buttons use 8 in both directions. The 2026-10-20 user request tightened
 * horizontal groups to the same spacing as stacked groups; control touch targets remain unchanged.
 */
export const actionGroupRecipe = {
  inlineGap: spacing.xs,
  stackedGap: spacing.xs,
  /**
   * 2027-01-01 user rule: actions listed side by side share one width, and the one that steps back (cancel, back, keep)
   * keeps a visible outline. A narrow text-only cancel beside a wide action looked like a label, not a choice.
   * `minWidth` is where a row gives up and stacks; `stackAtFontScale` is the shared large-text boundary.
   */
  sideBySide: {
    width: "equal",
    dismissTone: "secondary",
    minWidth: 96,
    /** A pair outside an overlay: equal to each other, not stretched across a wide page. */
    maxWidth: 320,
    stackAtFontScale: largeTextThreshold,
  },
} as const;

export const sheetRecipe = {
  slots: ["backdrop", "positioner", "content", "handle", "header", "title", "body", "footer", "close"] as const,
  defaults: { placement: "bottom", size: "auto" },
  /**
   * How tall the sheet opens. `auto` keeps the content-driven height that the
   * recipe already caps with `maxHeightRatio`. The fixed steps exist because
   * consumers otherwise reach for `contentStyle={{ height }}`, which moves a
   * recipe-owned dimension into product code.
   */
  sizes: {
    auto: null,
    // Short explanatory sheets need breathing room without the medium step's
    // empty space (Choose Window primer review, 2026-10-20: two-thirds of medium).
    small: 0.4,
    medium: 0.6,
    large: 0.85,
    full: 1,
  },
  /**
   * `minSize`: the least height a content-sized sheet opens at, apart from the fixed `sizes`. For a body whose height
   * changes while open (search results), so the sheet does not jump. Omitted by default: a sheet is as tall as its content.
   */
  minSizes: { small: 0.4, medium: 0.6, large: 0.85 },
  backdrop: backdrop.modal,
  content: {
    background: semanticColors.canvas,
    /**
     * `surface="elevated"`: the sheet over a canvas-coloured page in a dark theme. Dark themes cannot lift a sheet with
     * a shadow, so a canvas sheet over a black page reads as one black plane (2026-12-07 Utilverse 번뚝 review); iOS
     * paints such sheets in its elevated system background, which is the theme's `surface` role here.
     */
    elevatedBackground: semanticColors.surface.default,
    border: semanticColors.border.default,
    borderWidth: floatingSurfaceContract.borderWidth,
    /** For the canvas-coloured sheet; `elevatedBackground` already stands apart by its fill and takes no line. */
    darkBorderWidth: floatingSurfaceContract.darkBorderWidth,
    radius: "xl",
    shadow: floatingSurfaceContract.shadow,
    /** Caps `size="auto"` only; fixed `sizes` (medium/large/full) are bounded by the safe-area viewport instead. */
    maxHeightRatio: 0.9,
    paddingHorizontal: spacing.lg,
    /** Without a handle. A visible handle's `areaHeight` + `contentGap` takes its place. */
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
  },
  web: { maxWidth: 640 },
  safeArea: {
    edge: "bottom",
    mode: "additive",
    minimumPadding: spacing.sm,
  },
  handle: {
    width: 36,
    height: 4,
    radius: "full",
    // Light, because it only hints: dragging works on the whole sheet (2026-12-23).
    color: semanticColors.border.controlSubtle,
    /**
     * Layout height of the strip at the sheet's top edge, bar centred in it, and the gap below it to the first content.
     * Together 24; the bar, the 44 target and the header gap used to add up to about 40 of empty space. The target
     * keeps `touchHeight` by overlapping the content's edge, not by taking layout.
     */
    areaHeight: 20,
    contentGap: spacing.xxs,
    touchHeight: control.minTouchTarget,
    // Bottom sheets now always offer drag-to-dismiss, so the handle is visible whenever it is allowed.
    visibleByDefault: true,
    showWhen: "swipe-dismiss-enabled",
  },
  header: { minHeight: control.minTouchTarget, gap: spacing.sm },
  // By default no visual `title` region: sheets render the title only as the accessible name (2026-10-17 user decision).
  // The "title" slot stays because the title is still the dialog's name.
  /**
   * `titleVisibility="visible"`: a small start-aligned muted line under the handle, the iOS / GitHub Mobile action-sheet
   * title. Products drew their own centred 18pt titles over left-aligned rows instead (2026-12-07 Utilverse sheets,
   * user: "하단 시트 좀 어색한데"), which read as a page heading over a list that did not line up with it.
   */
  visibleTitle: {
    textVariant: "body",
    color: semanticColors.content.secondary,
    emphasis: "medium" as TextEmphasis,
    paddingBottom: spacing.xs,
  },
  body: {
    color: semanticColors.content.body,
    textVariant: "body",
    gap: spacing.md,
  },
  footer: {
    color: semanticColors.content.body,
    textVariant: "body",
    // Between stacked actions.
    gap: actionGroupRecipe.stackedGap,
    paddingTop: spacing.sm,
    // Actions share the width at every sheet width (`actionGroupRecipe.sideBySide`, 2027-01-01), in the order given:
    // the secondary one first, the primary last.
    button: { size: "large" },
  },
  transition: { spring: overlayMotion.sheet.spring, enter: overlayMotion.sheet.enter, exit: overlayMotion.sheet.exit },
} as const;

export const dialogRecipe = {
  slots: ["backdrop", "positioner", "content", "header", "title", "description", "body", "footer", "close"] as const,
  defaults: { size: "medium", dismissible: true },
  sizes: {
    small: { maxWidth: 320, padding: spacing.lg },
    medium: { maxWidth: 420, padding: spacing.xl },
    large: { maxWidth: 640, padding: spacing.xl },
  },
  backdrop: backdrop.modal,
  content: {
    background: semanticColors.canvas,
    /**
     * `surface="elevated"`, the default of Dialog and AlertDialog since 2027-01-01: on a product's tinted canvas the card
     * took the tint and looked bluish beside its white buttons (Diairy, user decision for every app). Sheet still
     * defaults to the canvas. A canvas card on a black page was one black plane told apart only by its outline (2026-12-07
     * Utilverse 번뚝 review); iOS paints alerts in its elevated system background, which is the theme's `surface`. The
     * fill separates the card, so the elevated dialog draws no outline.
     */
    elevatedBackground: semanticColors.surface.default,
    border: semanticColors.border.default,
    borderWidth: floatingSurfaceContract.borderWidth,
    /** For the canvas-coloured card only, as on Sheet. */
    darkBorderWidth: floatingSurfaceContract.darkBorderWidth,
    radius: "xl",
    gap: spacing.md,
    shadow: floatingSurfaceContract.shadow,
  },
  /** Native drew the title at the body weight; both renderers read this one (2026-12-23). */
  title: { textVariant: "title", fontWeight: typography.title.fontWeight },
  transition: { enter: overlayMotion.dialog.enter, exit: overlayMotion.dialog.exit },
  /**
   * ImmersiveOverlay (Dialog companion, 1.31.0): an edge-to-edge stage with a control bar and no card, scrim or
   * header, for presentations such as a display board (utilverse used a raw RN Modal because Dialog/Sheet always
   * framed their content). The stage is product-drawn; the bar reuses screen spacing so it matches a screen footer.
   */
  immersive: {
    background: semanticColors.canvas,
    controls: { padding: spacing.md, gap: spacing.xs, actionGap: actionGroupRecipe.inlineGap },
    // A presentation is read from across a room: rotation follows the device even when the app is portrait-only.
    orientations: ["portrait", "landscape-left", "landscape-right"],
    statusBarHidden: true,
  },
} as const;

/**
 * Tone is the dialog's reason for interrupting, not its decoration.
 *
 * `attention` and `danger` covered "are you sure?" and "this destroys
 * something", but consumers also stop the user to *explain* an action before
 * running it — an intro before a button that copies content into the account,
 * or a confirmation that something finished. Those were shipping with the
 * attention mark, so a neutral explanation read as a warning (reported by a
 * product team on 2026-09-15). `info` and `success` carry the existing feedback
 * accents so the axis stays one token lookup per renderer.
 */
export type AlertDialogTone = "attention" | "danger" | "info" | "success";

export const alertDialogRecipe = {
  slots: [
    "backdrop",
    "positioner",
    "content",
    "icon",
    "title",
    "description",
    "status",
    "error",
    "actions",
    "cancel",
    "confirm",
  ] as const,
  defaults: { tone: "attention", size: "small" },
  sizes: dialogRecipe.sizes,
  backdrop: dialogRecipe.backdrop,
  content: dialogRecipe.content,
  tones: {
    // A question, not a warning: brand, as Notice's attention.
    attention: {
      icon: semanticColors.feedback.info.foreground,
      iconBackground: semanticColors.feedback.info.background,
      confirm: semanticColors.action.brand.background,
      confirmContent: semanticColors.action.brand.content,
    },
    danger: {
      icon: semanticColors.content.danger,
      iconBackground: semanticColors.feedback.danger.background,
      confirm: semanticColors.action.danger.background,
      confirmContent: semanticColors.action.danger.content,
    },
    // Explanation and completion keep the brand confirm button: the action they
    // introduce is the ordinary one, only the mark and its wash change.
    info: {
      icon: semanticColors.feedback.info.foreground,
      iconBackground: semanticColors.feedback.info.background,
      confirm: semanticColors.action.brand.background,
      confirmContent: semanticColors.action.brand.content,
    },
    success: {
      icon: semanticColors.feedback.success.foreground,
      iconBackground: semanticColors.feedback.success.background,
      confirm: semanticColors.action.brand.background,
      confirmContent: semanticColors.action.brand.content,
    },
  },
  /**
   * 2027-01-01 user decision: the mark says what the question is about before it is read. It stands centred above centred
   * copy on both renderers, on `resolveStatusSurface`. `defaultMarks`: a destructive question always has one; the product
   * replaces it with the action's own glyph (trash, log out) or drops it with `icon={null}`. Other tones show a mark only
   * when given, so an ordinary question is not dressed as a warning.
   */
  icon: { containerSize: 52, glyph: "md", radius: "full", gap: spacing.sm },
  surfaces: { attention: "info", danger: "danger", info: "info", success: "success" },
  defaultMarks: { attention: null, danger: "alert", info: null, success: null },
  align: "center",
  title: {
    color: semanticColors.content.primary,
    textVariant: "title",
    fontWeight: typography.title.fontWeight,
  },
  description: {
    color: semanticColors.content.secondary,
    textVariant: "body",
  },
  error: formSupportContract.error,
  // One row of two equal buttons, [cancel][confirm], on phones too (2027-01-01 user rule; `stackBelow` was 600). Labels wrap
  // to two lines. Large text stacks them: confirm on top, cancel below (reported 2026-09-27).
  actions: {
    gap: actionGroupRecipe.inlineGap,
    stackedGap: actionGroupRecipe.stackedGap,
    stackedOrder: "confirm-first",
    stackBelow: 0,
    minButtonWidth: actionGroupRecipe.sideBySide.minWidth,
  },
  transition: dialogRecipe.transition,
} as const satisfies {
  slots: readonly string[];
  defaults: { tone: AlertDialogTone; size: DialogSize };
  sizes: typeof dialogRecipe.sizes;
  backdrop: typeof dialogRecipe.backdrop;
  content: typeof dialogRecipe.content;
  tones: Record<
    AlertDialogTone,
    {
      icon: ColorReference;
      iconBackground: ColorReference;
      confirm: ColorReference;
      confirmContent: ColorReference;
    }
  >;
  icon: { containerSize: number; glyph: GlyphSize; radius: keyof typeof radius; gap: number };
  surfaces: Record<AlertDialogTone, StatusSurfaceTone>;
  defaultMarks: Record<AlertDialogTone, "alert" | null>;
  align: "center";
  title: { color: ColorReference; textVariant: TextVariant; fontWeight: FontWeightValue };
  description: { color: ColorReference; textVariant: TextVariant };
  error: { color: ColorReference; textVariant: TextVariant };
  actions: {
    gap: number;
    stackedGap: number;
    stackedOrder: "confirm-first";
    stackBelow: number;
    minButtonWidth: number;
  };
  transition: typeof dialogRecipe.transition;
};

export type ToastPlacement =
  | "top"
  | "top-start"
  | "top-end"
  | "bottom"
  | "bottom-start"
  | "bottom-end";
export type ToastTone = "neutral" | "info" | "success" | "warning" | "danger";
export type ToastToneMark =
  | "notifications"
  | "info"
  | "success"
  | "warning"
  | "alert";

// First-line anchor (2026-10-17 user: "기본 토스트 좌우랑 글자 라인이 안맞는데"). The badge box is the one
// line every leading column, first text line and close glyph centre on; the close keeps its 44 touch target but
// overhangs so its glyph, not its hit area, sets the visible inset. Derived here so both renderers read numbers.
const toastBadgeDiameter = 32;
const toastCloseDiameter = control.minTouchTarget;
const toastCloseGlyph = "xs" satisfies GlyphSize;

const toastMaterialColors = {
  background: semanticColors.surface.default,
  border: semanticColors.border.default,
  foreground: semanticColors.content.primary,
  secondary: semanticColors.content.secondary,
  close: semanticColors.content.secondary,
} as const;

export const toastRecipe = {
  slots: [
    "viewport",
    "root",
    "toneMark",
    "icon",
    "media",
    "content",
    "title",
    "description",
    "progress",
    "action",
    "close",
  ] as const,
  // Every product shows its toasts at the top (2027-01-01 user decision).
  defaults: { tone: "neutral", placement: "top", durationMs: 3000 },
  adaptive: { web: "fixed-viewport", native: "safe-area-overlay" },
  viewport: {
    layer: layer.toast,
    gap: spacing.sm,
    inset: spacing.md,
    maxWidth: 420,
    safeAreaMode: "additive",
  },
  /**
   * Several toasts: the newest in front, each older one showing `peek` of its far edge, `scaleStep` smaller. A press
   * opens them into a list; their clocks wait and the list folds again `readingMs` after the last touch.
   */
  stack: { peek: spacing.xs, scaleStep: 0.05, readingMs: 5000 },
  placements: {
    top: { blockEdge: "top", inlineEdge: "center", stackFrom: "top" },
    "top-start": { blockEdge: "top", inlineEdge: "start", stackFrom: "top" },
    "top-end": { blockEdge: "top", inlineEdge: "end", stackFrom: "top" },
    bottom: { blockEdge: "bottom", inlineEdge: "center", stackFrom: "bottom" },
    "bottom-start": { blockEdge: "bottom", inlineEdge: "start", stackFrom: "bottom" },
    "bottom-end": { blockEdge: "bottom", inlineEdge: "end", stackFrom: "bottom" },
  },
  // 1.10.0: tone is carried by a tinted icon badge, not a 2px edge strip — the strip plus a bare glyph read
  // as a grey dot on neutral toasts (BurnTok 2026-09-30 feedback "알림 ui 구려"). `badge` is the badge fill.
  tones: {
    neutral: {
      foreground: semanticColors.content.primary,
      accent: semanticColors.content.secondary,
      badge: semanticColors.surface.sunken,
      mark: "notifications",
    },
    info: {
      foreground: semanticColors.content.primary,
      accent: semanticColors.feedback.info.foreground,
      badge: semanticColors.feedback.info.badgeBackground,
      mark: "info",
    },
    success: {
      foreground: semanticColors.content.primary,
      accent: semanticColors.feedback.success.foreground,
      badge: semanticColors.feedback.success.badgeBackground,
      mark: "success",
    },
    warning: {
      foreground: semanticColors.content.primary,
      accent: semanticColors.feedback.warning.foreground,
      badge: semanticColors.feedback.warning.badgeBackground,
      mark: "warning",
    },
    danger: {
      foreground: semanticColors.content.primary,
      accent: semanticColors.content.danger,
      badge: semanticColors.feedback.danger.badgeBackground,
      mark: "alert",
    },
  },
  // 2026-10-20 approved light/dark notification reference: neutral glass chrome,
  // a quiet hairline and a bare glyph replace the heavy outline and coloured badge.
  material: {
    radius: 24,
    blur: 20,
    opacity: 0.96,
    // Palette roles since 2026-12-23: the fixed greys before them ignored every product theme. Read the resolved colours
    // through `resolveToastMaterial`.
    light: toastMaterialColors,
    dark: toastMaterialColors,
  },
  surface: {
    background: semanticColors.canvas,
    // Legacy semantic references remain available; renderers resolve the theme material above.
    // 1.10.0 softened the shape to lg; 1.20 makes every toast the "panel" (xl) that BurnTok designed for its
    // review status, by user request on 2026-10-10 ("패널이 토스트가 되는거지").
    border: semanticColors.border.default,
    borderWidth: floatingSurfaceContract.borderWidth,
    darkBorderWidth: floatingSurfaceContract.darkBorderWidth,
    radius: "xl",
    // The Card's lift on a light theme (`cardRecipe.lift` through `resolveCardLift`, 2027-01-01); this step is what a
    // profile with its own shadows resolves against.
    shadow: shadow.raised,
    minHeight: layout.rowHeight.singleLine,
    // block sm + anchor 32 + sm = the 56 single-line row; inline md on both edges so the badge's start inset
    // equals the close glyph's end inset (Web had sm/xs/sm/md, Native md on all sides — 2026-10-17 measurement).
    padding: { block: spacing.sm, inline: spacing.md },
    gap: spacing.sm,
    maxWidth: 420,
  },
  // First text line (title, else description) is centred on this box: content insets its first line by
  // (blockSize − first-line line-height) / 2. Multi-line copy grows downward; the lead and close stay beside
  // the first line instead of centring on the whole block. Product media (44) start-aligns to the same top and
  // is not the anchor: centring the title on the media pushed the description below the avatar.
  anchor: { blockSize: toastBadgeDiameter },
  /**
   * @deprecated Toast has no edge stripe: the tinted icon badge (or product media) carries tone. Retired in 1.10.0
   * (width 0); since 1.32.0 neither renderer draws an element for it, so there is nothing for a product to hide
   * (2026-10-18 BurnTok still hid a strip that no longer existed). Kept only so the published recipe shape stays
   * compatible; remove in the next major.
   */
  toneMark: { width: 0, radius: "full" },
  icon: { glyph: "sm", badgeDiameter: toastBadgeDiameter, badgeRadius: "full" },
  // A product media (mascot, avatar) replaces the tone badge in the same leading column. 44 keeps a
  // character legible; it is decorative, so the tone still lives in `data-tone` and the copy.
  media: { size: 44 },
  content: { gap: spacing.xxs },
  title: {
    color: semanticColors.content.primary,
    textVariant: "body",
    fontWeight: rowTitleWeight,
  },
  // Secondary copy so the title leads; body-on-body read as one grey block.
  description: {
    color: semanticColors.content.secondary,
    textVariant: "body",
  },
  // Step dots of a running task: done and current are brand, upcoming is the divider colour; the current
  // label is emphasized. Labels sit beside each dot so the row reads without colour alone (WCAG 1.4.1).
  progress: {
    gap: spacing.sm,
    dotSize: 6,
    currentScale: 1.4,
    doneColor: semanticColors.content.brand,
    upcomingColor: semanticColors.border.default,
    labelColor: semanticColors.content.secondary,
    currentLabelColor: semanticColors.content.primary,
    textVariant: "caption",
  },
  // A brand text button (2026-12-23; it was a tinted pill, a second plate inside the panel). Colour and weight mark it
  // as a control, and the hit area stays 44. It sits under the copy at the start edge, so it has no inline padding of
  // its own and its label lines up with the copy.
  action: {
    color: semanticColors.content.brand,
    background: null,
    radius: "md",
    align: "start",
    textVariant: "body",
    fontWeight: fontWeight.medium,
    minHeight: control.minTouchTarget,
    paddingHorizontal: 0,
  },
  close: {
    color: semanticColors.content.secondary,
    diameter: toastCloseDiameter,
    glyph: toastCloseGlyph,
    // Negative block margin on both sides: the 44 target centres on the anchor line without stretching the row.
    blockOverhang: (toastCloseDiameter - toastBadgeDiameter) / 2,
    // Negative inline-end margin: the glyph box ends at the md padding edge, mirroring the badge's start inset.
    inlineOverhang: (toastCloseDiameter - glyph[toastCloseGlyph]) / 2,
  },
  states: {
    pressedOpacity: opacity.pressed,
    draggedOpacity: opacity.dragged,
    focus: focusIndicatorContract,
  },
  gesture: { dismissThreshold: 50 },
  transition: {
    /** Travel from the edge it is anchored to while fading in. */
    distance: overlayMotion.toast.distance,
    web: { enter: overlayMotion.toast.enter, exit: overlayMotion.toast.exit },
    native: { enter: overlayMotion.toast.enter, exit: overlayMotion.toast.exit },
  },
} as const satisfies {
  slots: readonly string[];
  defaults: { tone: ToastTone; placement: ToastPlacement; durationMs: number };
  adaptive: { web: "fixed-viewport"; native: "safe-area-overlay" };
  viewport: {
    layer: number;
    gap: number;
    inset: number;
    maxWidth: number;
    safeAreaMode: "additive";
  };
  stack: { peek: number; scaleStep: number; readingMs: number };
  placements: Record<
    ToastPlacement,
    {
      blockEdge: "top" | "bottom";
      inlineEdge: "start" | "center" | "end";
      stackFrom: "top" | "bottom";
    }
  >;
  tones: Record<
    ToastTone,
    { foreground: ColorReference; accent: ColorReference; badge: ColorReference; mark: ToastToneMark }
  >;
  material: { radius: number; blur: number; opacity: number } & Record<ResolvedTheme, Record<"background" | "border" | "foreground" | "secondary" | "close", ColorReference>>;
  surface: {
    background: ColorReference;
    border: ColorReference;
    borderWidth: number;
    darkBorderWidth: number;
    radius: keyof typeof radius;
    shadow: typeof shadow.raised;
    minHeight: number;
    padding: { block: number; inline: number };
    gap: number;
    maxWidth: number;
  };
  anchor: { blockSize: number };
  toneMark: { width: number; radius: keyof typeof radius };
  icon: { glyph: GlyphSize; badgeDiameter: number; badgeRadius: keyof typeof radius };
  media: { size: number };
  content: { gap: number };
  title: { color: ColorReference; textVariant: TextVariant; fontWeight: FontWeightValue };
  description: { color: ColorReference; textVariant: TextVariant };
  progress: {
    gap: number;
    dotSize: number;
    currentScale: number;
    doneColor: ColorReference;
    upcomingColor: ColorReference;
    labelColor: ColorReference;
    currentLabelColor: ColorReference;
    textVariant: TextVariant;
  };
  action: {
    color: ColorReference;
    background: ColorReference | null;
    radius: keyof typeof radius;
    align: "start" | "end";
    textVariant: TextVariant;
    fontWeight: FontWeightValue;
    minHeight: number;
    paddingHorizontal: number;
  };
  close: {
    color: ColorReference;
    diameter: number;
    glyph: GlyphSize;
    blockOverhang: number;
    inlineOverhang: number;
  };
  states: {
    pressedOpacity: number;
    draggedOpacity: number;
    focus: typeof focusIndicatorContract;
  };
  gesture: { dismissThreshold: number };
  transition: {
    distance: number;
    web: { enter: typeof overlayMotion.toast.enter; exit: typeof overlayMotion.toast.exit };
    native: { enter: typeof overlayMotion.toast.enter; exit: typeof overlayMotion.toast.exit };
  };
};

/** Toast paint in the active palette. */
export function resolveToastMaterial(
  theme: ResolvedTheme,
  palette: ColorReferencePalette,
): Readonly<Record<"background" | "border" | "foreground" | "secondary" | "close", string>> {
  const colors = toastRecipe.material[theme];
  return {
    background: resolveColorReference(colors.background, palette),
    border: resolveColorReference(colors.border, palette),
    foreground: resolveColorReference(colors.foreground, palette),
    secondary: resolveColorReference(colors.secondary, palette),
    close: resolveColorReference(colors.close, palette),
  };
}

export const tooltipRecipe = {
  slots: ["provider", "trigger", "content", "arrow"] as const,
  defaults: tooltipDescriptorDefaults,
  layer: layer.tooltip,
  surface: {
    ...floatingSurfaceContract,
    background: semanticColors.content.primary,
    border: semanticColors.content.primary,
    radius: "sm" as const,
    padding: spacing.xs,
  },
  content: {
    color: semanticColors.canvas,
    textVariant: "label",
    maxWidth: 280,
  },
  arrow: {
    width: 10,
    height: 5,
    color: semanticColors.content.primary,
    padding: spacing.xs,
  },
  positioning: {
    sideOffset: spacing.xxs,
    collisionPadding: spacing.sm,
  },
  transition: { enter: overlayMotion.tooltip.enter, exit: overlayMotion.tooltip.exit },
} as const;

export const topBarRecipe = {
  slots: [
    "root",
    "leading",
    "title",
    "titleLeading",
    "titleAction",
    "trailing",
    "action",
    "actionLabel",
  ] as const,
  defaults: { centered: true },
  minHeight: control.barHeight,
  sideMinWidth: control.buttonHeight.small,
  paddingHorizontal: spacing.md,
  gap: spacing.xxs,
  largeTextThreshold,
  title: { textVariant: "bodyLarge", color: semanticColors.content.primary, fontWeight: typography.title.fontWeight },
  titleAction: {
    minHeight: control.minTouchTarget,
    minWidth: control.minTouchTarget,
    gap: spacing.xs,
    pressedOpacity: opacity.pressed,
  },
  // 2026-10-21: compact header tools approved after the Today Baseball home trial.
  action: {
    size: "small",
    hitSlop: 0,
    minHeight: control.buttonHeight.small,
    minWidth: control.buttonHeight.small,
    gap: spacing.xxs,
    paddingHorizontal: spacing.xxs,
    pressedOpacity: opacity.pressed,
    disabledOpacity: opacity.disabled,
  },
  actionLabel: {
    textVariant: "caption",
    color: semanticColors.content.primary,
    fontWeight: fontWeight.medium,
  },
  /**
   * `TopBarActionGroup`: two or three icon-only tools in one pill with hairline dividers (Utilverse run screen
   * "more | close", 2026-12-07). The pill is the small control height with no touch expansion, like every header
   * tool since the 2026-10-21 compact-tools approval (`action.hitSlop` 0); each segment is 44 wide so the pill reads
   * as two tools rather than two touching circles. Its paint is a framed canvas pill, not a grey fill: neutral
   * controls use canvas fills with a hairline since the 2026-09-29 canvas-token review, and the same frame stays
   * legible over `surface="transparent"`.
   */
  actionGroup: {
    height: control.buttonHeight.small,
    hitSlop: 0,
    segmentMinWidth: control.minTouchTarget,
    paddingHorizontal: spacing.xxs,
    // A tool with a visible label (a count) pads its own segment so the text does not meet the divider or the edge.
    labeledSegment: { paddingHorizontal: spacing.sm, gap: spacing.xxs, typography: "label" as const },
    radius: "full" as const,
    background: semanticColors.surface.default,
    border: semanticColors.border.default,
    borderWidth: stroke.default,
    content: semanticColors.content.primary,
    glyph: "sm" as const,
    iconStrokeWidth: stroke.strong,
    divider: { color: semanticColors.border.default, width: stroke.default, height: spacing.md },
    pressedBackground: semanticColors.interaction.pressed,
    disabledOpacity: opacity.disabled,
    focus: focusIndicatorContract,
  },
  background: semanticColors.canvas,
} as const;

export const bottomCtaRecipe = {
  slots: ["root", "topAccessory", "description", "secondaryAction", "primaryAction", "bottomAccessory"] as const,
  minHeight: 64,
  // A standalone bar shares ScreenLayout's 16pt content edges. The general 20pt page gutter
  // narrowed the pinned action below the search field (Unairplane simulator review, 2026-10-20).
  paddingHorizontal: spacing.md,
  paddingTop: spacing.sm,
  paddingBottom: spacing.sm,
  gap: spacing.sm,
  // ScreenLayout's reading width includes its two body gutters. Subtract them here because this
  // max width measures the actions themselves; otherwise tablet buttons extend 16pt beyond each body edge.
  contentMaxWidth: layout.readingMaxWidth - spacing.md * 2,
  background: semanticColors.canvas,
  /**
   * What separates the footer from content scrolling under it (2026-12-23): the content fades into the page colour over
   * this height, above the bar and outside its layout. The hairline and upward shadow before it cut a line of text in
   * half wherever the reader stopped. No fade once the end of the content is reached.
   */
  fade: { height: 24 },
  /** Size of the actions the bar draws itself. */
  button: { size: "large" },
  /** Between the actions and `topAccessory` (a consent, a total) or `bottomAccessory` (a quiet link). */
  accessoryGap: spacing.xs,
  // Kept for API compatibility: both draw nothing.
  border: semanticColors.border.default,
  borderWidth: 0,
  shadow: { color: "#000000", opacity: 0, radius: 0, offsetY: 0, elevation: 0 },
} as const;

export const sectionRecipe = {
  slots: ["root", "header", "copy", "title", "description", "action", "content"] as const,
  gap: spacing.sm,
  headerGap: spacing.sm,
  copyGap: spacing.xxs,
  // 18/600 (2027-01-01 user decision, replacing the 16 of 2026-10-25): at a row's own size a section did not read as one.
  title: { textVariant: "title", color: semanticColors.content.primary, fontWeight: typography.title.fontWeight },
  description: { textVariant: "caption", color: semanticColors.content.secondary },
} as const;

export type SegmentedControlSize = keyof typeof segmentedControlRecipe.sizes;
export type SwitchPresentation = "inline" | "row";
export type SwitchSize = keyof typeof switchRecipe.sizes;
export type SelectionControlSize = keyof typeof selectionControlRecipe.sizes;
export type SelectionControlPresentation = keyof typeof selectionControlRecipe.presentations;
export type TabSize = keyof typeof tabsRecipe.sizes;
export type TabsLayout = keyof typeof tabsRecipe.layouts;
export type TabsOverflow = keyof typeof tabsRecipe.overflow;
export type TabsIndicator = keyof typeof tabsRecipe.indicators;
export type SpinnerSize = keyof typeof spinnerRecipe.sizes;
export type SpinnerTone = keyof typeof spinnerRecipe.tones;
export type AvatarSize = keyof typeof avatarRecipe.sizes;
export type AvatarShape = keyof typeof avatarRecipe.shapes;
export type DialogSize = keyof typeof dialogRecipe.sizes;

/**
 * IdentityLink: a member's small avatar and nickname as ONE link to that member's profile (Utilverse MakerLink,
 * 2026-12-07; the portfolio rule of 2026-10-25 says a member's avatar and the nickname beside it open the profile).
 * One target, not an avatar beside a text button: the button's own inline padding left an uneven gap between picture
 * and name. The 22 avatar keeps a label-height line; the vertical hit slop restores the 44 touch target without
 * spacing the line apart. An optional muted suffix ("· 2시간 전") follows outside the link.
 */
export const identityLinkRecipe = {
  avatarSize: 22,
  gap: spacing.xs,
  suffixGap: spacing.xxs,
  name: { textVariant: "label", emphasis: "strong" },
  suffix: { textVariant: "label", color: semanticColors.content.secondary, separator: "·" },
  hitSlopBlock: spacing.sm,
  pressedOpacity: opacity.pressed,
} as const satisfies {
  avatarSize: number;
  gap: number;
  suffixGap: number;
  name: { textVariant: TextVariant; emphasis: "strong" };
  suffix: { textVariant: TextVariant; color: ColorReference; separator: string };
  hitSlopBlock: number;
  pressedOpacity: number;
};

/**
 * QuickActions: two to four peer actions on an item page as one equal-width row of tiles, each its glyph over its
 * word (GitHub Mobile Star · Fork · Watch; Utilverse 좋아요 · 리믹스 · 홈에 추가 · 공유하기, 2026-12-07). Glyph over word
 * because four words beside their glyphs do not fit a phone width. The tile is the theme `surface` with the medium
 * corner and keeps the 44 touch height through its padding, not a larger type step; the glyph is the 16 inline size.
 * A selected tile (a given like, an added item) is told by the product's glyph and the accessible selected state, not
 * by a second fill.
 */
export const quickActionsRecipe = {
  minItems: 2,
  maxItems: 4,
  gap: spacing.xs,
  tile: {
    minHeight: control.minTouchTarget,
    gap: spacing.xxs,
    paddingBlock: spacing.xs,
    paddingInline: spacing.xxs,
    radius: "md",
    background: semanticColors.surface.default,
    /**
     * The hairline a tile draws when its fill is the same colour as its ground (`cardEdge`): inside a raised overlay
     * (Sheet or Dialog `surface="elevated"`), which paints the same `surface`, or on a canvas whose `bg` is `surface`.
     * It replaces a grey fill, as `listRecipe` filled cards do (2026-12-08 portfolio rule "회색 채움을 배경색으로 쓰지 않는다";
     * Utilverse 미니앱 더보기 sheet, C11·C13; white canvas 2026-12-09).
     */
    edge: semanticColors.border.default,
    pressedOpacity: opacity.pressed,
    disabledOpacity: opacity.disabled,
  },
  icon: { size: 16, strokeWidth: stroke.strong, color: semanticColors.content.primary },
  label: { textVariant: "label", emphasis: "medium", lines: 1 },
} as const satisfies {
  minItems: number;
  maxItems: number;
  gap: number;
  tile: {
    minHeight: number;
    gap: number;
    paddingBlock: number;
    paddingInline: number;
    radius: keyof typeof radius;
    background: ColorReference;
    edge: ColorReference;
    pressedOpacity: number;
    disabledOpacity: number;
  };
  icon: { size: number; strokeWidth: number; color: ColorReference };
  label: { textVariant: TextVariant; emphasis: "medium"; lines: 1 };
};

/**
 * ItemSummary: the head of an item page in the repository layout (GitHub Mobile repo head; Utilverse 미니앱 정보,
 * 2026-12-07): a 56 artwork tile, then beside it the owner's IdentityLink over the item title (the page's one `title`
 * step, two lines) with an optional badge, then under the row a muted one-line description, the origin link
 * ("forked from") and an inline statistic line. The tile is a repository avatar, not a hero, so it stays 56.
 */
export const itemSummaryRecipe = {
  artworkSize: 56,
  gap: spacing.sm,
  headGap: spacing.md,
  titleBlockGap: spacing.xxs,
  titleGap: spacing.xs,
  title: { textVariant: "title", emphasis: "strong", lines: 2 },
  description: { textVariant: "body", color: semanticColors.content.secondary },
  // The origin line is a quiet link: muted, label-sized, its 44 target from block slop (hitSlop = spacing.sm).
  origin: { iconSize: 16, gap: spacing.xxs, textVariant: "label", hitSlopBlock: spacing.sm, pressedOpacity: opacity.pressed },
} as const satisfies {
  artworkSize: number;
  gap: number;
  headGap: number;
  titleBlockGap: number;
  titleGap: number;
  title: { textVariant: TextVariant; emphasis: "strong"; lines: number };
  description: { textVariant: TextVariant; color: ColorReference };
  origin: { iconSize: number; gap: number; textVariant: TextVariant; hitSlopBlock: number; pressedOpacity: number };
};
