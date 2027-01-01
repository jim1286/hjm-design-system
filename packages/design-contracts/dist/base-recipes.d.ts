import { type ResolvedTheme, type ThemeColors } from "./colors.js";
import { control, radius, spacing } from "./foundations.js";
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
/** Small renderer entry point for the three foundational visual recipes. */
export declare const buttonRecipe: {
    readonly slots: readonly ["root", "face", "side", "leading", "label", "trailing", "spinner"];
    readonly defaults: {
        readonly tone: "primary";
        readonly size: "medium";
        readonly shape: "pill";
        readonly align: "center";
        readonly appearance: "flat";
        readonly pressMotion: "scale";
    };
    readonly raised: {
        readonly depths: {
            readonly small: 3;
            readonly medium: 4;
            readonly large: 5;
        };
        readonly sideShade: 0.25;
        readonly settleDuration: 120;
    };
    readonly frameBorderWidth: 1;
    readonly tones: {
        readonly primary: {
            readonly background: "primary";
            readonly backgroundAlpha: {
                readonly light: 1;
                readonly dark: 1;
            };
            readonly content: "onPrimary";
            readonly border: null;
            readonly borderAlpha: 1;
            readonly paddingHorizontal: null;
        };
        readonly secondary: {
            readonly background: "surface";
            readonly backgroundAlpha: {
                readonly light: 1;
                readonly dark: 1;
            };
            readonly content: "text";
            readonly border: "borderControl";
            readonly borderAlpha: 0.5;
            readonly paddingHorizontal: null;
        };
        readonly outline: {
            readonly background: "bg";
            readonly backgroundAlpha: {
                readonly light: 1;
                readonly dark: 1;
            };
            readonly content: "text";
            readonly border: "border";
            readonly borderAlpha: 1;
            readonly paddingHorizontal: null;
        };
        readonly ghost: {
            readonly background: null;
            readonly backgroundAlpha: {
                readonly light: 1;
                readonly dark: 1;
            };
            readonly content: "textMuted";
            readonly border: null;
            readonly borderAlpha: 1;
            readonly paddingHorizontal: null;
        };
        readonly weak: {
            readonly background: "primary";
            readonly backgroundAlpha: {
                readonly light: 0.1;
                readonly dark: 0.2;
            };
            readonly surface: "info";
            readonly content: "contentBrand";
            readonly border: null;
            readonly borderAlpha: 1;
            readonly paddingHorizontal: null;
        };
        readonly danger: {
            readonly background: "dangerFill";
            readonly backgroundAlpha: {
                readonly light: 1;
                readonly dark: 1;
            };
            readonly content: "onDanger";
            readonly border: null;
            readonly borderAlpha: 1;
            readonly paddingHorizontal: null;
        };
        readonly dangerWeak: {
            readonly background: "danger";
            readonly backgroundAlpha: {
                readonly light: 0.1;
                readonly dark: 0.12;
            };
            readonly surface: "danger";
            readonly content: "danger";
            readonly border: null;
            readonly borderAlpha: 1;
            readonly paddingHorizontal: null;
        };
        readonly dangerSecondary: {
            readonly background: null;
            readonly backgroundAlpha: {
                readonly light: 1;
                readonly dark: 1;
            };
            readonly content: "danger";
            readonly border: "danger";
            readonly borderAlpha: 1;
            readonly paddingHorizontal: null;
        };
        readonly link: {
            readonly background: null;
            readonly backgroundAlpha: {
                readonly light: 1;
                readonly dark: 1;
            };
            readonly content: "contentBrand";
            readonly border: null;
            readonly borderAlpha: 1;
            readonly paddingHorizontal: 0;
        };
    };
    readonly states: {
        readonly selected: {
            readonly content: "text";
        };
    };
    readonly sizes: {
        readonly small: {
            readonly height: 36;
            readonly hitSlop: 4;
            readonly paddingHorizontal: 12;
            readonly textVariant: "label";
            readonly glyph: "sm";
        };
        readonly medium: {
            readonly height: 44;
            readonly hitSlop: 0;
            readonly paddingHorizontal: 16;
            readonly textVariant: "body";
            readonly glyph: "sm";
        };
        readonly large: {
            readonly height: 56;
            readonly hitSlop: 0;
            readonly paddingHorizontal: 20;
            readonly textVariant: "bodyLarge";
            readonly glyph: "md";
        };
    };
    readonly shapes: {
        readonly rounded: "md";
        readonly pill: "full";
    };
    /**
     * The capsule is the default (2027-01-01 user decision): an input is the rounded rectangle, a button never is. A theme
     * that draws tighter corners than HJM's own keeps `rounded` (`resolveDefaultButtonShape`).
     *
     * `rounded` corners per size (10 / 12 / 16): one corner on every height made the small button look like a pill and
     * the large one square (2026-12-23). `share` scales the radius token, so a profile's own radii still decide.
     * Read through `resolveButtonRadius`; `shapes.rounded` stays the medium token.
     */
    readonly corners: {
        readonly small: {
            readonly token: "md";
            readonly share: number;
        };
        readonly medium: {
            readonly token: "md";
            readonly share: 1;
        };
        readonly large: {
            readonly token: "lg";
            readonly share: 1;
        };
    };
    /** Press scale role: a full-width button moves by the smaller `wide` share. `pressMotion: "none"` keeps colour only. */
    readonly press: {
        readonly scale: "control";
        readonly fullWidthScale: "wide";
    };
    /** Label → spinner → check at a fixed width. A result is never held back to finish the motion. */
    readonly progress: {
        readonly exit: 80;
        readonly enter: 120;
        readonly distance: 4;
    };
    readonly aligns: {
        readonly center: "center";
        readonly leading: "flex-start";
    };
    readonly opacity: {
        readonly disabled: 0.5;
        readonly pressed: 0.86;
    };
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
    readonly label: {
        readonly overflow: "wrap";
        readonly maxLines: 2;
        readonly liftCapOnLargeText: true;
    };
};
/** Corner radius of a button in the active radius tokens (a design profile's, or the defaults). */
export declare function resolveButtonRadius(shape: ButtonShape, size: ButtonSize, radii?: Readonly<Record<keyof typeof radius, number>>): number;
/** Shape of a button nobody gave a shape: a theme with square or tight corners is not handed capsules. */
export declare function resolveDefaultButtonShape(radii?: Readonly<Record<keyof typeof radius, number>>): ButtonShape;
export type ResolvedButtonColors = Readonly<{
    background: string | null;
    content: string;
    border: string | null;
}>;
/**
 * Paint of one tone in the active palette; `null` paints nothing. Danger and filled tones keep their ink when selected.
 * A tinted plate is mixed over the theme's `surface` and stays opaque: a see-through one took the page's own tint too,
 * which put its label at 4.39:1 on Diairy's grey-blue page.
 */
