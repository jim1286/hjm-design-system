import { fixedColor } from "./color-references.js";
import { control, fontWeight, shadow, spacing, stroke } from "./foundations.js";
import { semanticColors } from "./semantic-colors.js";

/**
 * The white thumb of Switch and Slider (2026-12-23): no outline, one light shadow, the same in both themes. The 3:1
 * needed to find the control comes from the track beside it, not from a line around the thumb.
 */
export const thumbContract = {
  background: fixedColor("#ffffff"),
  borderWidth: 0,
  shadow: { color: "#000000", opacity: 0.2, radius: 3, offsetY: 1, elevation: 2 },
} as const;

/** Internal visual fragments keep future recipes from inventing new chrome. */
export const focusIndicatorContract = {
  color: semanticColors.border.focus,
  width: stroke.focus,
  offset: 2,
} as const;

export const fieldFrameContract = {
  // The theme's `surface`, as fieldRecipe.variants (2026-12-09 "입력창 안쪽은 흰색이 기본이다"). This stayed on the canvas when
  // that rule landed, so Select, DatePicker, NumberField and the others took a tinted page's colour beside a white TextField.
  background: semanticColors.surface.default,
  border: semanticColors.border.control,
  focusBorder: semanticColors.border.focus,
  invalidBorder: semanticColors.border.danger,
  radius: "md" as const,
  borderWidth: stroke.default,
  minHeight: control.fieldHeight,
  paddingHorizontal: spacing.md,
} as const;

export const formSupportContract = {
  label: {
    color: semanticColors.content.body,
    textVariant: "body" as const,
    fontWeight: fontWeight.medium,
  },
  hint: { color: semanticColors.content.secondary, textVariant: "label" as const },
  error: { color: semanticColors.content.danger, textVariant: "label" as const },
  gap: spacing.xs,
} as const;

export const floatingSurfaceContract = {
  background: semanticColors.canvas,
  border: semanticColors.border.default,
  // One shadow and no line (2026-12-23); drawing both gave every popup two outlines. `darkBorderWidth` is the line where
  // no shadow shows: a dark theme or a profile without shadows (`resolveSurfaceEdge`).
  borderWidth: 0,
  darkBorderWidth: stroke.default,
  radius: "lg" as const,
  shadow: shadow.floating,
  padding: spacing.xs,
} as const;

/**
 * How a row draws a selection, defined once by meaning (2026-12-08 user approval of the selection-treatment design).
 * Colours already had one home (`semanticColors.selection`), but each recipe, stylesheet and renderer picked its own
 * picture — fill, border or check — so the same meaning looked different per component and per platform (Web Menu
 * filled + bold, Native Menu filled + check; Web Sidebar's current page drew the keyboard-position ring).
 *
 * - `chosen`: the value the user picked and the product keeps (Select/Combobox/Menu option, ChoiceRow, ListRow). Only a
 *   mark: no fill, no border, no weight or colour change — a weight change rewraps the label. A popup or single choice
 *   shows the trailing check; an always-visible multi-select panel with select-all/mixed (TransferList, DataTable check
 *   column, Agreement) shows the `selectionControlRecipe` box instead, which already is the mark. Rows of a selectable
 *   set keep the mark's box while unchosen so choosing never moves trailing content.
 * - `current`: what the screen or detail pane shows now, or the row held as the working target (Tree node, selectable
 *   Timeline record, DataTable row, Sidebar item). Borderless fill plus one weight step on the main label (500 → 600):
 *   the fill alone is ≈1.1:1 against the canvas, so the weight is the non-colour cue (WCAG 1.4.1).
 * - `active`: the temporary keyboard position — Enter would run it (active descendant, roving focus, pointer hover
 *   inside a popup). Brand 1px inset ring. Web draws the ring alone, over whatever face the row lies on (2026-12-24);
 *   `background` is Native's press fill, which has no ring. DOM focus stays `focusIndicatorContract` (2px outer outline).
 */
export const selectionTreatmentContract = {
  chosen: {
    // Same five values as the ListRow check of 2026-12-08 (listRowRecipe.selectionMark points here).
    mark: { icon: "check", glyph: "sm", weight: "strong", color: semanticColors.content.brand, gap: spacing.xs },
    // The persistent multi-select mark is the selectionControlRecipe box (the Checkbox's); that recipe owns its values.
    multipleMark: "selectionControl",
    reserveBox: true,
  },
  current: {
    background: semanticColors.selection.background,
    content: semanticColors.selection.content,
    labelFontWeight: fontWeight.semibold,
    // No border. The fill takes the row's own radius; a full-width row that reaches its container's edge (table row)
    // has none and the rounded container clips it.
  },
  active: {
    background: semanticColors.canvas,
    ring: { color: semanticColors.border.focus, width: stroke.default, inset: true },
  },
} as const;

export type SelectionTreatmentKind = keyof typeof selectionTreatmentContract;

export const collectionItemContract = {
  minHeight: 44,
  paddingHorizontal: spacing.sm,
  gap: spacing.sm,
  radius: "md" as const,
  label: { color: semanticColors.content.body, textVariant: "body" as const },
  description: {
    color: semanticColors.content.secondary,
    textVariant: "label" as const,
  },
  // The three state keys keep their names (public recipe types) and point at the shared treatment.
  highlightedBackground: selectionTreatmentContract.active.background,
  focus: focusIndicatorContract,
  selectedBackground: selectionTreatmentContract.current.background,
  // The chosen check colour: `content.brand` since 2026-12-08 (was `selection.content`, which Native ignored).
  selectedIndicator: selectionTreatmentContract.chosen.mark.color,
  danger: semanticColors.content.danger,
} as const;
