import { resolveColorReference, } from "./color-references.js";
import { resolvePaletteTheme } from "./palette-contrast.js";
import { semanticColors } from "./semantic-colors.js";
import { resolveStatusSurface } from "./status-surface.js";
import { fontWeight, spacing, stroke } from "./foundations.js";
export const tagDefaults = {
    tone: "neutral",
    // A soft plate with small corners (2027-01-01 user decision, replacing the 2026-10-29 outline capsule): the capsule was
    // the Chip's picture, so metadata looked pressable. `outline` and `strong` stay available.
    variant: "default",
};
function assertCopy(value, field) {
    if (value.trim().length === 0) {
        throw new TypeError(`Tag ${field} must not be empty`);
    }
}
const supportedTones = [
    "neutral",
    "info",
    "success",
    "attention",
    "brand",
];
export function validateTagDescriptor(descriptor) {
    assertCopy(descriptor.label, "label");
    if (descriptor.variant !== undefined && !["default", "outline", "strong"].includes(descriptor.variant)) {
        throw new TypeError(`Unsupported Tag variant: ${String(descriptor.variant)}`);
    }
    if (descriptor.tone !== undefined &&
        !supportedTones.includes(descriptor.tone)) {
        throw new TypeError(`Unsupported Tag tone: ${String(descriptor.tone)}`);
    }
}
export function resolveTagDescriptor(descriptor) {
    validateTagDescriptor(descriptor);
    return {
        label: descriptor.label,
        tone: descriptor.tone ?? tagDefaults.tone,
        variant: descriptor.variant ?? tagDefaults.variant,
    };
}
/** Static metadata has no focus or press contract, including the outline capsule. */
export const tagRecipe = {
    slots: ["root", "label"],
    defaults: tagDefaults,
    /** Ground of the default variant (`resolveStatusSurface`); `tones.*.background` and `border` serve the lined variants and hints. */
    surfaces: { neutral: "info", brand: "info", info: "info", success: "success", attention: "attention" },
    tones: {
        // Same as badgeRecipe: a canvas plate without a border vanished on the canvas (2026-10-17 review E3).
        neutral: {
            background: semanticColors.canvas,
            content: semanticColors.content.secondary,
            border: semanticColors.border.default,
        },
        brand: {
            background: semanticColors.canvas,
            content: semanticColors.content.brand,
            border: semanticColors.border.default,
        },
        info: {
            background: semanticColors.canvas,
            content: semanticColors.feedback.info.foreground,
            border: semanticColors.feedback.info.border,
        },
        success: {
            background: semanticColors.feedback.success.badgeBackground,
            content: semanticColors.feedback.success.foreground,
            border: semanticColors.feedback.success.border,
        },
        attention: {
            background: semanticColors.feedback.attention.badgeBackground,
            content: semanticColors.feedback.attention.foreground,
            border: semanticColors.feedback.attention.border,
        },
    },
    size: {
        // Static metadata still participates in Dynamic Type. A fixed 20px frame
        // clips the label at accessibility sizes; minHeight preserves the compact
        // base shape while allowing the intrinsic line box to grow.
        minHeight: 24,
        paddingHorizontal: spacing.xs,
        gap: spacing.xxs,
        textVariant: "caption",
        fontWeight: fontWeight.medium,
    },
    // Profile fact rails need breathing room without a colored plate (2026-10-29 approved preview).
    outline: {
        minHeight: 32,
        paddingHorizontal: 10,
        paddingVertical: 6,
        radius: "full",
        fontWeight: fontWeight.regular,
        background: "transparent",
        content: semanticColors.content.primary,
    },
    /** Same capsule geometry as `outline` on the canvas plate; border and text carry the tone at full strength. */
    strong: {
        background: semanticColors.canvas,
        tones: {
            neutral: { content: semanticColors.content.primary, border: semanticColors.border.control },
            brand: { content: semanticColors.content.brand, border: semanticColors.content.brand },
            info: { content: semanticColors.feedback.info.foreground, border: semanticColors.feedback.info.foreground },
            success: { content: semanticColors.feedback.success.foreground, border: semanticColors.feedback.success.foreground },
            attention: { content: semanticColors.feedback.attention.foreground, border: semanticColors.feedback.attention.foreground },
        },
    },
    radius: "sm",
    borderWidth: stroke.default,
};
/** Resolve the same Tag recipe for non-CSS renderers. */
export function resolveTagPresentation(tone, palette, variant = tagDefaults.variant, 
/** Read from the palette when omitted, so callers from before the soft ground stay right in both themes. */
theme = resolvePaletteTheme(palette.theme)) {
    const contract = tagRecipe.tones[tone];
    if (variant === "strong") {
        const strong = tagRecipe.strong.tones[tone];
        return { background: resolveColorReference(tagRecipe.strong.background, palette), content: resolveColorReference(strong.content, palette), border: resolveColorReference(strong.border, palette) };
    }
    if (variant === "default") {
        return { background: resolveStatusSurface(tagRecipe.surfaces[tone], theme, palette), content: resolveColorReference(contract.content, palette), border: null };
    }
    return {
        background: variant === "outline" ? "transparent" : resolveColorReference(contract.background, palette),
        content: resolveColorReference(variant === "outline" && tone === "neutral" ? tagRecipe.outline.content : contract.content, palette),
        border: contract.border === null
            ? null
            : resolveColorReference(contract.border, palette),
    };
}
//# sourceMappingURL=tag.js.map