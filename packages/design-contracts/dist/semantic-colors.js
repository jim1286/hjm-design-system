import { stateLayer } from "./foundations.js";
import { accentTint } from "./colors.js";
import { accentColor, statusSurface, themeColor } from "./color-references.js";
/** Outline of a secondary control: the control outline at half strength, so only the main action reads strong. */
export const quietBorder = { color: themeColor("borderControl"), opacity: 0.5 };
/**
 * Stable role aliases above the legacy ThemeColors key set. New recipes should
 * prefer these roles so the underlying theme shape can evolve independently.
 */
export const semanticColors = {
    canvas: themeColor("bg"),
    surface: {
        default: themeColor("surface"),
        sunken: themeColor("surfaceAlt"),
        raised: themeColor("bg"),
        brand: themeColor("surfaceAccent"),
        // Opaque neutral status plates are surfaces, independent of notice severity.
        statusNeutral: themeColor("neutralFill"),
        statusStrong: themeColor("strongFill"),
        /**
         * Loading placeholder fill (Skeleton, ListRow `loading`). A translucent text tint instead of an opaque
         * neutral: it darkens/lightens whatever it sits on, so it stays visible on canvas, Card surfaces and
         * profile palettes whose `surfaceAlt` is as light as `bg` (2026-10-17 Skeleton review, skeleton.md 근거).
         */
        placeholder: themeColor("text", 0.12),
    },
    // 2027-01-01 user decision: what is chosen carries a pale brand tint with brand ink. The neutral grey of 2026-10-23
    // looked switched off beside white surfaces. Primary actions keep the solid brand fill, so the two stay apart. Chips and
    // pills own their plates (`chipRecipe.states`): tinted at rest, solid when chosen, by the later decision of the same day.
    selection: {
        background: themeColor("surfaceSelected"),
        content: themeColor("contentBrand"),
        border: themeColor("contentBrand", 0.35),
    },
    content: {
        primary: themeColor("text"),
        body: themeColor("textBody"),
        secondary: themeColor("textMuted"),
        tertiary: themeColor("textSub"),
        decorative: themeColor("textWeak"),
        brand: themeColor("contentBrand"),
        danger: themeColor("danger"),
        inverse: themeColor("onPrimary"),
        // Status fills are independent of a product's primary button contrast pair.
        statusInverse: themeColor("onStatusFill"),
    },
    border: {
        /** No visible line, but the frame keeps its width, so nothing moves and forced-colors can still draw it. */
        none: themeColor("border", 0),
        subtle: themeColor("border", 0.7),
        default: themeColor("border"),
        /** Resting outline of an interactive control. */
        control: themeColor("borderControl"),
        /** `quietBorder` as one reference: secondary controls and the outlined Avatar frame (2026-10-25 번뚝 1px line made the default). */
        controlSubtle: themeColor("borderControl", quietBorder.opacity),
        strong: themeColor("textWeak"),
        focus: themeColor("contentBrand"),
        danger: themeColor("danger"),
    },
    action: {
        brand: {
            background: themeColor("primary"),
            content: themeColor("onPrimary"),
        },
        neutral: {
            background: themeColor("bg"),
            content: themeColor("text"),
            // A control outline is a border role. `textSub` made a resting neutral
            // action read heavier than the selected control beside it, and the full
            // control outline still read as strong as the main action (2026-12-23).
            border: themeColor("borderControl", quietBorder.opacity),
        },
        danger: {
            background: themeColor("dangerFill"),
            content: themeColor("onDanger"),
        },
    },
    // Grounds are owned hues, not a tenth of the dark ink, which came out as mud (2027-01-01, status-surface.ts).
    feedback: {
        info: {
            foreground: accentColor("info"),
            background: statusSurface("info"),
            badgeBackground: statusSurface("info"),
            border: accentColor("info", accentTint.border),
        },
        success: {
            foreground: accentColor("success"),
            background: statusSurface("success"),
            badgeBackground: statusSurface("success"),
            border: accentColor("success", accentTint.border),
        },
        warning: {
            foreground: accentColor("warning"),
            background: statusSurface("warning"),
            badgeBackground: statusSurface("warning"),
            border: accentColor("warning", accentTint.border),
        },
        attention: {
            foreground: accentColor("attention"),
            background: statusSurface("attention"),
            badgeBackground: statusSurface("attention"),
            border: accentColor("attention", accentTint.border),
        },
        danger: {
            foreground: themeColor("danger"),
            background: statusSurface("danger"),
            badgeBackground: statusSurface("danger"),
            border: themeColor("danger", accentTint.border),
        },
    },
    interaction: {
        hover: themeColor("text", stateLayer.hover),
        focus: themeColor("contentBrand", stateLayer.focus),
        pressed: themeColor("text", stateLayer.pressed),
        selected: themeColor("surfaceSelected"),
        /**
         * Lower edge of a raised object, composited over its own fill so one shade
         * darkens any brand color (BottomNavigation raised tile, Spint 2026-10-13).
         */
        depth: themeColor("text", 0.45),
    },
};
//# sourceMappingURL=semantic-colors.js.map