export declare function resolveButtonColors(tone: ButtonTone, palette: Readonly<ThemeColors>, theme: ResolvedTheme, selected?: boolean): ResolvedButtonColors;
/**
 * Raised paint needs a filled face to cover its side, so unfilled tones stay flat: frameless ghost/link and the
 * outlined dangerSecondary (the side colour would show through). The tinted weak tones stay flat too: they are the
 * quiet partner of a raised action.
 */
export declare function resolveButtonDepth(appearance: ButtonAppearance, tone: ButtonTone, size: ButtonSize): number;
/**
 * Edge alignment for a ghost text Button at a row/header edge (2026-10-17 measured audit: a sort trigger's chevron
 * sat 29px from the edge against a 16px inset). Same rule as `resolveIconButtonEdgeOverhang`: a frameless control
 * overhangs the edge by its own inline padding so its label/glyph, not the transparent box, sets the inset.
 * Framed tones (primary, secondary, outline, danger, dangerSecondary) align their frame instead, and `link` already has no padding: 0.
 */
export type ButtonEdge = "start" | "end" | "both";
export declare function resolveButtonEdgeOverhang(tone: ButtonTone, size: ButtonSize): number;
/** Resolves the label's line cap for one resolved environment. `null` means uncapped. */
export declare function resolveButtonLabelLines(largeText: boolean): number | null;
export declare const surfaceRecipe: {
    readonly default: {
        readonly background: "bg";
        readonly border: "border";
        readonly borderAlpha: 1;
        readonly elevated: false;
        readonly borderAlways: true;
        readonly clipsContent: true;
        readonly radius: "lg";
    };
    readonly raised: {
        readonly background: "bg";
        readonly border: "border";
        readonly borderAlpha: 1;
        readonly elevated: true;
        readonly borderAlways: false;
        readonly clipsContent: false;
        readonly radius: "lg";
    };
    readonly sunken: {
        readonly background: "bg";
        readonly border: "border";
        readonly borderAlpha: 1;
        readonly elevated: false;
        readonly borderAlways: true;
        readonly clipsContent: true;
        readonly radius: "lg";
    };
    readonly accent: {
        readonly background: "bg";
        readonly border: "primary";
        readonly borderAlpha: 1;
        readonly elevated: false;
        readonly borderAlways: true;
        readonly clipsContent: true;
        readonly radius: "lg";
    };
    readonly selected: {
        readonly background: "surface";
        readonly border: "contentBrand";
        readonly borderAlpha: 1;
        readonly borderWidth: 2;
        readonly elevated: false;
        readonly borderAlways: true;
        readonly clipsContent: true;
        readonly radius: "lg";
    };
    readonly subtle: {
        readonly background: "bg";
        readonly border: "border";
        readonly borderAlpha: 1;
        readonly elevated: false;
        readonly borderAlways: true;
        readonly clipsContent: true;
        readonly radius: "lg";
    };
    readonly filled: {
        readonly background: "surface";
        readonly border: "border";
        readonly borderAlpha: 1;
        readonly elevated: false;
        readonly borderAlways: false;
        readonly edgeOnMatchingGround: true;
        readonly clipsContent: true;
        readonly radius: "lg";
    };
};
/**
 * Whether a surface draws its hairline. A shadow and a line around one card read as two outlines (2026-12-23), so an
 * elevated surface takes the line only where its shadow cannot separate it: on a dark theme, or when the design profile
 * draws no shadow. Flat surfaces follow `bordered`, then the tone. Overlays pass `elevated: true`.
 */
