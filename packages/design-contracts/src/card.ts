import type { ResolvedTheme, ThemeColors } from "./colors.js";
import { control, glyph, radius, shadow, spacing, type PressScale, type TextVariant } from "./foundations.js";
import {
  buttonRecipe,
  type SurfacePadding,
  type SurfaceTone,
} from "./base-recipes.js";

export type CardHeadingLevel = 2 | 3 | 4;
/** `large`: title and description one type step up (cardRecipe.textSizes), as ListRow's. */
export type CardTextSize = "regular" | "large";

/**
 * Shared Card anatomy. Renderers own their host nodes (`article` on Web,
 * `View` on Native), while these slots and defaults stay identical.
 */
export const cardRecipe = {
  slots: [
    "root",
    "media",
    "backgroundMedia",
    "backgroundInteraction",
    "mediaBadges",
    "badges",
    "mediaAction",
    "body",
    "header",
    "leading",
    "title",
    "description",
    "content",
    "actions",
  ] as const,
  defaults: {
    // A shadow, no line (2026-12-31 user decision). The outlined card of 2026-12-23 read as an empty frame on a white page.
    // The doubled line and shadow it was meant to end is gone anyway: `raised` draws a line only where its shadow cannot be seen.
    tone: "raised",
    selected: false,
    bordered: true,
    headingLevel: 3,
    badgesAlign: "start",
    badgesPlacement: "body",
    padding: "md",
    textSize: "regular",
  },
  selectedTone: "selected",
  /** 20: one step rounder than the controls inside it (2027-01-01). A share of the token, so square themes stay square. */
  corner: { token: "lg", share: 20 / 16 },
  /**
   * The card's own lift (2027-01-01 user decision): wide, faint and in the brand colour, so a white card reads on a white
   * page without the dirty edge a black shadow leaves. `native` is the single layer iOS and Android can draw.
   * A profile that sets its own raised shadow keeps it (`resolveCardLift`).
   */
  lift: {
    color: "primary",
    layers: [{ offsetY: 8, blur: 24, opacity: 0.1 }, { offsetY: 1, blur: 3, opacity: 0.06 }],
    native: { offsetY: 6, radius: 12, opacity: 0.12, elevation: 3 },
    /** No shadow shows on a dark page: the card is the lighter `surface` plate there, without a line. */
    darkBackground: "surface",
  },
  // BurnTok's compact 3-column picker (2026-10-10) needs the whole card to activate.
  // Reuse control state opacity instead of a product Pressable with a second visual contract.
  interaction: { disabledOpacity: buttonRecipe.opacity.disabled, pressedOpacity: buttonRecipe.opacity.pressed, pressScale: "surface" },
  // A playable cover is one target beside independent creator/comment actions (BurnTok screen migration).
  mediaAction: { inset: spacing.sm, diameter: control.minTouchTarget, iconSize: glyph.sm },
  // Decorative artwork needs fixed contrast independent of brand onPrimary (which can be dark).
  // A 60% black scrim keeps white card text readable even over a white source image.
  backgroundMedia: { scrim: "rgba(0, 0, 0, 0.6)", foreground: "#ffffff" },
  // Diairy NEW labels must not add a body row or change collection-card height.
  cornerBadge: { inset: spacing.xs, rotation: 12 },
  quotation: { gap: spacing.xs, markSize: glyph.md },
  body: {
    padding: spacing.md,
    gap: spacing.xs,
  },
  header: {
    gap: spacing.sm,
    // Short copy and independent commands share one vertical center (BurnTok profile, 2026-10-20).
    alignItems: "center",
  },
  // Card titles stay below page titles in dense content flows (BurnTok review, 2026-10-25).
  title: {
    variant: "bodyLarge",
    tone: "primary",
    emphasis: "medium",
  },
  description: {
    variant: "body",
    tone: "muted",
    emphasis: "regular",
  },
  /**
   * `textSize`: `regular` is the `title` / `description` variants above, `large` one step up each. A Utilverse "글씨 크게"
   * raised every Text but the card titles, the names people read, because only this recipe set them (2026-12-23).
   */
  textSizes: {
    regular: { title: "bodyLarge", description: "body" },
    large: { title: "title", description: "bodyLarge" },
  },
  actions: {
    // Button groups share the 8px actionGroupRecipe contract in both renderers (2026-10-21 audit).
    gap: spacing.xs,
    // The insets of a card without padding. Any other `padding` applies to the actions too: these fixed 16 put the
    // buttons of a `padding="sm"` card 4 past its body (2026-12-23 layout review).
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
  },
} as const satisfies {
  slots: readonly [
    "root",
    "media",
    "backgroundMedia",
    "backgroundInteraction",
    "mediaBadges",
    "badges",
    "mediaAction",
    "body",
    "header",
    "leading",
    "title",
    "description",
    "content",
    "actions",
  ];
  defaults: {
    tone: SurfaceTone;
    selected: boolean;
    bordered: boolean;
    headingLevel: CardHeadingLevel;
    badgesAlign: "start" | "center";
    badgesPlacement: "body" | "corner";
    padding: SurfacePadding;
    textSize: CardTextSize;
  };
  selectedTone: SurfaceTone;
  corner: { token: keyof typeof radius; share: number };
  lift: {
    color: keyof ThemeColors;
    layers: readonly { offsetY: number; blur: number; opacity: number }[];
    native: { offsetY: number; radius: number; opacity: number; elevation: number };
    darkBackground: keyof ThemeColors;
  };
  interaction: { disabledOpacity: number; pressedOpacity: number; pressScale: PressScale };
  mediaAction: { inset: number; diameter: number; iconSize: number };
  backgroundMedia: { scrim: string; foreground: string };
  cornerBadge: { inset: number; rotation: number };
  quotation: { gap: number; markSize: number };
  body: { padding: number; gap: number };
  header: { gap: number; alignItems: "center" };
  title: {
    variant: "bodyLarge";
    tone: "primary";
    emphasis: "medium";
  };
  description: {
    variant: "body";
    tone: "muted";
    emphasis: "regular";
  };
  textSizes: Record<CardTextSize, Record<"title" | "description", TextVariant>>;
  actions: { gap: number; paddingHorizontal: number; paddingBottom: number };
};

export function resolveCardRadius(radii: Readonly<Record<keyof typeof radius, number>> = radius): number {
  return Math.round(radii[cardRecipe.corner.token] * cardRecipe.corner.share);
}

type RaisedShadow = Readonly<{ color: string; opacity: number; radius: number; offsetY: number }>;

/**
 * How a raised card leaves the page. `own`: the profile draws its own raised shadow, which the card keeps with the usual
 * edge rule. `shadow`: the brand lift on a light theme. `plate`: the lighter fill on a dark one. `line`: the plate would
 * not show, because the card lies on a raised overlay or the theme's two grounds are one colour.
 */
export function resolveCardLift({ raised = shadow.raised, theme, palette, onRaisedGround = false }: Readonly<{
  raised?: RaisedShadow;
  theme: ResolvedTheme;
  palette: Readonly<ThemeColors>;
  onRaisedGround?: boolean;
}>): "own" | "shadow" | "plate" | "line" {
  const base = shadow.raised;
  if (raised.color !== base.color || raised.opacity !== base.opacity || raised.radius !== base.radius || raised.offsetY !== base.offsetY) return "own";
  if (theme === "light") return "shadow";
  return onRaisedGround || palette.bg.toLowerCase() === palette[cardRecipe.lift.darkBackground].toLowerCase() ? "line" : "plate";
}
