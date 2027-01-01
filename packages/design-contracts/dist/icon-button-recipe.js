import { resolveColorReference, } from "./color-references.js";
import { glyph, opacity, radius, stroke, validateElevationStep, control, } from "./foundations.js";
import { semanticColors } from "./semantic-colors.js";
import { counterBadgeRecipe } from "./counter-badge-recipe.js";
export const iconButtonEdges = ["start", "end", "both"];
export const iconButtonRecipe = {
    slots: ["root", "icon", "spinner"],
    /** A circle beside capsule buttons (2027-01-01). Themes with tighter corners keep `rounded` (`resolveDefaultIconButtonShape`). */
    defaults: { tone: "ghost", size: "medium", shape: "circle" },
    tones: {
        primary: {
            background: semanticColors.action.brand.background,
            content: semanticColors.action.brand.content,
            border: null,
        },
        secondary: {
            // Same fill as Button `secondary`: the two sit side by side, and `bg` differs from `surface` in dark themes.
            background: semanticColors.surface.default,
            content: semanticColors.action.neutral.content,
            border: semanticColors.action.neutral.border,
        },
        // `secondary` with the card hairline instead of the control outline: a frame for a control whose glyph already
        // names it (the round screen exit, 2026-12-09 "옅게 바꿔줘"), so the ring only separates and stays as light as a
        // card edge. Not for actions that need their boundary to be seen.
        outline: {
            background: semanticColors.action.neutral.background,
            content: semanticColors.action.neutral.content,
            border: semanticColors.border.default,
        },
        ghost: {
            background: null,
            content: semanticColors.content.secondary,
            border: null,
        },
        danger: {
            background: semanticColors.action.danger.background,
            content: semanticColors.action.danger.content,
            border: null,
        },
    },
    sizes: {
        small: { diameter: 36, hitSlop: 4, glyph: "sm" },
        medium: { diameter: 44, hitSlop: 0, glyph: "md" },
        large: { diameter: control.buttonHeight.large, hitSlop: 0, glyph: "lg" },
    },
    shapes: { rounded: "md", circle: "full" },
    /**
     * Edge alignment (2026-10-17 measured audit): a ghost IconButton at a row/header edge overhangs that edge by
     * (visible diameter − glyph slot) / 2, so the glyph slot lines up with the container inset like text does while
     * the hit area stays whole. Only `ghost` overhangs — filled and outlined tones show their frame, and the frame is
     * what aligns. Renderers read `resolveIconButtonEdgeOverhang` so a raised visible diameter (minimumVisualTarget)
     * moves the glyph slot by the same amount on Web and Native.
     */
    edge: { tones: ["ghost"] },
    /**
     * `elevation` (2026-10-23) lifts a floating control (Burntok Dock's center action) with a shadow token. Only filled
     * tones can carry it: a ghost button has no frame for the shadow to belong to (Android draws none without a fill).
     */
    elevation: { default: "none", tones: ["primary", "secondary", "outline", "danger"] },
    /**
     * Count badge on an IconButton (NotificationBell). 2026-10-23 web check: a medium badge at the button's top-end
     * corner (top 0, end 0) covered 82% of BurnTok's 18px heart in a small (36) bell. The badge is now the compact
     * `small` floating plate, kept on the button's end edge (it never sticks out past an `edge`-aligned inset) and
     * raised so only its `glyphOverlap` ring (the canvas-colored floating border) reaches into the glyph slot.
     * Wider counts grow toward the start along the top, not down over the glyph. See `resolveIconButtonBadgeOffset`.
     */
    badge: { size: "small", variant: "floating", glyphOverlap: stroke.strong, inlineEnd: 0 },
    states: {
        // 2026-10-28: the selected flower gained an unwanted surrounding plate. Selection keeps the tone's
        // background/border; only foreground or the product's filled glyph conveys the persistent state.
        selected: { content: semanticColors.selection.content },
        pressedOpacity: opacity.pressed,
        disabledOpacity: opacity.disabled,
    },
};
/** Shape of an IconButton nobody gave a shape, by the same rule as Button's. */
export function resolveDefaultIconButtonShape(radii = radius) {
    return radii.md < radius.md ? "rounded" : iconButtonRecipe.defaults.shape;
}
/** Resolve one recipe tone for non-CSS renderers without a second tone table. */
export function resolveIconButtonPresentation(tone, palette, selected = false) {
    const contract = iconButtonRecipe.tones[tone];
    // Filled tones keep inverse content so selecting never loses contrast against their retained fill.
    const content = selected && tone !== "primary" && tone !== "danger"
        ? iconButtonRecipe.states.selected.content : contract.content;
    return {
        background: contract.background === null
            ? null
            : resolveColorReference(contract.background, palette),
        content: resolveColorReference(content, palette),
        border: contract.border === null
            ? null
            : resolveColorReference(contract.border, palette),
    };
}
/**
 * Negative margin a ghost IconButton applies on its `edge` side(s): (visible diameter − glyph slot) / 2, e.g. 10 for
 * medium (44 − 24). 0 for tones that draw a frame. `visibleDiameter` is the rendered size after the Provider's
 * minimumVisualTarget axis (`visibleControlHeight`), so the overhang tracks what is actually drawn.
 */
export function resolveIconButtonEdgeOverhang(tone, size, visibleDiameter = iconButtonRecipe.sizes[size].diameter) {
    if (!iconButtonRecipe.edge.tones.includes(tone))
        return 0;
    return Math.max(0, (visibleDiameter - glyph[iconButtonRecipe.sizes[size].glyph]) / 2);
}
/**
 * Where an IconButton's count badge sits, measured from the button's top-end corner (logical: `inlineEnd` mirrors in
 * RTL). The badge's block-end lands `badge.glyphOverlap` inside the glyph slot's top edge: blockStart = slot inset +
 * overlap − badge height, e.g. −6 for small (36 − 20 slot, 16 badge). `visibleDiameter` is the rendered size after the
 * Provider's minimumVisualTarget axis, so the badge follows the glyph slot when the button grows (Web and Native).
 */
export function resolveIconButtonBadgeOffset(size, visibleDiameter = iconButtonRecipe.sizes[size].diameter) {
    const { badge } = iconButtonRecipe;
    const slotInset = Math.max(0, (visibleDiameter - glyph[iconButtonRecipe.sizes[size].glyph]) / 2);
    return {
        blockStart: slotInset + badge.glyphOverlap - counterBadgeRecipe.sizes[badge.size].height,
        inlineEnd: badge.inlineEnd,
    };
}
/**
 * Where an unread dot (NotificationBell `indicator="dot"`) sits: on the glyph slot's top-end corner, inside the
 * glyph box, so it reads as part of the icon rather than a floating count (2026-12-07 Utilverse 메시지 bell).
 */
export function resolveIconButtonDotOffset(size, visibleDiameter = iconButtonRecipe.sizes[size].diameter) {
    const slotInset = Math.max(0, (visibleDiameter - glyph[iconButtonRecipe.sizes[size].glyph]) / 2);
    return { blockStart: slotInset, inlineEnd: slotInset };
}
/** Throws for an unknown step or an elevated ghost IconButton (iconButtonRecipe.elevation). */
export function validateIconButtonElevation(elevation, tone) {
    validateElevationStep(elevation, "IconButton");
    if (elevation !== "none" && !iconButtonRecipe.elevation.tones.includes(tone)) {
        throw new TypeError(`IconButton elevation needs a filled tone, not ${tone}`);
    }
}
//# sourceMappingURL=icon-button-recipe.js.map