/** A persisted preference is an application concern; this package only defines valid values. */
export type ThemePreference = "system" | "light" | "dark";
export type ResolvedTheme = Exclude<ThemePreference, "system">;
export declare function isThemePreference(value: unknown): value is ThemePreference;
/**
 * Product code chooses colors by meaning, never by a raw palette name.
 * Both themes deliberately expose exactly the same keys.
 */
export type ThemeColors = {
    bg: string;
    surface: string;
    surfaceAlt: string;
    surfaceAccent: string;
    /** Selection is independent of brand surfaces and primary actions. */
    surfaceSelected: string;
    border: string;
    /**
     * Outline of an interactive control that must read stronger than the shared
     * hairline. Separate from `border` because a resting control needs to be
     * findable while a surface edge should stay quiet, and separate from
     * `textSub` because a text-strength outline makes an unselected control read
     * heavier than the selected one beside it.
     */
    borderControl: string;
    text: string;
    textBody: string;
    textMuted: string;
    textSub: string;
    textWeak: string;
    primary: string;
    contentBrand: string;
    danger: string;
    onPrimary: string;
    /** Opaque status plates keep white badge copy legible in both themes. */
    onStatusFill: string;
    neutralFill: string;
    strongFill: string;
    dangerFill: string;
    onDanger: string;
};
export declare const THEMES: Readonly<Record<ResolvedTheme, Readonly<ThemeColors>>>;
/** Generic emphasis roles. Product-specific meanings are mapped by each consumer. */
export type AccentTone = "info" | "success" | "warning" | "attention";
export declare const ACCENTS: Readonly<Record<ResolvedTheme, Readonly<Record<AccentTone, string>>>>;
/** Solid emphasis fills always pair with `onAccentFill`. */
export declare const accentFill: Readonly<Record<AccentTone, string>>;
export declare const onAccentFill = "#ffffff";
export declare const accentTint: {
    readonly weak: 0.1;
    readonly base: 0.15;
    readonly strong: 0.2;
    readonly border: 0.3;
};
/**
 * HJM organization surfaces' default signature. Renderers translate the
 * normalized coordinates. Product identity is owned by each product adapter;
 * consumers must not treat this value as every product's automatic brand.
 */
export declare const brandGradient: {
    readonly from: "#0369a1";
    readonly to: "#155dfc";
    readonly start: {
        readonly x: 0;
        readonly y: 0;
    };
    readonly end: {
        readonly x: 1;
        readonly y: 1;
    };
};
export declare const onBrandGradient = "#ffffff";
/** `hex` at `alpha` laid over an opaque `ground`, as one opaque colour. */
export declare function compositeColor(hex: string, alpha: number, ground: string): string;
/** Add an alpha channel without coupling callers to a CSS or React Native helper. */
export declare function withAlpha(hex: string, alpha: number): string;
//# sourceMappingURL=colors.d.ts.map