export declare function resolveSurfaceEdge({ elevated, shadowVisible, theme, bordered, borderAlways }: Readonly<{
    elevated: boolean;
    /** The resolved shadow has an opacity above 0. */
    shadowVisible: boolean;
    theme: ResolvedTheme;
    /** The caller's explicit choice; `false` always wins. */
    bordered?: boolean | undefined;
    borderAlways?: boolean;
}>): boolean;
/** Text placement inside a field control. */
export type FieldAlign = "start" | "center";
export declare const fieldRecipe: {
    readonly slots: readonly ["root", "label", "control", "leading", "input", "trailing", "hint", "error"];
    readonly defaults: {
        readonly variant: "surface";
        readonly shape: "medium";
        readonly align: "start";
    };
    readonly variants: {
        /**
         * The interior is the theme's `surface` (white in light, the theme's base surface in dark) whatever the screen
         * behind it is, and the control outline always separates it (2026-12-09 user rule "입력창 안쪽은 흰색이 기본이다").
         * Inputs used to sit on `bg`, so a tinted canvas tinted every field, and the 2026-12-07 `filled` variant painted a
         * grey `surfaceAlt` pill without an outline; both made the interior follow the background, so `filled` was removed.
         * Disabled and read-only fields keep their own state treatment.
         */
        readonly surface: {
            readonly background: "surface";
        };
        readonly inset: {
            readonly background: "surface";
        };
    };
    readonly shapes: {
        readonly medium: "md";
        readonly large: "lg";
        readonly full: "full";
    };
    readonly states: {
        readonly idle: {
            readonly border: "borderControl";
        };
        /**
         * Focus is the brand's border role (`border.focus`, the same `contentBrand` every HJM focus ring uses, so a
         * product theme or a scoped `brandPalette` carries through) at `stroke.focus`, twice the resting stroke. At the
         * resting 1 only the hue changed — from `borderControl` that is 1.0–1.5:1 away from it — so focus was easy to miss
         * (2026-12-13 Utilverse device review: "입력 강조가 어색해"). Renderers draw the extra width inward over the padding
         * and never resize the frame: see `resolveFieldFrameState`.
         */
        readonly focused: {
            readonly border: "contentBrand";
            readonly borderWidth: 2;
        };
        readonly invalid: {
            readonly border: "danger";
            readonly borderWidth: 2;
        };
    };
    /**
     * Soft ring outside the frame while its editor holds focus, in the state's own border colour (brand, or danger on
     * an invalid field) at `accentTint.strong`. It follows the frame radius, takes no layout space and is not drawn
     * at rest. Added with the heavier focus stroke (2026-12-13) so focus reads as a calm, unmistakable state, the way
     * current mobile products mark the field being typed into; the solid 2px Web ring it replaces doubled the border
     * into a 3px band. A renderer that cannot draw an unclipped, radius-following ring omits it rather than faking it.
     */
    readonly focusHalo: {
        readonly width: 3;
        readonly opacity: 0.2;
    };
    /**
     * Caret and selection take the focus colour. Android paints `selectionColor` as an opaque highlight over the text,
     * so the highlight there is the colour at `accentTint.border`; caret and handles stay opaque. iOS derives its own
     * highlight from the tint, and Web only takes the caret.
     */
    readonly caret: {
        readonly color: "contentBrand";
        readonly highlightOpacity: 0.3;
    };
    readonly minHeight: 44;
    /** Stroke and halo colour ease in; the frame never resizes. Reduced motion keeps this colour-only change. */
    readonly transition: {
        readonly duration: 120;
        readonly easing: "standard";
    };
    readonly multilineMinHeight: 80;
    /**
     * Upper bound for a growing multiline field, expressed in visible lines. A
     * consumer otherwise reaches for `inputStyle={{ maxHeight }}`, which moves a
     * recipe-owned dimension into product code. `null` keeps unbounded growth.
     */
    readonly multilineMaxVisibleLines: number | null;
    readonly borderWidth: 1;
    /**
     * @deprecated The frame no longer draws a separate solid ring (`states.focused` + `focusHalo` since 2026-12-13).
     * Kept for API compatibility; nothing in HJM reads them. Remove at the next major.
     */
    readonly focusRingWidth: 2;
    /** @deprecated See `focusRingWidth`. */
    readonly focusRingOffset: 2;
    readonly paddingHorizontal: 16;
    readonly paddingVertical: 12;
    /**
     * One-line inset. `paddingVertical` is the multiline one. Smaller so larger text, not the inset, is what grows a
     * one-line field past `minHeight`.
     */
    readonly singleLinePaddingVertical: 8;
    readonly textVariant: "body";
    readonly label: {
        readonly color: "textBody";
        readonly textVariant: "body";
        readonly fontWeight: "500";
        readonly gap: 8;
    };
    /**
     * A field with a visible label carries it inside the frame, above the value (2027-01-01 user decision). Label and
     * value are one object, and the whole is shorter than a 44 frame under its label line. Search, the composer, fields
     * named only for assistive tech and controls that centre a value between steppers keep `minHeight`.
     * `corner.share` scales the radius token, as `buttonRecipe.corners`.
     */
    readonly inside: {
        readonly minHeight: 56;
        readonly corner: {
            readonly token: "md";
            readonly share: number;
        };
        readonly paddingHorizontal: 14;
        readonly paddingVertical: 7;
        readonly textVariant: "bodyLarge";
        readonly label: {
            readonly color: "textMuted";
            readonly textVariant: "caption";
            readonly fontWeight: "500";
        };
    };
    readonly support: {
        readonly hintColor: "textMuted";
        readonly errorColor: "danger";
        readonly textVariant: "label";
        readonly gap: 8;
    };
    readonly placeholder: {
        readonly color: "textMuted";
    };
    readonly disabledOpacity: 0.6;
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
    readonly disabledScope: {
        readonly dimmed: readonly ["label", "control"];
        readonly unchanged: readonly ["hint", "error"];
    };
};
/** Corner of a frame that holds its own label. */
export declare function resolveFieldInsideRadius(radii?: Readonly<Record<keyof typeof radius, number>>): number;
/** Ink of the inside label: quiet at rest, the frame's own state colour while focused or invalid. */
export declare function resolveFieldInsideLabelColor({ focused, invalid }: FieldFrameStateInput): keyof ThemeColors;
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
    halo: Readonly<{
        width: number;
        opacity: number;
    }> | null;
}>;
/**
 * One resolution of the field frame's state treatment for every field-like control on both renderers (2026-12-13).
 * Invalid outranks focus for colour and width, and a focused invalid field keeps its halo in the danger colour, so
 * typing into a field that is in error still shows where the caret is. Native drew the invalid width by growing the
 * frame's own border, which moved the text 1pt and grew a one-line field 2pt; NumberField did the same on focus.
 */
export declare function resolveFieldFrameState({ focused, invalid }: FieldFrameStateInput): FieldFrameState;
/**
 * Renderer-neutral Surface geometry. Tone colors stay in `surfaceRecipe` for
 * compatibility; these axes make the previously implicit Web/Native defaults
 * explicit without changing that public recipe shape.
 */
export declare const surfaceDefaults: {
    readonly tone: "default";
    readonly padding: "none";
    readonly radius: "lg";
    readonly bordered: false;
};
export declare const surfaceGeometry: {
    readonly paddings: {
        readonly xxs: 4;
        readonly xs: 8;
        readonly sm: 12;
        readonly md: 16;
        readonly lg: 20;
        readonly xl: 24;
        readonly xxl: 32;
        readonly xxxl: 40;
        readonly none: 0;
    };
    readonly radii: {
        readonly sm: 8;
        readonly md: 12;
        readonly lg: 16;
        readonly xl: 24;
        readonly full: 999;
    };
};
//# sourceMappingURL=base-recipes.d.ts.map