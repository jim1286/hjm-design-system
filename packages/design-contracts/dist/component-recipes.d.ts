import { type ColorReferencePalette } from "./color-references.js";
import { type ResolvedTheme, type ThemeColors } from "./colors.js";
import { control, radius, spacing, type FontWeightValue, type TextVariant } from "./foundations.js";
import type { StatusSurfaceTone } from "./status-surface.js";
export { resolveDefaultButtonShape, resolveFieldInsideLabelColor, resolveFieldInsideRadius } from "./base-recipes.js";
export { resolveStatusSurface, statusSurfaceRecipe, type StatusSurfaceTone } from "./status-surface.js";
export { iconButtonEdges, iconButtonRecipe, resolveDefaultIconButtonShape, resolveIconButtonBadgeOffset, resolveIconButtonDotOffset, resolveIconButtonEdgeOverhang, resolveIconButtonPresentation, validateIconButtonElevation, type IconButtonEdge, type IconButtonShape, type IconButtonSize, type IconButtonTone, type ResolvedIconButtonPresentation, } from "./icon-button-recipe.js";
export { counterBadgeDefaults, counterBadgeRecipe, formatCounterBadgeCount, type CounterBadgeSize, type CounterBadgeTone, type CounterBadgeVariant, } from "./counter-badge-recipe.js";
export { progressRecipe, resolveProgressSegments, type ProgressShape, type ProgressSize, type ProgressTone, } from "./progress-recipe.js";
export type { BottomNavigationDensity, BottomNavigationDistribution, BottomNavigationPresentation, } from "./bottom-navigation-defaults.js";
export type TextTone = "primary" | "body" | "muted" | "subtle" | "weak" | "brand" | "danger" | "success" | "info" | "warning" | "inverse";
export type TextEmphasis = "regular" | "medium" | "strong";
export declare const textRecipe: {
    readonly slots: readonly ["root"];
    readonly defaults: {
        readonly variant: "body";
        readonly tone: "primary";
        readonly emphasis: "regular";
    };
    readonly tones: {
        readonly primary: Readonly<{
            source: "theme";
            key: "text";
            alpha?: number;
        }>;
        readonly body: Readonly<{
            source: "theme";
            key: "textBody";
            alpha?: number;
        }>;
        readonly muted: Readonly<{
            source: "theme";
            key: "textMuted";
            alpha?: number;
        }>;
        readonly subtle: Readonly<{
            source: "theme";
            key: "textSub";
            alpha?: number;
        }>;
        readonly weak: Readonly<{
            source: "theme";
            key: "textWeak";
            alpha?: number;
        }>;
        readonly brand: Readonly<{
            source: "theme";
            key: "contentBrand";
            alpha?: number;
        }>;
        readonly danger: Readonly<{
            source: "theme";
            key: "danger";
            alpha?: number;
        }>;
        readonly success: Readonly<{
            source: "accent";
            key: "success";
            alpha?: number;
        }>;
        readonly info: Readonly<{
            source: "accent";
            key: "info";
            alpha?: number;
        }>;
        readonly warning: Readonly<{
            source: "accent";
            key: "warning";
            alpha?: number;
        }>;
        readonly inverse: Readonly<{
            source: "theme";
            key: "onPrimary";
            alpha?: number;
        }>;
    };
    readonly emphasis: {
        readonly regular: "400";
        readonly medium: "500";
        readonly strong: "600";
    };
    /**
     * Variants whose omitted `emphasis` renders the variant's typography weight even without a design profile.
     * Label's 500 equals the `medium` emphasis step, but the shared `regular` default drew form labels at
     * body weight (2026-10-17 user decision: label 500 on Web and Native). The title steps joined 2027-01-01: a Text drawn
     * as `heading` came out 400 and stood lighter than the rows under it. Body variants keep `regular`.
     */
    readonly variantWeight: readonly ["label", "title", "titleLarge", "heading"];
};
/**
 * Weight Text renders when the caller omits `emphasis`; `undefined` means `textRecipe.defaults.emphasis` applies.
 * Inside a design profile every variant follows the profile's typography weight; outside one only
 * `textRecipe.variantWeight` variants do. An explicit `emphasis` always wins and never reaches this resolver.
 */
export declare function resolveTextDefaultWeight(variant: TextVariant, typographyTokens: Readonly<Record<TextVariant, Readonly<{
    fontWeight: FontWeightValue;
}>>>, designProfileActive: boolean): FontWeightValue | undefined;
export type IconTone = "primary" | "secondary" | "decorative" | "brand" | "info" | "success" | "warning" | "danger" | "inverse";
export type IconWeight = "regular" | "strong";
export declare const iconRecipe: {
    readonly slots: readonly ["root"];
    readonly defaults: {
        readonly size: "md";
        readonly tone: "secondary";
        readonly weight: "regular";
        readonly decorative: true;
    };
    readonly sizes: {
        readonly xs: 14;
        readonly sm: 20;
        readonly md: 24;
        readonly lg: 28;
        readonly xl: 32;
        readonly xxl: 44;
        readonly xxxl: 48;
    };
    readonly tones: {
        readonly primary: Readonly<{
            source: "theme";
            key: "text";
            alpha?: number;
        }>;
        readonly secondary: Readonly<{
            source: "theme";
            key: "textMuted";
            alpha?: number;
        }>;
        readonly decorative: Readonly<{
            source: "theme";
            key: "textWeak";
            alpha?: number;
        }>;
        readonly brand: Readonly<{
            source: "theme";
            key: "contentBrand";
            alpha?: number;
        }>;
        readonly info: Readonly<{
            source: "accent";
            key: "info";
            alpha?: number;
        }>;
        readonly success: Readonly<{
            source: "accent";
            key: "success";
            alpha?: number;
        }>;
        readonly warning: Readonly<{
            source: "accent";
            key: "warning";
            alpha?: number;
        }>;
        readonly danger: Readonly<{
            source: "theme";
            key: "danger";
            alpha?: number;
        }>;
        readonly inverse: Readonly<{
            source: "theme";
            key: "onPrimary";
            alpha?: number;
        }>;
    };
    readonly weights: {
        readonly regular: 2;
        readonly strong: 2.5;
    };
    readonly stroke: {
        readonly lineCap: "round";
        readonly lineJoin: "round";
        readonly scaling: "proportional";
    };
};
export type StackAxis = "block" | "inline";
export type StackGap = keyof typeof spacing;
export type StackAlign = "start" | "center" | "end" | "stretch";
export type StackJustify = "start" | "center" | "end" | "between";
export declare const stackRecipe: {
    readonly slots: readonly ["root"];
    readonly defaults: {
        readonly axis: "block";
        readonly gap: "md";
        readonly align: "stretch";
        readonly justify: "start";
        readonly wrap: false;
    };
    readonly axes: {
        readonly block: "column";
        readonly inline: "row";
    };
    readonly gaps: {
        readonly xxs: 4;
        readonly xs: 8;
        readonly sm: 12;
        readonly md: 16;
        readonly lg: 20;
        readonly xl: 24;
        readonly xxl: 32;
        readonly xxxl: 40;
    };
    readonly align: readonly ["start", "center", "end", "stretch"];
    readonly justify: readonly ["start", "center", "end", "between"];
};
export type LinkTone = "brand" | "neutral";
export type LinkVariant = "inline" | "standalone";
/** `medium` (default) is the renderer's existing link size; `small` steps down to `label` (linkRecipe.sizes). */
export type LinkSize = "medium" | "small";
export declare const linkRecipe: {
    readonly slots: readonly ["root", "leading", "label", "trailing"];
    readonly defaults: {
        readonly tone: "brand";
        readonly variant: "inline";
    };
    readonly tones: {
        readonly brand: Readonly<{
            source: "theme";
            key: "contentBrand";
            alpha?: number;
        }>;
        readonly neutral: Readonly<{
            source: "theme";
            key: "textBody";
            alpha?: number;
        }>;
    };
    readonly variants: {
        readonly inline: {
            readonly textVariant: "body";
            readonly fontWeight: "500";
            readonly underline: "always";
            readonly minHeight: null;
            readonly minWidth: null;
        };
        /** 그 자체가 동작이므로 두 축 모두 최소 터치 타깃. 높이만 잡으면 짧은 라벨이 좁아진다. */
        readonly standalone: {
            readonly textVariant: "body";
            readonly fontWeight: "500";
            readonly underline: "hover";
            readonly minHeight: 44;
            readonly minWidth: 44;
        };
    };
    readonly gap: 4;
    readonly icon: {
        readonly glyph: "xs";
        readonly inheritsTone: true;
    };
    /**
     * `size="small"`: a link inside a metadata line (a repository head's "forked from", 2026-12-07 Utilverse) at the
     * `label` step beside label-sized text. `medium` (default) keeps each renderer's existing size: the variant's `body`
     * on Web, `bodyLarge` on Native as since 1.x.
     */
    readonly sizes: {
        readonly small: {
            readonly textVariant: "label";
        };
    };
    readonly states: {
        readonly pressedOpacity: 0.86;
        readonly focus: {
            readonly color: Readonly<{
                source: "theme";
                key: "contentBrand";
                alpha?: number;
            }>;
            readonly width: 2;
            readonly offset: 2;
        };
    };
};
export declare const selectionGroupRecipe: {
    readonly slots: readonly ["root", "label", "requiredIndicator", "description", "items", "itemLabel", "itemAction", "error"];
    readonly defaults: {
        readonly orientation: "vertical";
        readonly presentation: "card";
    };
    readonly orientations: {
        readonly vertical: {
            readonly direction: "column";
            readonly gap: {
                readonly plain: 4;
                readonly card: 8;
                readonly grouped: 0;
                readonly chips: 8;
            };
        };
        readonly horizontal: {
            readonly direction: "row";
            readonly gap: {
                readonly plain: 24;
                readonly card: 8;
                readonly grouped: 0;
                readonly chips: 8;
            };
        };
    };
    readonly label: {
        readonly color: Readonly<{
            source: "theme";
            key: "textBody";
            alpha?: number;
        }>;
        readonly textVariant: "body";
        readonly fontWeight: "500";
    };
    readonly requiredIndicator: {
        readonly color: Readonly<{
            source: "theme";
            key: "danger";
            alpha?: number;
        }>;
    };
    readonly description: {
        readonly color: Readonly<{
            source: "theme";
            key: "textMuted";
            alpha?: number;
        }>;
        readonly textVariant: "label";
    };
    readonly error: {
        readonly color: Readonly<{
            source: "theme";
            key: "danger";
            alpha?: number;
        }>;
        readonly textVariant: "label";
    };
    readonly supportGap: 8;
    readonly states: {
        readonly disabledOpacity: 0.5;
    };
    /**
     * CheckboxGroup `presentation="chips"` overflow (2026-10-23), the same meaning as SegmentedControl `overflow`:
     * `wrap` breaks chips onto more lines, `scroll` keeps one horizontal line. Yajalal TeamGameFilter.tsx built a
     * multi-select chip rail from a raw ScrollView because only single-select SegmentedControl could scroll.
     * The scroll content keeps `scrollInset` (and the scroller pulls back by the same amount, so the chips stay aligned
     * with the column): the small chip hit slop (4) would otherwise be clipped by the scrollport. Native keeps it on every
     * side. Web keeps it above and below only and draws the focus ring inside the chip: pulled back sideways, the
     * scroller made a screen without padding scroll sideways (2026-12-24).
     */
    readonly overflow: {
        readonly default: "wrap";
        readonly scrollInset: 4;
    };
    /**
     * The shared card of `presentation="grouped"` and the rule between its rows. `card` (default) is the group's own
     * bordered canvas card, as Web always drew it; Native drew none until 2026-12-07, so grouped rows floated on the
     * page (Utilverse 신고 reasons). `none` is for a group whose host already is the card (a product grouped card, a
     * sheet section): the group then draws only its rows. The separator is indented to the label's start, the iOS
     * grouped list rule, so the selection marks stand in one uninterrupted column, and ends at the row's own padding as
     * a List's does (2026-12-30: it ran into the card's border).
     */
    readonly grouped: {
        readonly surfaces: {
            readonly card: {
                readonly background: Readonly<{
                    source: "theme";
                    key: "bg";
                    alpha?: number;
                }>;
                readonly border: Readonly<{
                    source: "theme";
                    key: "border";
                    alpha?: number;
                }>;
                readonly borderWidth: 1;
                readonly radius: "lg";
            };
            readonly none: null;
        };
        readonly separator: {
            readonly color: Readonly<{
                source: "theme";
                key: "border";
                alpha?: number;
            }>;
            readonly width: 1;
        };
    };
};
export type SelectionGroupOverflow = "wrap" | "scroll";
export type SelectionGroupSurface = keyof typeof selectionGroupRecipe.grouped.surfaces;
export type SelectionGroupOrientation = keyof typeof selectionGroupRecipe.orientations;
export type SelectionGroupPresentation = keyof typeof selectionGroupRecipe.orientations.vertical.gap;
export type BadgeTone = "neutral"
/**
 * One step stronger than `neutral`: solid ink plate instead of a muted
 * label + sunken plate. A product author needed this for a result screen
 * where win/loss is the fact itself, not a side note, and `neutral` plus
 * its `outline` variant read as nearly the same grey — the one place the
 * distinction had to be unmistakable at a glance. Use it where a badge must
 * outrank `neutral` without borrowing an accent or the brand tint (both of
 * which already carry other meanings — see the `brand` tone below).
 */
 | "strong" | "brand" | "info" | "success" | "warning" | "attention" | "danger";
export type BadgeSize = "small" | "medium";
/** `soft` is the default: a pale status ground with the status ink. `filled` is the solid plate for LIVE-like emphasis. */
export type BadgeVariant = "soft" | "filled" | "outline" | "plain";
/**
 * Values a `leading`/`trailing` render callback receives. `strokeWidth` follows the Icon weight scale like
 * BottomNavigation's icon context, so a product glyph renderer (Lucide etc.) draws the same line weight as HJM Icon.
 * Before 2026-10-23 the context had no stroke, so Diairy passed a whole Icon node instead of the callback.
 */
export type BadgeAdornmentContext = Readonly<{
    color: string;
    size: number;
    strokeWidth: number;
}>;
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
export declare const badgeRecipe: {
    readonly slots: readonly ["root", "icon", "label", "trailing"];
    readonly defaults: {
        readonly tone: "neutral";
        readonly size: "medium";
        readonly variant: "soft";
    };
    readonly variants: {
        readonly soft: {
            readonly usesToneBackground: true;
            readonly borderFallback: null;
        };
        readonly filled: {
            readonly usesToneBackground: true;
            readonly borderFallback: null;
        };
        readonly outline: {
            readonly usesToneBackground: false;
            readonly borderFallback: Readonly<{
                source: "theme";
                key: "border";
                alpha?: number;
            }>;
        };
        readonly plain: {
            readonly usesToneBackground: false;
            readonly borderFallback: null;
        };
    };
    /** `strong` stays the solid plate in `soft` too: on a pale ground it read the same as neutral. */
    readonly soft: {
        readonly surfaces: {
            readonly neutral: "info";
            readonly strong: null;
            readonly brand: "info";
            readonly info: "info";
            readonly success: "success";
            readonly warning: "warning";
            readonly attention: "attention";
            readonly danger: "danger";
        };
        readonly neutralInk: Readonly<{
            source: "theme";
            key: "textBody";
            alpha?: number;
        }>;
        readonly fontWeight: "600";
        /** Share of a product category colour over the theme surface. */
        readonly categoryShare: {
            readonly light: 0.12;
            readonly dark: 0.22;
        };
    };
    readonly tones: {
        readonly neutral: {
            readonly content: Readonly<{
                source: "theme";
                key: "onStatusFill";
                alpha?: number;
            }>;
            readonly outlineContent: Readonly<{
                source: "theme";
                key: "textMuted";
                alpha?: number;
            }>;
            readonly background: Readonly<{
                source: "theme";
                key: "neutralFill";
                alpha?: number;
            }>;
            readonly border: null;
        };
        readonly strong: {
            readonly content: Readonly<{
                source: "theme";
                key: "onStatusFill";
                alpha?: number;
            }>;
            readonly outlineContent: Readonly<{
                source: "theme";
                key: "text";
                alpha?: number;
            }>;
            readonly background: Readonly<{
                source: "theme";
                key: "strongFill";
                alpha?: number;
            }>;
            readonly border: null;
        };
        readonly brand: {
            readonly content: Readonly<{
                source: "theme";
                key: "onPrimary";
                alpha?: number;
            }>;
            readonly outlineContent: Readonly<{
                source: "theme";
                key: "contentBrand";
                alpha?: number;
            }>;
            readonly background: Readonly<{
                source: "theme";
                key: "primary";
                alpha?: number;
            }>;
            readonly border: null;
        };
        readonly info: {
            readonly content: Readonly<{
                source: "theme";
                key: "onStatusFill";
                alpha?: number;
            }>;
            readonly outlineContent: Readonly<{
                source: "accent";
                key: "info";
                alpha?: number;
            }>;
            readonly background: Readonly<{
                source: "accentFill";
                key: "info";
                alpha?: number;
            }>;
            readonly border: Readonly<{
                source: "accent";
                key: "info";
                alpha?: number;
            }>;
        };
        readonly success: {
            readonly content: Readonly<{
                source: "theme";
                key: "onStatusFill";
                alpha?: number;
            }>;
            readonly outlineContent: Readonly<{
                source: "accent";
                key: "success";
                alpha?: number;
            }>;
            readonly background: Readonly<{
                source: "accentFill";
                key: "success";
                alpha?: number;
            }>;
            readonly border: Readonly<{
                source: "accent";
                key: "success";
                alpha?: number;
            }>;
        };
        readonly warning: {
            readonly content: Readonly<{
                source: "theme";
                key: "onStatusFill";
                alpha?: number;
            }>;
            readonly outlineContent: Readonly<{
                source: "accent";
                key: "warning";
                alpha?: number;
            }>;
            readonly background: Readonly<{
                source: "accentFill";
                key: "warning";
                alpha?: number;
            }>;
            readonly border: Readonly<{
                source: "accent";
                key: "warning";
                alpha?: number;
            }>;
        };
        readonly attention: {
            readonly content: Readonly<{
                source: "theme";
                key: "onStatusFill";
                alpha?: number;
            }>;
            readonly outlineContent: Readonly<{
                source: "accent";
                key: "attention";
                alpha?: number;
            }>;
            readonly background: Readonly<{
                source: "accentFill";
                key: "attention";
                alpha?: number;
            }>;
            readonly border: Readonly<{
                source: "accent";
                key: "attention";
                alpha?: number;
            }>;
        };
        readonly danger: {
            readonly content: Readonly<{
                source: "theme";
                key: "onDanger";
                alpha?: number;
            }>;
            readonly outlineContent: Readonly<{
                source: "theme";
                key: "danger";
                alpha?: number;
            }>;
            readonly background: Readonly<{
                source: "theme";
                key: "dangerFill";
                alpha?: number;
            }>;
            readonly border: Readonly<{
                source: "theme";
                key: "danger";
                alpha?: number;
            }>;
        };
    };
    readonly sizes: {
        readonly small: {
            readonly minHeight: 20;
            readonly paddingHorizontal: 8;
            readonly gap: 4;
            readonly iconSize: 14;
            readonly textVariant: "caption";
        };
        readonly medium: {
            readonly minHeight: 24;
            readonly paddingHorizontal: 8;
            readonly gap: 4;
            readonly iconSize: 14;
            readonly textVariant: "caption";
        };
    };
    readonly radius: "sm";
    readonly borderWidth: 1;
    readonly fontWeight: "700";
    /** Adornment line weight handed to `leading`/`trailing` callbacks (Icon `regular`). */
    readonly iconStrokeWidth: 2;
    /**
     * `categoryColor` ink. Filled plates take whichever of the light ink (`onStatusFill`, as the status plates) or the
     * dark ink (light theme `text`) reads better on the product fill; outline badges use the color itself as label and
     * stroke. Either way the label must reach `minimumContrast` or the badge throws — the product must pick another
     * shade per theme instead of shipping an unreadable classification.
     */
    readonly category: {
        readonly darkInk: string;
        readonly minimumContrast: 4.5;
    };
};
/** Resolves a product classification color for the active theme and verifies label contrast (AA 4.5). */
export declare function resolveBadgeCategoryColor(color: BadgeCategoryColor, options: Readonly<{
    theme: ResolvedTheme;
    variant: BadgeVariant;
    palette: Readonly<ThemeColors>;
}>): ResolvedBadgeCategoryColor;
export type SearchFieldSize = "medium" | "large";
/** Search is a field specialization with stable affordance and clear targets. */
export declare const searchFieldRecipe: {
    readonly slots: readonly ["root", "leading", "input", "trailing", "clear", "spinner"];
    readonly defaults: {
        readonly size: "medium";
        readonly shape: "medium";
    };
    readonly sizes: {
        readonly medium: {
            readonly minHeight: 44;
            readonly paddingHorizontal: 16;
            readonly gap: 8;
            readonly glyph: "sm";
            readonly clearDiameter: 36;
            readonly clearHitSlop: 4;
            readonly textVariant: "body";
        };
        readonly large: {
            readonly minHeight: 56;
            readonly paddingHorizontal: 16;
            readonly gap: 12;
            readonly glyph: "sm";
            readonly clearDiameter: 44;
            readonly clearHitSlop: 0;
            readonly textVariant: "bodyLarge";
        };
    };
    readonly colors: {
        readonly background: Readonly<{
            source: "theme";
            key: "surface";
            alpha?: number;
        }>;
        readonly content: Readonly<{
            source: "theme";
            key: "text";
            alpha?: number;
        }>;
        readonly placeholder: Readonly<{
            source: "theme";
            key: "textMuted";
            alpha?: number;
        }>;
        readonly leading: Readonly<{
            source: "theme";
            key: "textWeak";
            alpha?: number;
        }>;
        readonly clear: Readonly<{
            source: "theme";
            key: "textMuted";
            alpha?: number;
        }>;
        readonly border: Readonly<{
            source: "theme";
            key: "borderControl";
            alpha?: number;
        }>;
        readonly focus: Readonly<{
            source: "theme";
            key: "contentBrand";
            alpha?: number;
        }>;
        readonly invalid: Readonly<{
            source: "theme";
            key: "danger";
            alpha?: number;
        }>;
    };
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
    readonly shapes: {
        readonly medium: "md";
        readonly large: "lg";
        readonly full: "full";
    };
    readonly borderWidth: 1;
    readonly focusRingWidth: 2;
    readonly focusRingOffset: 2;
    readonly states: {
        readonly disabledOpacity: 0.5;
        readonly pressedOpacity: 0.86;
    };
};
export type ChipSize = keyof typeof control.chipHeight;
export declare const chipRecipe: {
    readonly slots: readonly ["root", "leading", "indicator", "label", "trailing"];
    readonly defaults: {
        readonly size: "small";
        readonly selected: false;
    };
    /**
     * `height` is the minimum visible height; a label taller than it grows the chip (Web `min-block-size`,
     * Native `minHeight` from 1.13.1). Native used it as a fixed height and clipped labels at large text
     * (utilverse 1.13.0 adoption, 2026-10-06), unlike Web and Button.
     */
    readonly sizes: {
        readonly small: {
            readonly height: 36;
            readonly hitSlop: 4;
            readonly paddingHorizontal: 12;
            readonly paddingVertical: 4;
            readonly gap: 4;
            readonly textVariant: "body";
        };
        readonly medium: {
            readonly height: 44;
            readonly hitSlop: 0;
            readonly paddingHorizontal: 16;
            readonly paddingVertical: 4;
            readonly gap: 8;
            readonly textVariant: "body";
        };
    };
    readonly pressScale: "control";
    readonly states: {
        readonly idle: {
            readonly background: Readonly<{
                source: "theme";
                key: "surfaceSelected";
                alpha?: number;
            }>;
            readonly content: Readonly<{
                source: "theme";
                key: "textMuted";
                alpha?: number;
            }>;
            readonly border: Readonly<{
                source: "theme";
                key: "border";
                alpha?: number;
            }>;
        };
        readonly selected: {
            readonly background: Readonly<{
                source: "theme";
                key: "primary";
                alpha?: number;
            }>;
            readonly content: Readonly<{
                source: "theme";
                key: "onPrimary";
                alpha?: number;
            }>;
            readonly border: Readonly<{
                source: "theme";
                key: "border";
                alpha?: number;
            }>;
        };
        readonly selectedBrand: {
            readonly background: Readonly<{
                source: "theme";
                key: "primary";
                alpha?: number;
            }>;
            readonly content: Readonly<{
                source: "theme";
                key: "onPrimary";
                alpha?: number;
            }>;
            readonly border: Readonly<{
                source: "theme";
                key: "primary";
                alpha?: number;
            }>;
        };
        readonly pressedOpacity: 0.86;
        readonly disabledOpacity: 0.5;
    };
    readonly radius: "full";
    readonly borderWidth: 1;
    readonly label: {
        readonly fontWeight: "500";
        readonly selectedFontWeight: "600";
    };
    readonly selectionIndicator: {
        readonly color: Readonly<{
            source: "theme";
            key: "onPrimary";
            alpha?: number;
        }>;
        readonly glyph: "xs";
    };
    /**
     * The widest a chip gets on a row that scrolls sideways; a longer name ends in an ellipsis and stays whole for a
     * screen reader. Without it an 80-character nickname outgrew the screen and showed neither end (Choose Window saved
     * places, 2026-12-23). Wrapping rows are bounded by their parent and keep wrapping the label.
     */
    readonly railMaxWidth: 240;
    readonly focus: {
        readonly color: Readonly<{
            source: "theme";
            key: "contentBrand";
            alpha?: number;
        }>;
        readonly width: 2;
        readonly offset: 2;
    };
};
/**
 * Divider line pattern (2026-10-23). `dashed` separates parts of one surface that continue the same story ("the next
 * story starts here") where a solid rule would split a card into two. Diairy drew it twice — Web `.cozy-nest-next`
 * `border-block-start: 1px dashed` and an SVG `DashedRule` on Native because RN `borderStyle: "dashed"` on one side
 * renders solid on iOS (2026-09-19 simulator) — with different dash lengths.
 */
export type DividerLineStyle = "solid" | "dashed";
export declare const dividerRecipe: {
    readonly slots: readonly ["root", "label"];
    readonly defaults: {
        readonly orientation: "horizontal";
        readonly inset: "none";
        readonly lineStyle: "solid";
    };
    readonly color: Readonly<{
        source: "theme";
        key: "border";
        alpha?: number;
    }>;
    readonly thickness: 1;
    readonly insets: {
        readonly none: 0;
        readonly start: 16;
        readonly both: 16;
    };
    /** Dash and gap along the line, at `thickness`; the pattern starts with a dash at the line's start edge. */
    readonly lineStyles: {
        readonly dashed: {
            readonly dash: 4;
            readonly gap: 4;
        };
    };
};
export declare function validateDividerLineStyle(value: unknown): asserts value is DividerLineStyle;
export declare const listRecipe: {
    readonly slots: readonly ["root", "item", "separator"];
    readonly defaults: {
        readonly separator: "indented";
        readonly appearance: "filled";
    };
    /**
     * What a `filled` list becomes inside a Card or Surface (2026-12-23): the outer card is already its frame, and a card
     * drawn inside a card read as two nested boxes. A nested Card the product writes itself keeps its own frame.
     */
    readonly nestedAppearance: {
        readonly filled: "plain";
    };
    /**
     * Separators are measured from the list's content edge, where the row text sits, and each one belongs to the row
     * above it (iOS cell separator). "full" spans the row surface (content edge ± bleed). "indented" follows that row's
     * text column: it starts at the text — `leadingInsetStart` (leading 40 + gap 12) when the row has a leading
     * element, `insetStart` 0 when it has none — and ends on the row's trailing content edge (0).
     * 2026-10-17 user report: a fixed 52 start cut the line off midway under rows without leading (text at 16, line
     * from 68), and the −8 end ran past the trailing content.
     */
    readonly separators: {
        readonly none: null;
        readonly content: {
            readonly insetStart: 0;
            readonly leadingInsetStart: 0;
            readonly insetEnd: 0;
        };
        readonly full: {
            readonly insetStart: number;
            readonly leadingInsetStart: number;
            readonly insetEnd: number;
        };
        readonly indented: {
            readonly insetStart: 0;
            readonly leadingInsetStart: number;
            readonly insetEnd: 0;
        };
    };
    readonly grouped: {
        readonly paddingInline: 8;
    };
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
    readonly appearances: {
        readonly plain: null;
        readonly grouped: {
            readonly background: "bg";
            readonly raisedBackground: "bg";
            readonly edge: null;
            readonly radius: "lg";
            readonly paddingInline: 8;
            readonly paddingBlock: 0;
        };
        readonly filled: {
            readonly background: "surface";
            readonly raisedBackground: "surface";
            readonly edge: "border";
            readonly radius: "lg";
            readonly paddingInline: 16;
            readonly paddingBlock: 8;
        };
    };
    readonly background: null;
};
/**
 * The edge a card needs on its ground, from resolved colours: `edge` when the card's fill is the same colour as the ground
 * it sits on (the canvas `bg`, or `surface` inside a raised overlay), otherwise `null`. A card of its ground's colour has
 * no visible outline, so the hairline is what makes it a card; where the fill already differs no line is added
 * (listRecipe.appearances `edge`, quickActionsRecipe.tile `edge`, surfaceRecipe `filled`; 2026-12-09).
 */
export declare function cardEdge(fill: string, ground: string, edge: string | null): string | null;
/** How much of `surface.brand` a grouped canvas takes: enough to set white cards off, short of reading as a blue page. */
export declare const groupedCanvasShare = 0.3;
/**
 * The page colour behind carded groups (2026-12-31 user: "배경색도 대비가 있게"). A theme whose `bg` already differs from its cards
 * keeps it (dark, Diairy's cream). Where both are the same white the canvas takes a light brand tint, not a neutral grey
 * (2026-12-08 portfolio rule "회색 채움을 배경색으로 쓰지 않는다"). A host that paints beside the screen (status bar strip,
 * bottom navigation) uses the same function.
 */
export declare function groupedCanvas({ bg, surface, surfaceAccent }: Readonly<{
    bg: string;
    surface: string;
    surfaceAccent: string;
}>): string;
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
export declare const listRowRecipe: {
    readonly slots: readonly ["root", "leading", "content", "title", "description", "trailing", "accessory"];
    readonly defaults: {
        readonly density: "comfortable";
        readonly selected: false;
        readonly tone: "default";
        readonly trailingAccessory: "none";
        readonly textSize: "regular";
    };
    readonly tones: {
        readonly default: {
            readonly titleColor: Readonly<{
                source: "theme";
                key: "textBody";
                alpha?: number;
            }>;
        };
        readonly danger: {
            readonly titleColor: Readonly<{
                source: "theme";
                key: "danger";
                alpha?: number;
            }>;
        };
        readonly brand: {
            readonly titleColor: Readonly<{
                source: "theme";
                key: "contentBrand";
                alpha?: number;
            }>;
        };
        readonly warning: {
            readonly titleColor: Readonly<{
                source: "accent";
                key: "warning";
                alpha?: number;
            }>;
        };
        readonly success: {
            readonly titleColor: Readonly<{
                source: "accent";
                key: "success";
                alpha?: number;
            }>;
        };
        readonly info: {
            readonly titleColor: Readonly<{
                source: "accent";
                key: "info";
                alpha?: number;
            }>;
        };
        readonly subtle: {
            readonly titleColor: Readonly<{
                source: "theme";
                key: "textSub";
                alpha?: number;
            }>;
        };
    };
    /**
     * `descriptionTone` / `trailingTextTone`: the colour of the value text, apart from the title (2026-12-20 Utilverse QA
     * round 35). Only the title took a tone, so a mini-app asked to "show unpaid amounts in blue" moved the amount out of
     * `trailingText` into a `trailing` node to colour it, and with both given `trailingText` wins: the amount vanished
     * from the row and from its spoken name. Same names and colours as Text's tones; omitted, the slot keeps its recipe ink
     * (`description.color`, `trailing.textColor`). The text itself carries the meaning (an amount, "미납"), so the colour
     * is never the only evidence.
     */
    readonly valueTones: {
        readonly danger: Readonly<{
            source: "theme";
            key: "danger";
            alpha?: number;
        }>;
        readonly warning: Readonly<{
            source: "accent";
            key: "warning";
            alpha?: number;
        }>;
        readonly success: Readonly<{
            source: "accent";
            key: "success";
            alpha?: number;
        }>;
        readonly info: Readonly<{
            source: "accent";
            key: "info";
            alpha?: number;
        }>;
        readonly brand: Readonly<{
            source: "theme";
            key: "contentBrand";
            alpha?: number;
        }>;
        readonly subtle: Readonly<{
            source: "theme";
            key: "textSub";
            alpha?: number;
        }>;
    };
    readonly density: {
        readonly compact: {
            readonly oneLineMinHeight: 44;
            readonly twoLineMinHeight: 60;
            readonly paddingHorizontal: 8;
            readonly paddingVertical: 4;
        };
        readonly comfortable: {
            readonly oneLineMinHeight: 56;
            readonly twoLineMinHeight: 68;
            readonly paddingHorizontal: 8;
            readonly paddingVertical: 12;
        };
        readonly relaxed: {
            readonly oneLineMinHeight: number;
            readonly twoLineMinHeight: number;
            readonly paddingHorizontal: 8;
            readonly paddingVertical: 12;
        };
        readonly spacious: {
            readonly oneLineMinHeight: number;
            readonly twoLineMinHeight: number;
            readonly paddingHorizontal: 8;
            readonly paddingVertical: 16;
        };
    };
    readonly loading: {
        readonly titleWidthPercent: 60;
        readonly descriptionWidthPercent: 40;
        readonly trailingWidth: 32;
    };
    /**
     * Inline placement (2026-10-17 user decision, see `listRowSurfaceBleed`): the content box sits on the container's
     * content edge and the surface bleeds outward by `paddingHorizontal` — renderers draw the row with that padding and
     * the same negative inline margin, so the pressed fill keeps 8 of room beyond the text.
     */
    readonly surfaceBleed: 8;
    readonly gap: 12;
    readonly leadingSize: 40;
    /**
     * Frame geometry for the leading slot. The size was already declared here but
     * no renderer bound it, so every consumer re-derived the avatar box (radius,
     * clipping, centering) in product styles.
     */
    readonly leadingShapes: {
        readonly square: null;
        readonly circle: "full";
    };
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
    readonly leadingIcon: {
        readonly plate: {
            readonly size: 30;
            readonly radiusShare: 0.22;
            readonly glyphSize: 18;
            readonly strokeWidth: 2;
            readonly content: "#ffffff";
            readonly neutralBackground: Readonly<{
                source: "theme";
                key: "surfaceAccent";
                alpha?: number;
            }>;
            readonly neutralContent: Readonly<{
                source: "theme";
                key: "contentBrand";
                alpha?: number;
            }>;
        };
        readonly glyph: {
            readonly size: 20;
            readonly strokeWidth: 2;
            readonly defaultContent: Readonly<{
                source: "theme";
                key: "textBody";
                alpha?: number;
            }>;
            readonly dangerContent: Readonly<{
                source: "theme";
                key: "danger";
                alpha?: number;
            }>;
        };
    };
    readonly title: {
        readonly color: Readonly<{
            source: "theme";
            key: "textBody";
            alpha?: number;
        }>;
        readonly textVariant: "bodyLarge";
        readonly fontWeight: "500";
    };
    readonly description: {
        readonly color: Readonly<{
            source: "theme";
            key: "textMuted";
            alpha?: number;
        }>;
        readonly textVariant: "body";
    };
    /**
     * `textSize`: the type step of each text slot. `regular` is the `title` / `description` / `trailing` variants above;
     * `large` moves each one step up the type scale (2026-12-18 Utilverse QA round 18: a "목록 글씨 크게" 고치기 could
     * raise every Text on the screen except the rows, whose sizes only the recipe set). Row heights are minimums, so a
     * larger line grows the row instead of clipping it.
     */
    readonly textSizes: {
        readonly regular: {
            readonly title: "bodyLarge";
            readonly description: "body";
            readonly trailing: "body";
        };
        readonly large: {
            readonly title: "title";
            readonly description: "bodyLarge";
            readonly trailing: "bodyLarge";
        };
    };
    readonly trailing: {
        readonly textColor: Readonly<{
            source: "theme";
            key: "textMuted";
            alpha?: number;
        }>;
        readonly iconColor: Readonly<{
            source: "theme";
            key: "textWeak";
            alpha?: number;
        }>;
        readonly glyph: "sm";
        readonly textVariant: "body";
        readonly fontWeight: "500";
        readonly numericVariant: "tabular";
    };
    /**
     * Order inside the row command: leading → content → trailing → accessory; a `trailingAction` stays outside, after
     * it. The mark is decorative (the row's link/button role already says it is activatable), follows the reading
     * direction (`chevronEnd` mirrors in RTL) and sits `gap` after any trailing value, the iOS detail → chevron pairing.
     */
    readonly accessories: {
        readonly disclosure: {
            readonly icon: "chevronEnd";
            readonly glyph: "sm";
            readonly weight: "regular";
            readonly color: Readonly<{
                source: "theme";
                key: "textWeak";
                alpha?: number;
            }>;
            readonly gap: 8;
        };
    };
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
    readonly selectionMark: {
        readonly icon: "check";
        readonly glyph: "sm";
        readonly weight: "strong";
        readonly color: Readonly<{
            source: "theme";
            key: "contentBrand";
            alpha?: number;
        }>;
        readonly gap: 8;
    };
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
    readonly completed: {
        readonly titleColor: Readonly<{
            source: "theme";
            key: "textSub";
            alpha?: number;
        }>;
        readonly titleDecoration: "line-through";
    };
    readonly states: {
        /** Fill only: a row never changes size, or it would pull away from its neighbours. */
        readonly pressedBackground: Readonly<{
            source: "theme";
            key: "text";
            alpha?: number;
        }>;
        /** The fill is drawn over the row's surface bleed, so it is a rounded plate inside the card, not a full-width band. */
        readonly pressedRadius: "md";
        /** Extra inset of that plate from the row's edges: none, so 8 (`surfaceBleed`) stays beyond the text. */
        readonly pressedInset: 0;
        readonly disabledOpacity: 0.5;
    };
};
/**
 * `selected` marks the chosen value of a pick list; `completed` marks a done item of a checklist. A row is in one kind of
 * list, and both would claim the same command state (Native checked/selected, Web aria-pressed), so a row takes one.
 */
export declare function validateListRowCompletion(selected: boolean | undefined, completed: boolean | undefined): void;
/** The step of each text slot a row's `textSize` asks for. */
export declare function resolveListRowTextSteps(textSize: ListRowTextSize): Readonly<Record<"title" | "description" | "trailing", ListRowTextStep>>;
/**
 * The width, in the title's own em, that a ListRow title keeps beside a long value (2026-12-24 web sweep: an e-mail
 * address as the value left "로그인 이메일" one letter wide, six lines tall). The value takes its own width until the
 * title would go below this, then wraps. The estimate stays under the title's real width, so a row that fits on one line
 * never changes; a title that is not plain text has no floor.
 */
export declare function resolveListRowTitleFloor(title: unknown): number;
/**
 * ChoiceRow per-item picture (2026-10-23: utilverse's shell theme row showed ThemeArtwork per choice and so rebuilt
 * ListRow + Sheet + RadioGroup instead of ChoiceRow). The sheet draws each item's `leading` in the same box as the
 * row's ListRow leading (40, centered, clipped), so the selected art reads the same in the row and in the sheet.
 * When any item has a picture, items without one keep the empty box so every label starts on one line.
 */
export declare const choiceRowRecipe: {
    readonly itemLeading: {
        readonly size: 40;
        readonly align: "center";
    };
};
export declare function validateListRowTrailingAccessory(value: unknown): asserts value is ListRowTrailingAccessory;
export type AccordionDensity = "compact" | "comfortable";
export declare const accordionRecipe: {
    readonly slots: readonly ["root", "item", "header", "trigger", "title", "indicator", "panel", "divider"];
    readonly defaults: {
        readonly density: "comfortable";
        readonly allowsMultipleExpanded: false;
    };
    readonly density: {
        readonly compact: {
            readonly triggerMinHeight: 44;
            readonly paddingVertical: 8;
        };
        readonly comfortable: {
            readonly triggerMinHeight: 56;
            readonly paddingVertical: 12;
        };
    };
    readonly paddingHorizontal: 8;
    readonly gap: 12;
    readonly title: {
        readonly color: Readonly<{
            source: "theme";
            key: "textBody";
            alpha?: number;
        }>;
        readonly textVariant: "bodyLarge";
        readonly fontWeight: "500";
    };
    readonly indicator: {
        readonly color: Readonly<{
            source: "theme";
            key: "textMuted";
            alpha?: number;
        }>;
        readonly glyph: "sm";
    };
    readonly panel: {
        readonly color: Readonly<{
            source: "theme";
            key: "textBody";
            alpha?: number;
        }>;
        readonly textVariant: "body";
        readonly paddingBottom: 16;
        readonly paddingInlineStart: 8;
    };
    readonly divider: Readonly<{
        source: "theme";
        key: "border";
        alpha?: number;
    }>;
    readonly states: {
        readonly pressedBackground: Readonly<{
            source: "theme";
            key: "text";
            alpha?: number;
        }>;
        readonly focus: {
            readonly color: Readonly<{
                source: "theme";
                key: "contentBrand";
                alpha?: number;
            }>;
            readonly width: 2;
            readonly offset: 2;
        };
        readonly disabledOpacity: 0.5;
    };
    /** `enter` / `exit` as Collapsible. The flat fields repeat `enter` for API compatibility. */
    readonly transition: {
        readonly enter: {
            readonly duration: 200;
            readonly easing: "standard";
            readonly reducedMotion: "instant";
        };
        readonly exit: {
            readonly duration: 120;
            readonly easing: "standard";
            readonly reducedMotion: "instant";
        };
        readonly duration: 200;
        readonly easing: "standard";
        readonly reducedMotion: "instant";
    };
};
export type MenuItemTone = "neutral" | "danger";
export declare const menuRecipe: {
    readonly slots: readonly ["trigger", "content", "title", "viewport", "section", "sectionLabel", "item", "leading", "copy", "label", "description", "trailing", "shortcut", "indicator", "dangerIndicator", "separator"];
    readonly defaults: {
        readonly density: "comfortable";
        readonly itemTone: "neutral";
    };
    readonly presentations: {
        readonly grouped: {
            readonly maxWidth: 288;
            readonly padding: 12;
            readonly gap: 8;
            readonly rowHeight: 52;
        };
        readonly anchored: {
            readonly maxWidth: 280;
            readonly padding: 8;
            readonly gap: 8;
            readonly rowHeight: 48;
        };
        readonly bottom: {
            readonly maxWidth: 420;
            readonly padding: 0;
            readonly gap: 8;
            readonly rowHeight: 56;
        };
    };
    readonly surface: {
        readonly background: Readonly<{
            source: "theme";
            key: "bg";
            alpha?: number;
        }>;
        readonly border: Readonly<{
            source: "theme";
            key: "border";
            alpha?: number;
        }>;
        readonly borderWidth: 0;
        readonly darkBorderWidth: 1;
        readonly radius: "lg";
        readonly shadow: {
            readonly color: "#000000";
            readonly opacity: 0.12;
            readonly radius: 12;
            readonly offsetY: 4;
        };
        readonly padding: 8;
    };
    readonly density: {
        readonly compact: {
            readonly minHeight: 44;
            readonly paddingHorizontal: 12;
            readonly gap: 12;
            readonly radius: "md";
            readonly label: {
                readonly color: Readonly<{
                    source: "theme";
                    key: "textBody";
                    alpha?: number;
                }>;
                readonly textVariant: "body";
            };
            readonly description: {
                readonly color: Readonly<{
                    source: "theme";
                    key: "textMuted";
                    alpha?: number;
                }>;
                readonly textVariant: "label";
            };
            readonly highlightedBackground: Readonly<{
                source: "theme";
                key: "bg";
                alpha?: number;
            }>;
            readonly focus: {
                readonly color: Readonly<{
                    source: "theme";
                    key: "contentBrand";
                    alpha?: number;
                }>;
                readonly width: 2;
                readonly offset: 2;
            };
            readonly selectedBackground: Readonly<{
                source: "theme";
                key: "surfaceSelected";
                alpha?: number;
            }>;
            readonly selectedIndicator: Readonly<{
                source: "theme";
                key: "contentBrand";
                alpha?: number;
            }>;
            readonly danger: Readonly<{
                source: "theme";
                key: "danger";
                alpha?: number;
            }>;
        };
        readonly comfortable: {
            readonly minHeight: 56;
            readonly paddingHorizontal: 12;
            readonly gap: 12;
            readonly radius: "md";
            readonly label: {
                readonly color: Readonly<{
                    source: "theme";
                    key: "textBody";
                    alpha?: number;
                }>;
                readonly textVariant: "body";
            };
            readonly description: {
                readonly color: Readonly<{
                    source: "theme";
                    key: "textMuted";
                    alpha?: number;
                }>;
                readonly textVariant: "label";
            };
            readonly highlightedBackground: Readonly<{
                source: "theme";
                key: "bg";
                alpha?: number;
            }>;
            readonly focus: {
                readonly color: Readonly<{
                    source: "theme";
                    key: "contentBrand";
                    alpha?: number;
                }>;
                readonly width: 2;
                readonly offset: 2;
            };
            readonly selectedBackground: Readonly<{
                source: "theme";
                key: "surfaceSelected";
                alpha?: number;
            }>;
            readonly selectedIndicator: Readonly<{
                source: "theme";
                key: "contentBrand";
                alpha?: number;
            }>;
            readonly danger: Readonly<{
                source: "theme";
                key: "danger";
                alpha?: number;
            }>;
        };
    };
    readonly tones: {
        readonly neutral: Readonly<{
            source: "theme";
            key: "textBody";
            alpha?: number;
        }>;
        readonly danger: Readonly<{
            source: "theme";
            key: "danger";
            alpha?: number;
        }>;
    };
    readonly sectionLabel: {
        readonly color: Readonly<{
            source: "theme";
            key: "textMuted";
            alpha?: number;
        }>;
        readonly textVariant: "label";
        readonly paddingHorizontal: 12;
        readonly paddingVertical: 8;
    };
    readonly title: {
        readonly color: Readonly<{
            source: "theme";
            key: "textMuted";
            alpha?: number;
        }>;
        readonly textVariant: "label";
        readonly paddingHorizontal: 16;
        readonly paddingVertical: 8;
        readonly maxLines: 1;
    };
    readonly leading: {
        readonly color: Readonly<{
            source: "theme";
            key: "textMuted";
            alpha?: number;
        }>;
        readonly glyph: "sm";
    };
    readonly shortcut: {
        readonly color: Readonly<{
            source: "theme";
            key: "textMuted";
            alpha?: number;
        }>;
        readonly textVariant: "caption";
    };
    readonly indicator: {
        readonly color: Readonly<{
            source: "theme";
            key: "contentBrand";
            alpha?: number;
        }>;
        readonly glyph: "sm";
    };
    readonly separator: Readonly<{
        source: "theme";
        key: "border";
        alpha?: number;
    }>;
    readonly dangerIndicator: {
        readonly color: Readonly<{
            source: "theme";
            key: "danger";
            alpha?: number;
        }>;
        readonly glyph: "sm";
        readonly mark: "alert";
    };
    readonly minWidth: 220;
    readonly maxWidth: 320;
    readonly maxHeight: 360;
    readonly sideOffset: 8;
    readonly collisionPadding: 8;
    readonly states: {
        readonly disabledOpacity: 0.5;
    };
    readonly transition: {
        readonly enter: {
            readonly scaleFrom: 0.97;
            readonly duration: 120;
            readonly easing: "enter";
            readonly reducedMotion: "opacity";
        };
        readonly exit: {
            readonly duration: 80;
            readonly easing: "exit";
            readonly reducedMotion: "opacity";
        };
    };
};
export type MenuDensity = keyof typeof menuRecipe.density;
export type MenuPresentation = keyof typeof menuRecipe.presentations;
export type SelectSize = "medium" | "large";
export type SelectDensity = "compact" | "comfortable";
/**
 * Select is visually one field plus one collection, even though Web renders
 * the collection in a popover and Native renders it in a modal sheet.
 */
export declare const selectRecipe: {
    readonly slots: readonly ["root", "label", "trigger", "leading", "value", "placeholder", "busyIndicator", "indicator", "description", "error", "popover", "viewport", "section", "sectionLabel", "option", "optionLeading", "optionCopy", "optionLabel", "optionDescription", "selectionIndicator", "stateMessage"];
    readonly defaults: {
        readonly size: "medium";
        readonly density: "comfortable";
    };
    readonly adaptive: {
        readonly web: "popover";
        readonly native: "sheet";
    };
    readonly frame: {
        readonly background: Readonly<{
            source: "theme";
            key: "surface";
            alpha?: number;
        }>;
        readonly border: Readonly<{
            source: "theme";
            key: "borderControl";
            alpha?: number;
        }>;
        readonly focusBorder: Readonly<{
            source: "theme";
            key: "contentBrand";
            alpha?: number;
        }>;
        readonly invalidBorder: Readonly<{
            source: "theme";
            key: "danger";
            alpha?: number;
        }>;
        readonly radius: "md";
        readonly borderWidth: 1;
        readonly minHeight: 44;
        readonly paddingHorizontal: 16;
    };
    readonly sizes: {
        readonly medium: {
            readonly minHeight: 44;
            readonly paddingHorizontal: 16;
            readonly textVariant: "body";
            readonly glyph: "sm";
        };
        readonly large: {
            readonly minHeight: 56;
            readonly paddingHorizontal: 20;
            readonly textVariant: "bodyLarge";
            readonly glyph: "md";
        };
    };
    readonly support: {
        readonly label: {
            readonly color: Readonly<{
                source: "theme";
                key: "textBody";
                alpha?: number;
            }>;
            readonly textVariant: "body";
            readonly fontWeight: "500";
        };
        readonly hint: {
            readonly color: Readonly<{
                source: "theme";
                key: "textMuted";
                alpha?: number;
            }>;
            readonly textVariant: "label";
        };
        readonly error: {
            readonly color: Readonly<{
                source: "theme";
                key: "danger";
                alpha?: number;
            }>;
            readonly textVariant: "label";
        };
        readonly gap: 8;
    };
    readonly value: {
        readonly color: Readonly<{
            source: "theme";
            key: "textBody";
            alpha?: number;
        }>;
        readonly placeholderColor: Readonly<{
            source: "theme";
            key: "textMuted";
            alpha?: number;
        }>;
        readonly gap: 12;
    };
    readonly leading: {
        readonly color: Readonly<{
            source: "theme";
            key: "textMuted";
            alpha?: number;
        }>;
    };
    readonly indicator: {
        readonly color: Readonly<{
            source: "theme";
            key: "textMuted";
            alpha?: number;
        }>;
    };
    readonly busyIndicator: {
        readonly color: Readonly<{
            source: "theme";
            key: "contentBrand";
            alpha?: number;
        }>;
        readonly glyph: "sm";
    };
    readonly popover: {
        readonly minWidth: 220;
        readonly maxWidth: 420;
        readonly maxHeight: 360;
        readonly sideOffset: 8;
        readonly collisionPadding: 8;
        readonly background: Readonly<{
            source: "theme";
            key: "bg";
            alpha?: number;
        }>;
        readonly border: Readonly<{
            source: "theme";
            key: "border";
            alpha?: number;
        }>;
        readonly borderWidth: 0;
        readonly darkBorderWidth: 1;
        readonly radius: "lg";
        readonly shadow: {
            readonly color: "#000000";
            readonly opacity: 0.12;
            readonly radius: 12;
            readonly offsetY: 4;
        };
        readonly padding: 8;
    };
    readonly density: {
        readonly compact: {
            readonly minHeight: 44;
            readonly paddingHorizontal: 12;
            readonly gap: 12;
            readonly radius: "md";
            readonly label: {
                readonly color: Readonly<{
                    source: "theme";
                    key: "textBody";
                    alpha?: number;
                }>;
                readonly textVariant: "body";
            };
            readonly description: {
                readonly color: Readonly<{
                    source: "theme";
                    key: "textMuted";
                    alpha?: number;
                }>;
                readonly textVariant: "label";
            };
            readonly highlightedBackground: Readonly<{
                source: "theme";
                key: "bg";
                alpha?: number;
            }>;
            readonly focus: {
                readonly color: Readonly<{
                    source: "theme";
                    key: "contentBrand";
                    alpha?: number;
                }>;
                readonly width: 2;
                readonly offset: 2;
            };
            readonly selectedBackground: Readonly<{
                source: "theme";
                key: "surfaceSelected";
                alpha?: number;
            }>;
            readonly selectedIndicator: Readonly<{
                source: "theme";
                key: "contentBrand";
                alpha?: number;
            }>;
            readonly danger: Readonly<{
                source: "theme";
                key: "danger";
                alpha?: number;
            }>;
        };
        readonly comfortable: {
            readonly minHeight: 56;
            readonly paddingHorizontal: 12;
            readonly gap: 12;
            readonly radius: "md";
            readonly label: {
                readonly color: Readonly<{
                    source: "theme";
                    key: "textBody";
                    alpha?: number;
                }>;
                readonly textVariant: "body";
            };
            readonly description: {
                readonly color: Readonly<{
                    source: "theme";
                    key: "textMuted";
                    alpha?: number;
                }>;
                readonly textVariant: "label";
            };
            readonly highlightedBackground: Readonly<{
                source: "theme";
                key: "bg";
                alpha?: number;
            }>;
            readonly focus: {
                readonly color: Readonly<{
                    source: "theme";
                    key: "contentBrand";
                    alpha?: number;
                }>;
                readonly width: 2;
                readonly offset: 2;
            };
            readonly selectedBackground: Readonly<{
                source: "theme";
                key: "surfaceSelected";
                alpha?: number;
            }>;
            readonly selectedIndicator: Readonly<{
                source: "theme";
                key: "contentBrand";
                alpha?: number;
            }>;
            readonly danger: Readonly<{
                source: "theme";
                key: "danger";
                alpha?: number;
            }>;
        };
    };
    readonly sectionLabel: {
        readonly color: Readonly<{
            source: "theme";
            key: "textMuted";
            alpha?: number;
        }>;
        readonly textVariant: "label";
        readonly paddingHorizontal: 12;
        readonly paddingVertical: 8;
    };
    readonly optionLeading: {
        readonly color: Readonly<{
            source: "theme";
            key: "textMuted";
            alpha?: number;
        }>;
        readonly glyph: "sm";
    };
    readonly optionLabel: {
        readonly fontWeight: "500";
    };
    readonly selectionIndicator: {
        readonly color: Readonly<{
            source: "theme";
            key: "contentBrand";
            alpha?: number;
        }>;
        readonly glyph: "sm";
    };
    readonly stateMessage: {
        readonly color: Readonly<{
            source: "theme";
            key: "textMuted";
            alpha?: number;
        }>;
        readonly textVariant: "body";
        readonly minHeight: 44;
        readonly paddingHorizontal: 12;
        readonly paddingVertical: 12;
    };
    readonly states: {
        readonly hoverBackground: Readonly<{
            source: "theme";
            key: "text";
            alpha?: number;
        }>;
        readonly pressedBackground: Readonly<{
            source: "theme";
            key: "text";
            alpha?: number;
        }>;
        readonly focus: {
            readonly color: Readonly<{
                source: "theme";
                key: "contentBrand";
                alpha?: number;
            }>;
            readonly width: 2;
            readonly offset: 2;
        };
        readonly invalidBorder: Readonly<{
            source: "theme";
            key: "danger";
            alpha?: number;
        }>;
        readonly disabledOpacity: 0.5;
    };
    readonly transition: {
        readonly web: {
            readonly enter: {
                readonly scaleFrom: 0.97;
                readonly duration: 120;
                readonly easing: "enter";
                readonly reducedMotion: "opacity";
            };
            readonly exit: {
                readonly duration: 80;
                readonly easing: "exit";
                readonly reducedMotion: "opacity";
            };
        };
        readonly native: {
            readonly enter: {
                readonly duration: 200;
                readonly easing: "enter";
                readonly reducedMotion: "opacity";
            };
            readonly exit: {
                readonly duration: 160;
                readonly easing: "exit";
                readonly reducedMotion: "opacity";
            };
        };
    };
};
/** Editable input anatomy layered on the exact same collection grammar. */
export declare const comboboxRecipe: {
    readonly slots: readonly ["root", "label", "field", "leading", "input", "indicator", "clear", "loadingIndicator", "description", "error", "popover", "viewport", "section", "sectionLabel", "option", "optionLeading", "optionCopy", "optionLabel", "optionDescription", "selectionIndicator", "stateMessage"];
    readonly defaults: {
        readonly size: "medium";
        readonly density: "comfortable";
    };
    readonly adaptive: {
        readonly web: "popover";
        readonly native: "sheet";
    };
    readonly frame: {
        readonly background: Readonly<{
            source: "theme";
            key: "surface";
            alpha?: number;
        }>;
        readonly border: Readonly<{
            source: "theme";
            key: "borderControl";
            alpha?: number;
        }>;
        readonly focusBorder: Readonly<{
            source: "theme";
            key: "contentBrand";
            alpha?: number;
        }>;
        readonly invalidBorder: Readonly<{
            source: "theme";
            key: "danger";
            alpha?: number;
        }>;
        readonly radius: "md";
        readonly borderWidth: 1;
        readonly minHeight: 44;
        readonly paddingHorizontal: 16;
    };
    readonly sizes: {
        readonly medium: {
            readonly minHeight: 44;
            readonly paddingHorizontal: 16;
            readonly textVariant: "body";
            readonly glyph: "sm";
        };
        readonly large: {
            readonly minHeight: 56;
            readonly paddingHorizontal: 20;
            readonly textVariant: "bodyLarge";
            readonly glyph: "md";
        };
    };
    readonly support: {
        readonly label: {
            readonly color: Readonly<{
                source: "theme";
                key: "textBody";
                alpha?: number;
            }>;
            readonly textVariant: "body";
            readonly fontWeight: "500";
        };
        readonly hint: {
            readonly color: Readonly<{
                source: "theme";
                key: "textMuted";
                alpha?: number;
            }>;
            readonly textVariant: "label";
        };
        readonly error: {
            readonly color: Readonly<{
                source: "theme";
                key: "danger";
                alpha?: number;
            }>;
            readonly textVariant: "label";
        };
        readonly gap: 8;
    };
    readonly input: {
        readonly color: Readonly<{
            source: "theme";
            key: "textBody";
            alpha?: number;
        }>;
        readonly placeholderColor: Readonly<{
            source: "theme";
            key: "textMuted";
            alpha?: number;
        }>;
        readonly gap: 12;
    };
    readonly leading: {
        readonly color: Readonly<{
            source: "theme";
            key: "textMuted";
            alpha?: number;
        }>;
    };
    readonly indicator: {
        readonly color: Readonly<{
            source: "theme";
            key: "textMuted";
            alpha?: number;
        }>;
    };
    readonly clear: {
        readonly diameter: 36;
        readonly hitSlop: 4;
        readonly glyph: "xs";
        readonly color: Readonly<{
            source: "theme";
            key: "textMuted";
            alpha?: number;
        }>;
    };
    readonly loadingIndicator: {
        readonly color: Readonly<{
            source: "theme";
            key: "contentBrand";
            alpha?: number;
        }>;
        readonly glyph: "sm";
    };
    readonly popover: {
        readonly minWidth: 220;
        readonly maxWidth: 420;
        readonly maxHeight: 360;
        readonly sideOffset: 8;
        readonly collisionPadding: 8;
        readonly background: Readonly<{
            source: "theme";
            key: "bg";
            alpha?: number;
        }>;
        readonly border: Readonly<{
            source: "theme";
            key: "border";
            alpha?: number;
        }>;
        readonly borderWidth: 0;
        readonly darkBorderWidth: 1;
        readonly radius: "lg";
        readonly shadow: {
            readonly color: "#000000";
            readonly opacity: 0.12;
            readonly radius: 12;
            readonly offsetY: 4;
        };
        readonly padding: 8;
    };
    readonly density: {
        readonly compact: {
            readonly minHeight: 44;
            readonly paddingHorizontal: 12;
            readonly gap: 12;
            readonly radius: "md";
            readonly label: {
                readonly color: Readonly<{
                    source: "theme";
                    key: "textBody";
                    alpha?: number;
                }>;
                readonly textVariant: "body";
            };
            readonly description: {
                readonly color: Readonly<{
                    source: "theme";
                    key: "textMuted";
                    alpha?: number;
                }>;
                readonly textVariant: "label";
            };
            readonly highlightedBackground: Readonly<{
                source: "theme";
                key: "bg";
                alpha?: number;
            }>;
            readonly focus: {
                readonly color: Readonly<{
                    source: "theme";
                    key: "contentBrand";
                    alpha?: number;
                }>;
                readonly width: 2;
                readonly offset: 2;
            };
            readonly selectedBackground: Readonly<{
                source: "theme";
                key: "surfaceSelected";
                alpha?: number;
            }>;
            readonly selectedIndicator: Readonly<{
                source: "theme";
                key: "contentBrand";
                alpha?: number;
            }>;
            readonly danger: Readonly<{
                source: "theme";
                key: "danger";
                alpha?: number;
            }>;
        };
        readonly comfortable: {
            readonly minHeight: 56;
            readonly paddingHorizontal: 12;
            readonly gap: 12;
            readonly radius: "md";
            readonly label: {
                readonly color: Readonly<{
                    source: "theme";
                    key: "textBody";
                    alpha?: number;
                }>;
                readonly textVariant: "body";
            };
            readonly description: {
                readonly color: Readonly<{
                    source: "theme";
                    key: "textMuted";
                    alpha?: number;
                }>;
                readonly textVariant: "label";
            };
            readonly highlightedBackground: Readonly<{
                source: "theme";
                key: "bg";
                alpha?: number;
            }>;
            readonly focus: {
                readonly color: Readonly<{
                    source: "theme";
                    key: "contentBrand";
                    alpha?: number;
                }>;
                readonly width: 2;
                readonly offset: 2;
            };
            readonly selectedBackground: Readonly<{
                source: "theme";
                key: "surfaceSelected";
                alpha?: number;
            }>;
            readonly selectedIndicator: Readonly<{
                source: "theme";
                key: "contentBrand";
                alpha?: number;
            }>;
            readonly danger: Readonly<{
                source: "theme";
                key: "danger";
                alpha?: number;
            }>;
        };
    };
    readonly sectionLabel: {
        readonly color: Readonly<{
            source: "theme";
            key: "textMuted";
            alpha?: number;
        }>;
        readonly textVariant: "label";
        readonly paddingHorizontal: 12;
        readonly paddingVertical: 8;
    };
    readonly optionLeading: {
        readonly color: Readonly<{
            source: "theme";
            key: "textMuted";
            alpha?: number;
        }>;
        readonly glyph: "sm";
    };
    readonly optionLabel: {
        readonly fontWeight: "500";
    };
    readonly selectionIndicator: {
        readonly color: Readonly<{
            source: "theme";
            key: "contentBrand";
            alpha?: number;
        }>;
        readonly glyph: "sm";
    };
    readonly stateMessage: {
        readonly color: Readonly<{
            source: "theme";
            key: "textMuted";
            alpha?: number;
        }>;
        readonly textVariant: "body";
        readonly minHeight: 44;
        readonly paddingHorizontal: 12;
        readonly paddingVertical: 12;
    };
    readonly states: {
        readonly hoverBackground: Readonly<{
            source: "theme";
            key: "text";
            alpha?: number;
        }>;
        readonly pressedBackground: Readonly<{
            source: "theme";
            key: "text";
            alpha?: number;
        }>;
        readonly focus: {
            readonly color: Readonly<{
                source: "theme";
                key: "contentBrand";
                alpha?: number;
            }>;
            readonly width: 2;
            readonly offset: 2;
        };
        readonly invalidBorder: Readonly<{
            source: "theme";
            key: "danger";
            alpha?: number;
        }>;
        readonly disabledOpacity: 0.5;
    };
    readonly transition: {
        readonly web: {
            readonly enter: {
                readonly scaleFrom: 0.97;
                readonly duration: 120;
                readonly easing: "enter";
                readonly reducedMotion: "opacity";
            };
            readonly exit: {
                readonly duration: 80;
                readonly easing: "exit";
                readonly reducedMotion: "opacity";
            };
        };
        readonly native: {
            readonly enter: {
                readonly duration: 200;
                readonly easing: "enter";
                readonly reducedMotion: "opacity";
            };
            readonly exit: {
                readonly duration: 160;
                readonly easing: "exit";
                readonly reducedMotion: "opacity";
            };
        };
    };
};
export declare const segmentedControlRecipe: {
    readonly text: {
        readonly gap: 16;
        readonly indicatorWidth: 16;
        readonly indicatorHeight: 2;
        readonly indicatorRadius: 999;
        readonly minHeight: 44;
        readonly labelGap: 4;
        readonly regular: {
            readonly idle: "400";
            readonly selected: "600";
        };
        readonly strong: {
            readonly idle: "500";
            readonly selected: "700";
        };
    };
    readonly slots: readonly ["root", "item", "label", "indicator"];
    readonly defaults: {
        readonly size: "medium";
        readonly selectionMotion: "slide";
    };
    /** Spring that carries the thumb (`spring.move`). Selection itself changes at once. */
    readonly indicatorSpring: "move";
    readonly selectedBrand: {
        readonly background: Readonly<{
            source: "theme";
            key: "primary";
            alpha?: number;
        }>;
        readonly content: Readonly<{
            source: "theme";
            key: "onPrimary";
            alpha?: number;
        }>;
    };
    readonly pills: {
        readonly textVariant: "label";
        readonly paddingHorizontal: {
            readonly small: 12;
            readonly medium: 16;
        };
        readonly gap: 8;
        readonly radius: 999;
        readonly inset: 4;
        readonly minHeight: 44;
        readonly background: Readonly<{
            source: "theme";
            key: "surfaceSelected";
            alpha?: number;
        }>;
        readonly border: Readonly<{
            source: "theme";
            key: "border";
            alpha?: number;
        }>;
        readonly borderWidth: 1;
        readonly selectedBackground: Readonly<{
            source: "theme";
            key: "primary";
            alpha?: number;
        }>;
        readonly selectedContent: Readonly<{
            source: "theme";
            key: "onPrimary";
            alpha?: number;
        }>;
        /**
         * Pills are content-width, so large text keeps the row: it wraps inside a block and stays one line
         * inside a horizontal scroller (SearchScreen `filtersOverflow="scroll"`, a product rail). `adaptive`
         * stacking is for the equal-width connected track only. Stacking pills too turned a seven-theme
         * filter rail into a ~440pt column at accessibility-large (utilverse 1.13.0 adoption, 2026-10-06),
         * and the product swapped in a Select to escape it. Rejected: a pills-only scroll prop, because
         * the host already owns the rail and a second scroller inside it would nest horizontal scrolling.
         */
        readonly largeTextLayout: "wrap";
    };
    readonly adaptive: {
        readonly largeTextLayout: "stacked";
        readonly stackAtFontScale: 1.6;
    };
    readonly container: {
        readonly background: Readonly<{
            source: "theme";
            key: "surfaceSelected";
            alpha?: number;
        }>;
        readonly border: Readonly<{
            source: "theme";
            key: "border";
            alpha?: number;
        }>;
        readonly borderWidth: 1;
        readonly radius: "full";
        readonly padding: 2;
        readonly gap: 4;
    };
    /**
     * `height` is the connected control's outer height (track border + padding included) and matches the Button /
     * IconButton / Chip height of the same size step, so a segmented control and a chip in one row line up.
     * `minHeight` is the option inside the track (height − 2 × (`container.padding` + `container.borderWidth`)) and `hitSlop` extends each
     * option vertically to the 44 touch target. Before 2026-10-17 `minHeight` was the option itself, so the track
     * drew 46/54 next to 36/44 chips and buttons (DiscoveryGallery sort row, user request "높이 맞춰").
     */
    readonly sizes: {
        readonly small: {
            readonly height: 36;
            readonly minHeight: number;
            readonly hitSlop: number;
            readonly paddingHorizontal: 12;
            readonly textVariant: "label";
        };
        readonly medium: {
            readonly height: 44;
            readonly minHeight: number;
            readonly hitSlop: number;
            readonly paddingHorizontal: 16;
            readonly textVariant: "body";
        };
    };
    readonly item: {
        readonly radius: "full";
        readonly gap: 4;
        readonly idleContent: Readonly<{
            source: "theme";
            key: "textMuted";
            alpha?: number;
        }>;
        readonly fontWeight: "500";
        /**
         * The thumb is an object on the groove: lift, brand copy and one weight step say which option is held, so no ring is
         * needed. Read through `resolveSegmentedThumb`; a dark theme has no surface lighter than its groove.
         */
        readonly selectedBackground: Readonly<{
            source: "theme";
            key: "surface";
            alpha?: number;
        }>;
        readonly selectedContent: Readonly<{
            source: "theme";
            key: "contentBrand";
            alpha?: number;
        }>;
        /** Share of `text` mixed over the groove for the dark thumb. */
        readonly selectedDarkShare: 0.18;
        readonly thumbShadow: {
            readonly color: "#000000";
            readonly opacity: 0.2;
            readonly radius: 3;
            readonly offsetY: 1;
            readonly elevation: 2;
        };
        /** Kept for API compatibility; `selectedBorderWidth` 0 draws nothing. */
        readonly selectedBorder: Readonly<{
            source: "theme";
            key: "contentBrand";
            alpha?: number;
        }>;
        readonly selectedBorderWidth: 0;
        readonly selectedFontWeight: "600";
        readonly focusRing: Readonly<{
            source: "theme";
            key: "contentBrand";
            alpha?: number;
        }>;
        readonly pressedOpacity: 0.86;
        readonly disabledOpacity: 0.5;
    };
};
/**
 * Corners of a groove of options and of one option in it (SegmentedControl, ToggleGroup): capsules beside capsule
 * buttons, the theme's own corners where buttons keep theirs (`resolveDefaultButtonShape`).
 */
export declare function resolveOptionCorners(radii?: Readonly<Record<keyof typeof radius, number>>): Readonly<{
    container: number;
    item: number;
}>;
/** Thumb of the connected SegmentedControl: its plate and the copy that reads on it. */
export declare function resolveSegmentedThumb(theme: ResolvedTheme, palette: Readonly<ThemeColors>): Readonly<{
    background: string;
    content: string;
}>;
export declare const switchRecipe: {
    readonly rowLabelTextVariant: "body";
    readonly slots: readonly ["root", "track", "thumb", "label", "description"];
    readonly defaults: {
        readonly size: "medium";
    };
    readonly presentationDefaults: {
        readonly web: "row";
        readonly native: "row";
    };
    readonly minTouchTarget: 44;
    /** Spring that carries the thumb (`spring.move`). */
    readonly thumbSpring: "move";
    /** Every outline of the track and thumb. The off track is a plate of its own now, so nothing needs a line. */
    readonly borderWidth: 0;
    readonly thumbShadow: {
        readonly color: "#000000";
        readonly opacity: 0.2;
        readonly radius: 3;
        readonly offsetY: 1;
        readonly elevation: 2;
    };
    /** Below this a white thumb is lost on its track (`resolveSwitchThumbColor`). Its place and the track colour say the rest. */
    readonly thumbMinimumContrast: 1.8;
    readonly stackedTextScale: 1.6;
    readonly sizes: {
        readonly small: {
            readonly width: 44;
            readonly height: 26;
            readonly thumb: 22;
            readonly inset: 2;
        };
        readonly medium: {
            readonly width: 48;
            readonly height: 28;
            readonly thumb: 24;
            readonly inset: 2;
        };
    };
    readonly colors: {
        readonly trackOff: Readonly<{
            source: "theme";
            key: "borderControl";
            alpha?: number;
        }>;
        readonly trackOffBorder: Readonly<{
            source: "theme";
            key: "borderControl";
            alpha?: number;
        }>;
        readonly trackOn: Readonly<{
            source: "theme";
            key: "primary";
            alpha?: number;
        }>;
        readonly trackOnBorder: Readonly<{
            source: "theme";
            key: "primary";
            alpha?: number;
        }>;
        readonly thumbOff: Readonly<{
            source: "fixed";
            key: `#${string}`;
            alpha?: number;
        }>;
        readonly thumbOffBorder: Readonly<{
            source: "fixed";
            key: `#${string}`;
            alpha?: number;
        }>;
        readonly thumbOn: Readonly<{
            source: "fixed";
            key: `#${string}`;
            alpha?: number;
        }>;
        readonly trackOffDisabled: Readonly<{
            source: "theme";
            key: "border";
            alpha?: number;
        }>;
        readonly trackOffBorderDisabled: Readonly<{
            source: "theme";
            key: "border";
            alpha?: number;
        }>;
        readonly trackOnDisabled: {
            readonly alpha: 0.38;
            readonly source: "theme";
            readonly key: "primary";
        };
        readonly trackOnBorderDisabled: {
            readonly alpha: 0.38;
            readonly source: "theme";
            readonly key: "primary";
        };
        readonly thumbDisabled: Readonly<{
            source: "fixed";
            key: `#${string}`;
            alpha?: number;
        }>;
        readonly thumbDisabledBorder: Readonly<{
            source: "fixed";
            key: `#${string}`;
            alpha?: number;
        }>;
    };
    readonly states: {
        readonly disabledOpacity: 0.5;
        readonly pressedOpacity: 0.86;
    };
    readonly rowMinHeight: 44;
    readonly rowPaddingVertical: 8;
    readonly rowTwoLineMinHeight: number;
};
/**
 * The switch thumb: white in both themes, unless the product's plate under it is itself so light that a white thumb
 * disappears (a mono or lemon dark theme paints `primary` near white: 1.1:1, so on and off looked the same). There it
 * takes the ink the palette already guarantees on that plate: `onPrimary` when on, the page colour when off.
 */
export declare function resolveSwitchThumbColor(checked: boolean, palette: ColorReferencePalette): string;
export type SelectionControlKind = "checkbox" | "radio";
export declare const selectionControlRecipe: {
    readonly slots: readonly ["root", "control", "indicator", "leading", "content", "label", "description"];
    readonly defaults: {
        readonly kind: "checkbox";
        readonly size: "medium";
        readonly presentation: "card";
    };
    readonly sizes: {
        readonly small: {
            readonly rowMinHeight: 44;
            readonly control: 20;
            readonly hitSlop: 12;
            readonly glyph: "xs";
            readonly gap: 8;
            readonly paddingHorizontal: 12;
            readonly paddingVertical: 8;
            readonly labelVariant: "label";
            readonly descriptionVariant: "caption";
        };
        readonly medium: {
            readonly rowMinHeight: 56;
            readonly control: 24;
            readonly hitSlop: 10;
            readonly glyph: "sm";
            readonly gap: 12;
            readonly paddingHorizontal: 16;
            readonly paddingVertical: 12;
            readonly labelVariant: "body";
            readonly descriptionVariant: "label";
        };
    };
    readonly shapes: {
        readonly checkbox: "sm";
        readonly radio: "full";
    };
    readonly indicatorBorderWidth: 2;
    readonly presentations: {
        readonly chips: {
            readonly background: Readonly<{
                source: "theme";
                key: "surfaceSelected";
                alpha?: number;
            }>;
            readonly border: Readonly<{
                source: "theme";
                key: "border";
                alpha?: number;
            }>;
            readonly borderWidth: 1;
            readonly radius: "full";
            readonly useSizePadding: true;
            readonly selectedFill: false;
            readonly labelColor: null;
        };
        readonly plain: {
            readonly background: null;
            readonly border: null;
            readonly borderWidth: 0;
            readonly radius: "md";
            readonly useSizePadding: false;
            readonly selectedFill: false;
            readonly labelColor: null;
        };
        readonly card: {
            readonly background: Readonly<{
                source: "theme";
                key: "bg";
                alpha?: number;
            }>;
            readonly border: Readonly<{
                source: "theme";
                key: "border";
                alpha?: number;
            }>;
            readonly borderWidth: 1;
            readonly radius: "md";
            readonly useSizePadding: true;
            readonly selectedFill: true;
            readonly labelColor: null;
        };
        readonly grouped: {
            readonly background: null;
            readonly border: null;
            readonly borderWidth: 0;
            readonly radius: "lg";
            readonly useSizePadding: true;
            readonly selectedFill: false;
            readonly labelColor: Readonly<{
                source: "theme";
                key: "text";
                alpha?: number;
            }>;
        };
    };
    readonly label: {
        readonly color: Readonly<{
            source: "theme";
            key: "textBody";
            alpha?: number;
        }>;
        readonly fontWeight: "500";
        readonly checkedFontWeight: "600";
    };
    readonly leading: {
        readonly size: "md";
        readonly color: Readonly<{
            source: "theme";
            key: "textMuted";
            alpha?: number;
        }>;
    };
    readonly description: {
        readonly color: Readonly<{
            source: "theme";
            key: "textMuted";
            alpha?: number;
        }>;
    };
    readonly indicators: {
        readonly checkbox: {
            readonly checked: "check";
            readonly mixed: "dash";
        };
        readonly radio: {
            readonly checked: "dot";
            readonly mixed: null;
        };
    };
    readonly radioDotRatio: 0.42;
    readonly states: {
        readonly idleBackground: Readonly<{
            source: "theme";
            key: "bg";
            alpha?: number;
        }>;
        readonly idleBorder: Readonly<{
            source: "theme";
            key: "textMuted";
            alpha?: number;
        }>;
        readonly checkedBackground: Readonly<{
            source: "theme";
            key: "primary";
            alpha?: number;
        }>;
        readonly checkedBorder: Readonly<{
            source: "theme";
            key: "contentBrand";
            alpha?: number;
        }>;
        readonly indicator: Readonly<{
            source: "theme";
            key: "onPrimary";
            alpha?: number;
        }>;
        readonly selectedBrand: {
            readonly background: Readonly<{
                source: "theme";
                key: "primary";
                alpha?: number;
            }>;
            readonly content: Readonly<{
                source: "theme";
                key: "onPrimary";
                alpha?: number;
            }>;
        };
        readonly selectedBackground: Readonly<{
            source: "theme";
            key: "surfaceSelected";
            alpha?: number;
        }>;
        readonly selectedBorder: Readonly<{
            source: "theme";
            key: "contentBrand";
            alpha?: number;
        }>;
        readonly hoverBackground: Readonly<{
            source: "theme";
            key: "text";
            alpha?: number;
        }>;
        readonly pressedBackground: Readonly<{
            source: "theme";
            key: "text";
            alpha?: number;
        }>;
        readonly invalidBorder: Readonly<{
            source: "theme";
            key: "danger";
            alpha?: number;
        }>;
        readonly focus: {
            readonly color: Readonly<{
                source: "theme";
                key: "contentBrand";
                alpha?: number;
            }>;
            readonly width: 2;
            readonly offset: 2;
        };
        readonly disabledOpacity: 0.5;
    };
};
/**
 * Persistent top-level navigation. The recipe reserves an optional center gap
 * for a sibling primary action but never treats that action as a destination.
 */
export declare const bottomNavigationRecipe: {
    readonly slots: readonly ["root", "surface", "list", "item", "indicator", "icon", "label", "badge"];
    readonly defaults: {
        readonly presentation: "bar";
        readonly distribution: "equal";
        readonly density: "regular";
    };
    readonly selectionCapsule: {
        readonly background: Readonly<{
            source: "theme";
            key: "surfaceSelected";
            alpha?: number;
        }>;
        readonly content: Readonly<{
            source: "theme";
            key: "contentBrand";
            alpha?: number;
        }>;
    };
    readonly selectionTile: {
        readonly background: Readonly<{
            source: "theme";
            key: "surfaceAccent";
            alpha?: number;
        }>;
        readonly neutralBackground: Readonly<{
            source: "theme";
            key: "surface";
            alpha?: number;
        }>;
        readonly selectedBackground: Readonly<{
            source: "theme";
            key: "primary";
            alpha?: number;
        }>;
        readonly selectedContent: Readonly<{
            source: "theme";
            key: "onPrimary";
            alpha?: number;
        }>;
        readonly padding: 4;
        readonly gap: 4;
        readonly radius: "lg";
    };
    /**
     * Opt-in thick plank for tile selection (Spint wooden sign, 2026-10-13). The
     * lower edges replace the floating shadow so the bar reads as one flat object.
     * The selected edge darkens the brand fill with `interaction.depth` because no
     * palette role names a "pressed brand" shade.
     */
    readonly raisedSurface: {
        readonly background: Readonly<{
            source: "theme";
            key: "surfaceAlt";
            alpha?: number;
        }>;
        readonly border: Readonly<{
            source: "theme";
            key: "borderControl";
            alpha?: number;
        }>;
        readonly depth: 4;
        readonly selectedDepth: 3;
        readonly selectedDepthColor: Readonly<{
            source: "theme";
            key: "text";
            alpha?: number;
        }>;
    };
    /**
     * Raised center destination (`prominent` item, Diairy write tab, 2026-10-18). The circle is the bar
     * height plus one 4pt step so it outranks the 40pt indicators beside it. Renderers lift it by
     * `diameter - indicator.minHeight` so its label stays on the same line as the other labels. It keeps brand
     * fill in both states because a dimmed circle would read as a large idle icon, not the product's main entry;
     * selection evidence stays on the label (weight and color), as for other items.
     */
    readonly prominentDestination: {
        readonly diameter: number;
        readonly icon: "lg";
        readonly background: Readonly<{
            source: "theme";
            key: "primary";
            alpha?: number;
        }>;
        readonly content: Readonly<{
            source: "theme";
            key: "onPrimary";
            alpha?: number;
        }>;
        readonly shadow: {
            readonly color: "#000000";
            readonly opacity: 0.12;
            readonly radius: 12;
            readonly offsetY: 4;
        };
    };
    /**
     * App-icon slots for `configuration.iconSize` (Utilverse dock artwork, 2026-10-18). `standard` keeps the
     * density glyph; 44 is the minimum touch target and 52 the bar height, the sizes the dock used.
     */
    readonly iconSizes: {
        readonly large: 44;
        readonly xlarge: 52;
    };
    /**
     * Floating frames for `configuration.shape` (Utilverse home shells, 2026-10-18). `surfacePadding` is the inner
     * gap between the frame and the destination row; the two tighter frames pair with `density: "compact"` for the
     * desktop-shell docks. Radii are theme radius tokens, so a design profile's radius scale still applies.
     * `standard` is absent on purpose: it keeps `presentations.floating`.
     */
    readonly shapes: {
        readonly rounded: {
            readonly radius: "xl";
            readonly surfacePadding: 8;
        };
        readonly pill: {
            readonly radius: "full";
            readonly surfacePadding: 8;
        };
        readonly compact: {
            readonly radius: "lg";
            readonly surfacePadding: 4;
        };
        readonly square: {
            readonly radius: "sm";
            readonly surfacePadding: 4;
        };
    };
    /**
     * Round frame for the renderer `leadingAction` slot beside a capsule (Utilverse "back to home", 2026-12-07). It
     * repeats `presentations.capsule` paint (surface, hairline, floating shadow) at the capsule's own height, so the
     * frame and the capsule read as a pair instead of a product-drawn circle that drifts from the bar in dark mode or a
     * profile. The product supplies the control inside (an icon-only `IconButton`) and owns its accessible name.
     */
    readonly leadingAction: {
        readonly radius: "full";
        readonly gap: 8;
    };
    readonly adaptive: {
        readonly web: "fixed-compact-viewport";
        readonly native: "navigator-tab-bar";
    };
    readonly presentations: {
        readonly capsule: {
            readonly background: Readonly<{
                source: "theme";
                key: "surface";
                alpha?: number;
            }>;
            readonly border: Readonly<{
                source: "theme";
                key: "border";
                alpha?: number;
            }>;
            readonly borderWidth: 0;
            readonly darkBorderWidth: 1;
            readonly borderEdges: readonly ["all"];
            readonly radius: "full";
            readonly shadow: {
                readonly color: "#000000";
                readonly opacity: 0.12;
                readonly radius: 12;
                readonly offsetY: 4;
            };
            readonly maxWidth: 480;
            readonly contentMaxWidth: null;
            readonly outerPaddingHorizontal: 16;
            readonly outerPaddingTop: 8;
        };
        readonly bar: {
            readonly background: Readonly<{
                source: "theme";
                key: "bg";
                alpha?: number;
            }>;
            readonly border: Readonly<{
                source: "theme";
                key: "border";
                alpha?: number;
            }>;
            readonly borderWidth: 1;
            readonly borderEdges: readonly ["block-start"];
            readonly radius: null;
            readonly shadow: null;
            readonly maxWidth: null;
            /**
             * The bar surface and its top edge span the viewport, but the destinations stay in a centered 480 column
             * (the capsule width): on a 1280 desktop two items otherwise sat at opposite screen edges (2026-10-17 review D8).
             */
            readonly contentMaxWidth: 480;
            readonly outerPaddingHorizontal: 0;
            readonly outerPaddingTop: 0;
        };
        readonly floating: {
            readonly background: Readonly<{
                source: "theme";
                key: "bg";
                alpha?: number;
            }>;
            readonly border: Readonly<{
                source: "theme";
                key: "border";
                alpha?: number;
            }>;
            readonly borderWidth: 0;
            readonly darkBorderWidth: 1;
            readonly borderEdges: readonly ["all"];
            readonly radius: "xl";
            readonly shadow: {
                readonly color: "#000000";
                readonly opacity: 0.12;
                readonly radius: 12;
                readonly offsetY: 4;
            };
            readonly maxWidth: 384;
            readonly contentMaxWidth: null;
            readonly outerPaddingHorizontal: 16;
            readonly outerPaddingTop: 8;
        };
    };
    readonly distributions: {
        readonly equal: {
            readonly centerGap: 0;
            readonly requiresEvenItemCount: false;
        };
        readonly "center-gap": {
            readonly centerGap: number;
            readonly requiresEvenItemCount: true;
        };
    };
    readonly density: {
        readonly compact: {
            readonly itemMinWidth: 52;
            readonly itemMinHeight: 52;
            readonly padding: 4;
            readonly gap: 2;
            readonly icon: "sm";
            readonly label: "caption";
        };
        readonly regular: {
            readonly itemMinWidth: 56;
            readonly itemMinHeight: 64;
            readonly padding: 8;
            readonly gap: 4;
            readonly icon: "md";
            readonly label: "caption";
        };
    };
    readonly colors: {
        readonly idle: Readonly<{
            source: "theme";
            key: "textMuted";
            alpha?: number;
        }>;
        readonly selectedIcon: Readonly<{
            source: "theme";
            key: "contentBrand";
            alpha?: number;
        }>;
        readonly selectedLabel: Readonly<{
            source: "theme";
            key: "contentBrand";
            alpha?: number;
        }>;
    };
    /**
     * Stable icon/badge layout anchor. Selection never paints this slot as a
     * pill: the icon and label below own the non-color selected evidence.
     */
    readonly indicator: {
        readonly minWidth: 40;
        readonly minHeight: 28;
        readonly radius: "full";
        readonly visual: "none";
        readonly background: null;
        readonly border: null;
        readonly borderWidth: 0;
    };
    readonly icon: {
        /**
         * Adapters apply at least one supported emphasis. Stroke-oriented glyphs
         * use strokeWidth; renderers without stroke control use scale instead.
         */
        readonly selectedEmphasis: {
            readonly minimumAdaptations: 1;
            readonly strokeWidth: {
                readonly idle: 2;
                readonly selected: 3;
            };
            readonly scale: {
                readonly idle: 1;
                readonly selected: 1.06;
            };
        };
        /**
         * `configuration.iconEmphasis: "lift"` (Utilverse dock artwork, 2026-10-18): the selected icon rises one 4pt
         * step on top of the selected scale, and idle icons dim. Full-color artwork cannot take the selected tint, so
         * without the dim only the label would mark the current destination. 0.82 is the dock's measured idle opacity.
         */
        readonly liftEmphasis: {
            readonly translateY: number;
            readonly idleOpacity: 0.82;
        };
    };
    readonly label: {
        readonly fontWeight: "500";
        readonly selectedFontWeight: "600";
        readonly textAlign: "center";
        readonly wrap: true;
        readonly fixedLines: null;
    };
    readonly badge: {
        readonly size: "small";
        readonly variant: "floating";
        readonly anchor: {
            readonly blockStart: number;
            readonly inlineEnd: number;
        };
        readonly dotAnchor: {
            readonly blockStart: 0;
            readonly inlineEnd: 4;
        };
        readonly subtreeHiddenFromAccessibility: true;
    };
    readonly safeArea: {
        readonly mode: "additive";
        readonly minimumBottomPadding: 8;
    };
    readonly keyboard: {
        readonly defaultBehavior: "hide";
        readonly movesAboveKeyboard: false;
    };
    readonly largeText: {
        readonly allowFontScaling: true;
        readonly maxFontSizeMultiplier: 1.4;
        readonly fixedItemHeight: false;
        readonly labelWraps: true;
    };
    readonly direction: {
        readonly itemOrder: "logical";
        readonly badgeAnchor: "inline-end";
    };
    readonly states: {
        readonly hoverBackground: Readonly<{
            source: "theme";
            key: "text";
            alpha?: number;
        }>;
        readonly pressedBackground: Readonly<{
            source: "theme";
            key: "text";
            alpha?: number;
        }>;
        readonly focus: {
            readonly color: Readonly<{
                source: "theme";
                key: "contentBrand";
                alpha?: number;
            }>;
            readonly width: 2;
            readonly offset: 2;
        };
        readonly disabledOpacity: 0.5;
        readonly selectedNonColorEvidence: {
            readonly target: "icon-and-label";
            readonly label: "font-weight";
            readonly icon: "emphasis";
        };
        readonly selectedFocusSeparation: {
            readonly selectedTarget: "icon-and-label";
            readonly focusTarget: "item";
            readonly minimumGap: 2;
        };
    };
    readonly transition: {
        readonly duration: 120;
        readonly easing: "standard";
        readonly reducedMotion: "instant";
    };
};
export declare const tabsRecipe: {
    readonly slots: readonly ["root", "list", "tab", "label", "indicator", "panel"];
    readonly defaults: {
        readonly size: "medium";
        readonly layout: "content";
        readonly overflow: "scroll";
        readonly indicator: "underline";
        readonly selectionMotion: "slide";
    };
    /** Spring that carries the mark (`spring.move`). */
    readonly indicatorSpring: "move";
    /**
     * Selection mark. `filled` paints the selected tab as a brand-tinted pill instead of the 2pt underline and
     * drops the list divider, which only anchors underlines (Diairy nest tabs, 2026-10-18: the app's tab bar
     * already marks the current place with this pill, so in-screen tabs looked like a second product).
     */
    readonly indicators: {
        readonly underline: {
            readonly listDivider: true;
            readonly background: null;
            readonly selectedContent: Readonly<{
                source: "theme";
                key: "text";
                alpha?: number;
            }>;
            readonly radius: null;
        };
        readonly filled: {
            readonly listDivider: false;
            readonly background: Readonly<{
                source: "theme";
                key: "surfaceSelected";
                alpha?: number;
            }>;
            readonly selectedContent: Readonly<{
                source: "theme";
                key: "contentBrand";
                alpha?: number;
            }>;
            readonly radius: "full";
        };
        readonly solid: {
            readonly listDivider: false;
            readonly background: Readonly<{
                source: "theme";
                key: "primary";
                alpha?: number;
            }>;
            readonly selectedContent: Readonly<{
                source: "theme";
                key: "onPrimary";
                alpha?: number;
            }>;
            readonly radius: "full";
        };
    };
    readonly sizes: {
        readonly small: {
            readonly minHeight: 44;
            readonly paddingHorizontal: 12;
            readonly textVariant: "label";
        };
        readonly medium: {
            readonly minHeight: 48;
            readonly paddingHorizontal: 16;
            readonly textVariant: "body";
        };
    };
    readonly colors: {
        readonly idle: Readonly<{
            source: "theme";
            key: "textMuted";
            alpha?: number;
        }>;
        readonly selected: Readonly<{
            source: "theme";
            key: "text";
            alpha?: number;
        }>;
        readonly indicator: Readonly<{
            source: "theme";
            key: "text";
            alpha?: number;
        }>;
        readonly divider: Readonly<{
            source: "theme";
            key: "border";
            alpha?: number;
        }>;
    };
    readonly gap: 8;
    readonly icon: {
        readonly glyph: "xs";
    };
    readonly label: {
        readonly fontWeight: "500";
        readonly selectedFontWeight: "600";
    };
    readonly layouts: {
        readonly content: {
            readonly fitted: false;
        };
        readonly fitted: {
            readonly fitted: true;
        };
    };
    readonly overflow: {
        readonly scroll: {
            readonly scrollable: true;
            readonly wrap: false;
        };
        readonly clip: {
            readonly scrollable: false;
            readonly wrap: false;
        };
    };
    readonly indicatorHeight: 2;
    /** `appearance="gooey"`: a little more than the plain line, so its stretch reads; 6 weighed more than the labels. */
    readonly gooeyIndicatorHeight: 3;
    readonly states: {
        readonly pressedBackground: Readonly<{
            source: "theme";
            key: "text";
            alpha?: number;
        }>;
        readonly focus: {
            readonly color: Readonly<{
                source: "theme";
                key: "contentBrand";
                alpha?: number;
            }>;
            readonly width: 2;
            readonly offset: 2;
        };
        readonly disabledOpacity: 0.5;
    };
};
export type NoticeTone = "info" | "success" | "warning" | "attention" | "danger";
export declare const noticeRecipe: {
    readonly slots: readonly ["root", "icon", "content", "title", "description", "action"];
    readonly defaults: {
        readonly tone: "info";
        readonly appearance: "panel";
    };
    readonly appearances: {
        readonly panel: {
            readonly padding: 16;
            readonly borderWidth: 0;
        };
        readonly status: {
            readonly padding: 0;
            readonly borderWidth: 0;
        };
    };
    readonly tones: {
        readonly attention: {
            readonly foreground: Readonly<{
                source: "accent";
                key: "info";
                alpha?: number;
            }>;
            readonly background: Readonly<{
                source: "statusSurface";
                key: StatusSurfaceTone;
                alpha?: number;
            }>;
            readonly badgeBackground: Readonly<{
                source: "statusSurface";
                key: StatusSurfaceTone;
                alpha?: number;
            }>;
            readonly border: Readonly<{
                source: "accent";
                key: "info";
                alpha?: number;
            }>;
        };
        readonly info: {
            readonly background: {
                readonly alpha: 0.1;
                readonly source: "theme";
                readonly key: "contentBrand";
            };
            readonly foreground: Readonly<{
                source: "accent";
                key: "info";
                alpha?: number;
            }>;
            readonly badgeBackground: Readonly<{
                source: "statusSurface";
                key: StatusSurfaceTone;
                alpha?: number;
            }>;
            readonly border: Readonly<{
                source: "accent";
                key: "info";
                alpha?: number;
            }>;
        };
        readonly success: {
            readonly foreground: Readonly<{
                source: "accent";
                key: "success";
                alpha?: number;
            }>;
            readonly background: Readonly<{
                source: "statusSurface";
                key: StatusSurfaceTone;
                alpha?: number;
            }>;
            readonly badgeBackground: Readonly<{
                source: "statusSurface";
                key: StatusSurfaceTone;
                alpha?: number;
            }>;
            readonly border: Readonly<{
                source: "accent";
                key: "success";
                alpha?: number;
            }>;
        };
        readonly warning: {
            readonly foreground: Readonly<{
                source: "accent";
                key: "warning";
                alpha?: number;
            }>;
            readonly background: Readonly<{
                source: "statusSurface";
                key: StatusSurfaceTone;
                alpha?: number;
            }>;
            readonly badgeBackground: Readonly<{
                source: "statusSurface";
                key: StatusSurfaceTone;
                alpha?: number;
            }>;
            readonly border: Readonly<{
                source: "accent";
                key: "warning";
                alpha?: number;
            }>;
        };
        readonly danger: {
            readonly foreground: Readonly<{
                source: "theme";
                key: "danger";
                alpha?: number;
            }>;
            readonly background: Readonly<{
                source: "statusSurface";
                key: StatusSurfaceTone;
                alpha?: number;
            }>;
            readonly badgeBackground: Readonly<{
                source: "statusSurface";
                key: StatusSurfaceTone;
                alpha?: number;
            }>;
            readonly border: Readonly<{
                source: "theme";
                key: "danger";
                alpha?: number;
            }>;
        };
    };
    /**
     * 면은 `tones.background`가 아니라 이 이름으로 `resolveStatusSurface`에서 읽는다(2027-01-01 사용자 결정). 짙은 글자색을 10% 섞은
     * 면은 탁했고 warning과 attention이 같은 베이지였다. 늘 불투명하다.
     */
    readonly surfaces: {
        readonly info: "info";
        readonly success: "success";
        readonly warning: "warning";
        readonly attention: "info";
        readonly danger: "danger";
    };
    readonly radius: "md";
    readonly padding: 16;
    readonly gap: 12;
    readonly contentGap: 4;
    readonly iconSize: "sm";
    readonly accentBar: {
        readonly width: 0;
        readonly radius: "full";
    };
    readonly contentMinWidthPercent: 60;
    readonly title: {
        readonly textVariant: "body";
        readonly color: Readonly<{
            source: "theme";
            key: "text";
            alpha?: number;
        }>;
        readonly fontWeight: "500";
    };
    readonly description: {
        readonly color: Readonly<{
            source: "theme";
            key: "textBody";
            alpha?: number;
        }>;
        readonly textVariant: "body";
    };
};
export declare const skeletonRecipe: {
    readonly slots: readonly ["root", "line"];
    readonly defaults: {
        readonly shape: "block";
        readonly animated: true;
        readonly lines: 1;
    };
    readonly background: Readonly<{
        source: "theme";
        key: "text";
        alpha?: number;
    }>;
    readonly shapes: {
        readonly block: {
            readonly radius: "md";
            readonly defaultHeight: 32;
            readonly aspectRatio: null;
        };
        readonly text: {
            readonly radius: "sm";
            readonly defaultHeight: 16;
            readonly aspectRatio: null;
        };
        readonly circle: {
            readonly radius: "full";
            readonly defaultHeight: 44;
            readonly aspectRatio: null;
        };
        readonly media: {
            readonly radius: "md";
            readonly defaultHeight: null;
            readonly aspectRatio: number;
        };
        readonly button: {
            readonly radius: "full";
            readonly defaultHeight: 44;
            readonly aspectRatio: null;
        };
    };
    readonly lines: {
        readonly gap: 8;
        readonly lastLineWidthPercent: 60;
    };
    readonly animation: {
        readonly duration: number;
        readonly easing: "standard";
        readonly fromOpacity: 0.56;
        readonly toOpacity: 1;
        readonly reducedMotion: "static";
    };
    /**
     * First load only (`skeletonMotion`): nothing for `delay`, then at least `minimum`, then a `crossfade` to the content.
     * A placeholder that flashed for a moment on a fast load read as a flicker.
     */
    readonly timing: {
        readonly delay: 200;
        readonly minimum: 300;
        readonly crossfade: 120;
    };
};
export declare const emptyStateRecipe: {
    readonly slots: readonly ["root", "preview", "illustration", "icon", "title", "description", "action"];
    readonly defaults: {
        readonly density: "regular";
    };
    readonly density: {
        readonly compact: {
            readonly paddingVertical: 24;
        };
        readonly regular: {
            readonly paddingVertical: 40;
        };
    };
    readonly paddingHorizontal: 24;
    readonly gap: 8;
    /**
     * Copy to action. The one `gap` (8) kept the title and description together but put the button 8 under the copy as
     * if it were a third line of text (2026-12-07 Utilverse 즐겨찾기); the action starts its own block at the stack gap.
     */
    readonly actionGap: 16;
    /** A single glyph stands on a pale brand disc (2027-01-01): a lone grey line icon made an empty screen look broken. */
    readonly icon: {
        readonly size: "lg";
        readonly color: Readonly<{
            source: "theme";
            key: "contentBrand";
            alpha?: number;
        }>;
        readonly plate: {
            readonly size: 64;
            readonly background: Readonly<{
                source: "theme";
                key: "surfaceSelected";
                alpha?: number;
            }>;
            readonly gap: 8;
        };
    };
    /** First use only: one or two example rows of what will stand here, seen but not touched. */
    readonly preview: {
        readonly opacity: 0.5;
        readonly gap: 16;
    };
    readonly title: {
        readonly textVariant: "bodyLarge";
        readonly color: Readonly<{
            source: "theme";
            key: "text";
            alpha?: number;
        }>;
        readonly fontWeight: "600";
    };
    readonly description: {
        readonly textVariant: "body";
        readonly color: Readonly<{
            source: "theme";
            key: "textMuted";
            alpha?: number;
        }>;
    };
};
export declare const spinnerRecipe: {
    readonly slots: readonly ["root"];
    readonly defaults: {
        readonly size: "medium";
        readonly tone: "brand";
    };
    readonly sizes: {
        readonly small: 14;
        readonly medium: 20;
        readonly large: 28;
    };
    readonly tones: {
        readonly brand: Readonly<{
            source: "theme";
            key: "contentBrand";
            alpha?: number;
        }>;
        readonly neutral: Readonly<{
            source: "theme";
            key: "textMuted";
            alpha?: number;
        }>;
        readonly inverse: Readonly<{
            source: "theme";
            key: "onPrimary";
            alpha?: number;
        }>;
    };
    readonly strokeWidth: 2;
    readonly animation: {
        readonly duration: 800;
        readonly easing: "standard";
        readonly reducedMotion: "static";
    };
};
export type LoadMoreDensity = "compact" | "regular";
export declare const loadMoreRecipe: {
    readonly slots: readonly ["root", "status", "spinner", "trigger", "error", "retry", "end"];
    readonly defaults: {
        readonly mode: "automatic";
        readonly density: "regular";
    };
    readonly density: {
        readonly compact: {
            readonly paddingVertical: 12;
            readonly gap: 8;
        };
        readonly regular: {
            readonly paddingVertical: 20;
            readonly gap: 12;
        };
    };
    readonly status: {
        readonly color: Readonly<{
            source: "theme";
            key: "textMuted";
            alpha?: number;
        }>;
        readonly textVariant: "label";
    };
    readonly error: {
        readonly color: Readonly<{
            source: "theme";
            key: "danger";
            alpha?: number;
        }>;
        readonly textVariant: "label";
    };
    readonly end: {
        readonly color: Readonly<{
            source: "theme";
            key: "textMuted";
            alpha?: number;
        }>;
        readonly textVariant: "caption";
    };
    readonly trigger: {
        readonly minHeight: 44;
        readonly paddingHorizontal: 16;
        readonly radius: "md";
        readonly color: Readonly<{
            source: "theme";
            key: "contentBrand";
            alpha?: number;
        }>;
        readonly textVariant: "label";
        readonly fontWeight: "500";
    };
    readonly spinner: {
        readonly size: "small";
        readonly tone: "brand";
    };
    readonly states: {
        readonly focus: {
            readonly color: Readonly<{
                source: "theme";
                key: "contentBrand";
                alpha?: number;
            }>;
            readonly width: 2;
            readonly offset: 2;
        };
        readonly pressedOpacity: 0.86;
        readonly disabledOpacity: 0.5;
    };
};
export declare const avatarRecipe: {
    readonly slots: readonly ["root", "image", "fallback", "badge", "group"];
    /**
     * 겹쳐 쌓은 아바타 묶음이 얼마나 겹치는가. 비율로 두는 이유는 크기 축이 이미 네 단계라
     * 픽셀로 적으면 네 벌이 되기 때문이다. 남은 인원은 제품이 문구로 만든다("+3").
     */
    readonly overlapRatio: 0.3;
    /** A square fits wholly inside a circle only when its diagonal fits the diameter (Spint drawing clipping, 2026-10-28). */
    readonly containedImageRatio: number;
    readonly defaults: {
        readonly size: "large";
        readonly shape: "circle";
        readonly frame: "outlined";
        readonly accessoryPlacement: "bottom-end";
    };
    /**
     * 2026-10-23: 번뚝 UserAvatar(22·28·32·44)와 Native의 24 하한 때문에 Avatar를 쓰지 못했다. 임의 px 대신
     * 실사용 지름을 단계로 둔다. `touch` 44는 터치 대상 지름이자 Native의 기존 기본값이다(Avatar 자체는 누르는 대상이 아님).
     */
    readonly sizes: {
        readonly xxsmall: 22;
        readonly xsmall: 28;
        readonly small: 32;
        readonly medium: 40;
        readonly touch: 44;
        readonly large: 48;
        readonly xlarge: 64;
    };
    readonly shapes: {
        readonly rounded: "md";
        readonly circle: "full";
    };
    /**
     * 2026-10-25 사용자 결정: 번뚝에서 조정한 1px·borderControl 50% 선을 기본 outlined로 통일한다.
     * surface는 바탕만, none은 바탕·테두리를 모두 뺀다.
     */
    readonly frames: {
        readonly outlined: {
            readonly background: Readonly<{
                source: "theme";
                key: "bg";
                alpha?: number;
            }>;
            readonly border: Readonly<{
                source: "theme";
                key: "borderControl";
                alpha?: number;
            }>;
            readonly borderWidth: 1;
        };
        readonly surface: {
            readonly background: Readonly<{
                source: "theme";
                key: "bg";
                alpha?: number;
            }>;
            readonly border: null;
            readonly borderWidth: 0;
        };
        readonly none: {
            readonly background: null;
            readonly border: null;
            readonly borderWidth: 0;
        };
    };
    /**
     * 모서리 표식(팀 배지·상태 점·편집 표시). `offset`은 Asset·IconTile과 같이 상자 모서리 **바깥으로** 나가는 거리다.
     * Avatar는 0이라 경계 상자 모서리에 붙어 행 배치가 바뀌지 않는다. 야잘알 PlayerAvatar가 `right: 0, bottom: 0`으로
     * 팀 배지를 얹던 자리다(2026-10-23).
     */
    readonly accessory: {
        readonly offset: 0;
    };
    readonly background: Readonly<{
        source: "theme";
        key: "bg";
        alpha?: number;
    }>;
    readonly content: Readonly<{
        source: "theme";
        key: "textMuted";
        alpha?: number;
    }>;
    readonly border: Readonly<{
        source: "theme";
        key: "border";
        alpha?: number;
    }>;
    /** Initials use the strong emphasis step; their size follows the avatar (Web `.hjm-avatar[data-size]` steps). */
    readonly initialsWeight: "strong";
};
/**
 * Initials text step for an avatar diameter, shared by Web size tokens and Native numeric sizes
 * (2026-10-17 comparison: Native drew 12pt brand-colored initials at every size).
 */
export type AvatarFrame = keyof typeof avatarRecipe.frames;
/** Corner a small mark sits on. Shared by Avatar and IconTile so products name the corner the same way. */
export type CornerAccessoryPlacement = "top-end" | "bottom-end";
export declare const cornerAccessoryPlacements: readonly ["top-end", "bottom-end"];
/**
 * Diameter for an Avatar `size`: a named step, or (Native compatibility) a number of points. Numbers below the
 * smallest step are rejected — the 24 floor rejected Burntok's 22 even though initials still fit at 22 (label 12).
 */
export declare function resolveAvatarSize(size: AvatarSize | number): number;
export declare function validateAvatarPresentation(options: Readonly<{
    shape?: string;
    frame?: string;
    accessoryPlacement?: string;
}>): void;
export declare function resolveAvatarInitialsTextVariant(size: number): "label" | "body" | "title";
/**
 * `hero` is the screen's one result number (2026-12-07 user-approved exception to the 24 type cap, see
 * `heroNumeric`). Statistic only: StatisticGroup rejects it so a screen cannot line up several hero values.
 */
export type StatisticDensity = "compact" | "comfortable" | "hero";
export type StatisticPresentation = "plain" | "surface";
export declare const statisticRecipe: {
    readonly slots: readonly ["group", "root", "label", "valueRow", "prefix", "value", "suffix", "trend", "trendMark", "hint"];
    readonly defaults: {
        readonly density: "comfortable";
        readonly presentation: "plain";
        readonly columns: 3;
    };
    readonly density: {
        readonly compact: {
            readonly padding: 12;
            readonly gap: 4;
            readonly labelVariant: "caption";
            readonly valueVariant: "bodyLarge";
            readonly valueSize: null;
            readonly affixVariant: "body";
            readonly fitValue: null;
        };
        readonly comfortable: {
            readonly padding: 16;
            readonly gap: 8;
            readonly labelVariant: "label";
            readonly valueVariant: "title";
            readonly valueSize: null;
            readonly affixVariant: "body";
            readonly fitValue: null;
        };
        readonly hero: {
            readonly padding: 20;
            readonly gap: 8;
            readonly labelVariant: "bodyLarge";
            readonly valueVariant: "heading";
            readonly valueSize: {
                readonly fontSize: 44;
                readonly lineHeight: 52;
            };
            readonly affixVariant: "heading";
            readonly fitValue: {
                readonly minimumFontScale: 0.4;
            };
        };
    };
    readonly presentations: {
        readonly plain: {
            readonly background: null;
            readonly border: null;
            readonly borderWidth: 0;
            readonly radius: "md";
        };
        readonly surface: {
            readonly background: Readonly<{
                source: "theme";
                key: "bg";
                alpha?: number;
            }>;
            readonly border: Readonly<{
                source: "theme";
                key: "border";
                alpha?: number;
            }>;
            readonly borderWidth: 1;
            readonly radius: "md";
        };
    };
    readonly group: {
        readonly gap: 8;
        readonly minItemWidth: 120;
        readonly bar: {
            readonly cellPadding: 8;
            readonly valueGap: 4;
            readonly iconSize: 20;
        };
        /**
         * `arrangement="inline"`: counts as one wrapping metadata line ("7 써본 사람 · 5 팔로워", GitHub Mobile's
         * "12 followers · 3 following"; Utilverse profile and mini-app heads drew it by hand, 2026-12-07). Value before
         * label, value strong in the primary ink, label muted. Comfortable values are `body` (a profile head), compact
         * values `label` (a repository head's metadata). With icons the items stand further apart (`iconColumnGap`) so an
         * icon reads as its own count's mark, not the previous one's. `iconSize` 16 sits between `glyph.xs` 14 and
         * `glyph.sm` 20: it matches the 14/20 label line it marks. An item with an action keeps the 44 touch height, and
         * then every item in the line does, so a mixed line keeps one baseline.
         */
        readonly inline: {
            readonly columnGap: 12;
            readonly iconColumnGap: 16;
            readonly rowGap: 4;
            readonly valueGap: 4;
            readonly iconGap: 4;
            readonly iconSize: 16;
            readonly valueVariant: {
                readonly compact: "label";
                readonly comfortable: "body";
            };
            readonly labelVariant: "label";
            readonly iconColor: Readonly<{
                source: "theme";
                key: "textMuted";
                alpha?: number;
            }>;
            readonly pressedOpacity: 0.86;
        };
        readonly columns: readonly [1, 2, 3, 4];
    };
    readonly label: {
        readonly color: Readonly<{
            source: "theme";
            key: "textMuted";
            alpha?: number;
        }>;
        readonly fontWeight: "500";
    };
    readonly value: {
        readonly color: Readonly<{
            source: "theme";
            key: "text";
            alpha?: number;
        }>;
        readonly fontWeight: "600";
        readonly numericVariant: "tabular";
        readonly maxLines: null;
    };
    readonly affix: {
        readonly color: Readonly<{
            source: "theme";
            key: "textBody";
            alpha?: number;
        }>;
        readonly textVariant: "body";
        readonly fontWeight: "500";
    };
    readonly hint: {
        readonly color: Readonly<{
            source: "theme";
            key: "textMuted";
            alpha?: number;
        }>;
        readonly textVariant: "caption";
    };
    readonly trend: {
        readonly textVariant: "caption";
        readonly fontWeight: "500";
        readonly gap: 4;
        readonly marks: {
            readonly up: "trendUp";
            readonly down: "trendDown";
            readonly flat: "trendFlat";
        };
        readonly tones: {
            readonly neutral: Readonly<{
                source: "theme";
                key: "textMuted";
                alpha?: number;
            }>;
            readonly success: Readonly<{
                source: "accent";
                key: "success";
                alpha?: number;
            }>;
            readonly warning: Readonly<{
                source: "accent";
                key: "warning";
                alpha?: number;
            }>;
            readonly danger: Readonly<{
                source: "theme";
                key: "danger";
                alpha?: number;
            }>;
        };
    };
};
/**
 * Adjacent action buttons use 8 in both directions. The 2026-10-20 user request tightened
 * horizontal groups to the same spacing as stacked groups; control touch targets remain unchanged.
 */
export declare const actionGroupRecipe: {
    readonly inlineGap: 8;
    readonly stackedGap: 8;
    /**
     * 2027-01-01 user rule: actions listed side by side share one width, and the one that steps back (cancel, back, keep)
     * keeps a visible outline. A narrow text-only cancel beside a wide action looked like a label, not a choice.
     * `minWidth` is where a row gives up and stacks; `stackAtFontScale` is the shared large-text boundary.
     */
    readonly sideBySide: {
        readonly width: "equal";
        readonly dismissTone: "secondary";
        readonly minWidth: 96;
        /** A pair outside an overlay: equal to each other, not stretched across a wide page. */
        readonly maxWidth: 320;
        readonly stackAtFontScale: 1.6;
    };
};
export declare const sheetRecipe: {
    readonly slots: readonly ["backdrop", "positioner", "content", "handle", "header", "title", "body", "footer", "close"];
    readonly defaults: {
        readonly placement: "bottom";
        readonly size: "auto";
    };
    /**
     * How tall the sheet opens. `auto` keeps the content-driven height that the
     * recipe already caps with `maxHeightRatio`. The fixed steps exist because
     * consumers otherwise reach for `contentStyle={{ height }}`, which moves a
     * recipe-owned dimension into product code.
     */
    readonly sizes: {
        readonly auto: null;
        readonly small: 0.4;
        readonly medium: 0.6;
        readonly large: 0.85;
        readonly full: 1;
    };
    /**
     * `minSize`: the least height a content-sized sheet opens at, apart from the fixed `sizes`. For a body whose height
     * changes while open (search results), so the sheet does not jump. Omitted by default: a sheet is as tall as its content.
     */
    readonly minSizes: {
        readonly small: 0.4;
        readonly medium: 0.6;
        readonly large: 0.85;
    };
    readonly backdrop: {
        readonly color: "#000000";
        readonly opacity: 0.4;
    };
    readonly content: {
        readonly background: Readonly<{
            source: "theme";
            key: "bg";
            alpha?: number;
        }>;
        /**
         * `surface="elevated"`: the sheet over a canvas-coloured page in a dark theme. Dark themes cannot lift a sheet with
         * a shadow, so a canvas sheet over a black page reads as one black plane (2026-12-07 Utilverse 번뚝 review); iOS
         * paints such sheets in its elevated system background, which is the theme's `surface` role here.
         */
        readonly elevatedBackground: Readonly<{
            source: "theme";
            key: "surface";
            alpha?: number;
        }>;
        readonly border: Readonly<{
            source: "theme";
            key: "border";
            alpha?: number;
        }>;
        readonly borderWidth: 0;
        /** For the canvas-coloured sheet; `elevatedBackground` already stands apart by its fill and takes no line. */
        readonly darkBorderWidth: 1;
        readonly radius: "xl";
        readonly shadow: {
            readonly color: "#000000";
            readonly opacity: 0.12;
            readonly radius: 12;
            readonly offsetY: 4;
        };
        /** Caps `size="auto"` only; fixed `sizes` (medium/large/full) are bounded by the safe-area viewport instead. */
        readonly maxHeightRatio: 0.9;
        readonly paddingHorizontal: 20;
        /** Without a handle. A visible handle's `areaHeight` + `contentGap` takes its place. */
        readonly paddingTop: 12;
        readonly paddingBottom: 12;
    };
    readonly web: {
        readonly maxWidth: 640;
    };
    readonly safeArea: {
        readonly edge: "bottom";
        readonly mode: "additive";
        readonly minimumPadding: 12;
    };
    readonly handle: {
        readonly width: 36;
        readonly height: 4;
        readonly radius: "full";
        readonly color: Readonly<{
            source: "theme";
            key: "borderControl";
            alpha?: number;
        }>;
        /**
         * Layout height of the strip at the sheet's top edge, bar centred in it, and the gap below it to the first content.
         * Together 24; the bar, the 44 target and the header gap used to add up to about 40 of empty space. The target
         * keeps `touchHeight` by overlapping the content's edge, not by taking layout.
         */
        readonly areaHeight: 20;
        readonly contentGap: 4;
        readonly touchHeight: 44;
        readonly visibleByDefault: true;
        readonly showWhen: "swipe-dismiss-enabled";
    };
    readonly header: {
        readonly minHeight: 44;
        readonly gap: 12;
    };
    /**
     * `titleVisibility="visible"`: a small start-aligned muted line under the handle, the iOS / GitHub Mobile action-sheet
     * title. Products drew their own centred 18pt titles over left-aligned rows instead (2026-12-07 Utilverse sheets,
     * user: "하단 시트 좀 어색한데"), which read as a page heading over a list that did not line up with it.
     */
    readonly visibleTitle: {
        readonly textVariant: "body";
        readonly color: Readonly<{
            source: "theme";
            key: "textMuted";
            alpha?: number;
        }>;
        readonly emphasis: TextEmphasis;
        readonly paddingBottom: 8;
    };
    readonly body: {
        readonly color: Readonly<{
            source: "theme";
            key: "textBody";
            alpha?: number;
        }>;
        readonly textVariant: "body";
        readonly gap: 16;
    };
    readonly footer: {
        readonly color: Readonly<{
            source: "theme";
            key: "textBody";
            alpha?: number;
        }>;
        readonly textVariant: "body";
        readonly gap: 8;
        readonly paddingTop: 12;
        readonly button: {
            readonly size: "large";
        };
    };
    readonly transition: {
        readonly spring: "sheet";
        readonly enter: {
            readonly duration: 200;
            readonly easing: "enter";
            readonly reducedMotion: "opacity";
        };
        readonly exit: {
            readonly duration: 160;
            readonly easing: "exit";
            readonly reducedMotion: "opacity";
        };
    };
};
export declare const dialogRecipe: {
    readonly slots: readonly ["backdrop", "positioner", "content", "header", "title", "description", "body", "footer", "close"];
    readonly defaults: {
        readonly size: "medium";
        readonly dismissible: true;
    };
    readonly sizes: {
        readonly small: {
            readonly maxWidth: 320;
            readonly padding: 20;
        };
        readonly medium: {
            readonly maxWidth: 420;
            readonly padding: 24;
        };
        readonly large: {
            readonly maxWidth: 640;
            readonly padding: 24;
        };
    };
    readonly backdrop: {
        readonly color: "#000000";
        readonly opacity: 0.4;
    };
    readonly content: {
        readonly background: Readonly<{
            source: "theme";
            key: "bg";
            alpha?: number;
        }>;
        /**
         * `surface="elevated"`, the default of Dialog and AlertDialog since 2027-01-01: on a product's tinted canvas the card
         * took the tint and looked bluish beside its white buttons (Diairy, user decision for every app). Sheet still
         * defaults to the canvas. A canvas card on a black page was one black plane told apart only by its outline (2026-12-07
         * Utilverse 번뚝 review); iOS paints alerts in its elevated system background, which is the theme's `surface`. The
         * fill separates the card, so the elevated dialog draws no outline.
         */
        readonly elevatedBackground: Readonly<{
            source: "theme";
            key: "surface";
            alpha?: number;
        }>;
        readonly border: Readonly<{
            source: "theme";
            key: "border";
            alpha?: number;
        }>;
        readonly borderWidth: 0;
        /** For the canvas-coloured card only, as on Sheet. */
        readonly darkBorderWidth: 1;
        readonly radius: "xl";
        readonly gap: 16;
        readonly shadow: {
            readonly color: "#000000";
            readonly opacity: 0.12;
            readonly radius: 12;
            readonly offsetY: 4;
        };
    };
    /** Native drew the title at the body weight; both renderers read this one (2026-12-23). */
    readonly title: {
        readonly textVariant: "title";
        readonly fontWeight: "600";
    };
    readonly transition: {
        readonly enter: {
            readonly scaleFrom: 0.96;
            readonly duration: 200;
            readonly easing: "enter";
            readonly reducedMotion: "opacity";
        };
        readonly exit: {
            readonly reducedMotion: "opacity";
            readonly duration: 120;
            readonly easing: "exit";
        };
    };
    /**
     * ImmersiveOverlay (Dialog companion, 1.31.0): an edge-to-edge stage with a control bar and no card, scrim or
     * header, for presentations such as a display board (utilverse used a raw RN Modal because Dialog/Sheet always
     * framed their content). The stage is product-drawn; the bar reuses screen spacing so it matches a screen footer.
     */
    readonly immersive: {
        readonly background: Readonly<{
            source: "theme";
            key: "bg";
            alpha?: number;
        }>;
        readonly controls: {
            readonly padding: 16;
            readonly gap: 8;
            readonly actionGap: 8;
        };
        readonly orientations: readonly ["portrait", "landscape-left", "landscape-right"];
        readonly statusBarHidden: true;
    };
};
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
export declare const alertDialogRecipe: {
    readonly slots: readonly ["backdrop", "positioner", "content", "icon", "title", "description", "status", "error", "actions", "cancel", "confirm"];
    readonly defaults: {
        readonly tone: "attention";
        readonly size: "small";
    };
    readonly sizes: {
        readonly small: {
            readonly maxWidth: 320;
            readonly padding: 20;
        };
        readonly medium: {
            readonly maxWidth: 420;
            readonly padding: 24;
        };
        readonly large: {
            readonly maxWidth: 640;
            readonly padding: 24;
        };
    };
    readonly backdrop: {
        readonly color: "#000000";
        readonly opacity: 0.4;
    };
    readonly content: {
        readonly background: Readonly<{
            source: "theme";
            key: "bg";
            alpha?: number;
        }>;
        /**
         * `surface="elevated"`, the default of Dialog and AlertDialog since 2027-01-01: on a product's tinted canvas the card
         * took the tint and looked bluish beside its white buttons (Diairy, user decision for every app). Sheet still
         * defaults to the canvas. A canvas card on a black page was one black plane told apart only by its outline (2026-12-07
         * Utilverse 번뚝 review); iOS paints alerts in its elevated system background, which is the theme's `surface`. The
         * fill separates the card, so the elevated dialog draws no outline.
         */
        readonly elevatedBackground: Readonly<{
            source: "theme";
            key: "surface";
            alpha?: number;
        }>;
        readonly border: Readonly<{
            source: "theme";
            key: "border";
            alpha?: number;
        }>;
        readonly borderWidth: 0;
        /** For the canvas-coloured card only, as on Sheet. */
        readonly darkBorderWidth: 1;
        readonly radius: "xl";
        readonly gap: 16;
        readonly shadow: {
            readonly color: "#000000";
            readonly opacity: 0.12;
            readonly radius: 12;
            readonly offsetY: 4;
        };
    };
    readonly tones: {
        readonly attention: {
            readonly icon: Readonly<{
                source: "accent";
                key: "info";
                alpha?: number;
            }>;
            readonly iconBackground: Readonly<{
                source: "statusSurface";
                key: StatusSurfaceTone;
                alpha?: number;
            }>;
            readonly confirm: Readonly<{
                source: "theme";
                key: "primary";
                alpha?: number;
            }>;
            readonly confirmContent: Readonly<{
                source: "theme";
                key: "onPrimary";
                alpha?: number;
            }>;
        };
        readonly danger: {
            readonly icon: Readonly<{
                source: "theme";
                key: "danger";
                alpha?: number;
            }>;
            readonly iconBackground: Readonly<{
                source: "statusSurface";
                key: StatusSurfaceTone;
                alpha?: number;
            }>;
            readonly confirm: Readonly<{
                source: "theme";
                key: "dangerFill";
                alpha?: number;
            }>;
            readonly confirmContent: Readonly<{
                source: "theme";
                key: "onDanger";
                alpha?: number;
            }>;
        };
        readonly info: {
            readonly icon: Readonly<{
                source: "accent";
                key: "info";
                alpha?: number;
            }>;
            readonly iconBackground: Readonly<{
                source: "statusSurface";
                key: StatusSurfaceTone;
                alpha?: number;
            }>;
            readonly confirm: Readonly<{
                source: "theme";
                key: "primary";
                alpha?: number;
            }>;
            readonly confirmContent: Readonly<{
                source: "theme";
                key: "onPrimary";
                alpha?: number;
            }>;
        };
        readonly success: {
            readonly icon: Readonly<{
                source: "accent";
                key: "success";
                alpha?: number;
            }>;
            readonly iconBackground: Readonly<{
                source: "statusSurface";
                key: StatusSurfaceTone;
                alpha?: number;
            }>;
            readonly confirm: Readonly<{
                source: "theme";
                key: "primary";
                alpha?: number;
            }>;
            readonly confirmContent: Readonly<{
                source: "theme";
                key: "onPrimary";
                alpha?: number;
            }>;
        };
    };
    /**
     * 2027-01-01 user decision: the mark says what the question is about before it is read. It stands centred above centred
     * copy on both renderers, on `resolveStatusSurface`. `defaultMarks`: a destructive question always has one; the product
     * replaces it with the action's own glyph (trash, log out) or drops it with `icon={null}`. Other tones show a mark only
     * when given, so an ordinary question is not dressed as a warning.
     */
    readonly icon: {
        readonly containerSize: 52;
        readonly glyph: "md";
        readonly radius: "full";
        readonly gap: 12;
    };
    readonly surfaces: {
        readonly attention: "info";
        readonly danger: "danger";
        readonly info: "info";
        readonly success: "success";
    };
    readonly defaultMarks: {
        readonly attention: null;
        readonly danger: "alert";
        readonly info: null;
        readonly success: null;
    };
    readonly align: "center";
    readonly title: {
        readonly color: Readonly<{
            source: "theme";
            key: "text";
            alpha?: number;
        }>;
        readonly textVariant: "title";
        readonly fontWeight: "600";
    };
    readonly description: {
        readonly color: Readonly<{
            source: "theme";
            key: "textMuted";
            alpha?: number;
        }>;
        readonly textVariant: "body";
    };
    readonly error: {
        readonly color: Readonly<{
            source: "theme";
            key: "danger";
            alpha?: number;
        }>;
        readonly textVariant: "label";
    };
    readonly actions: {
        readonly gap: 8;
        readonly stackedGap: 8;
        readonly stackedOrder: "confirm-first";
        readonly stackBelow: 0;
        readonly minButtonWidth: 96;
    };
    readonly transition: {
        readonly enter: {
            readonly scaleFrom: 0.96;
            readonly duration: 200;
            readonly easing: "enter";
            readonly reducedMotion: "opacity";
        };
        readonly exit: {
            readonly reducedMotion: "opacity";
            readonly duration: 120;
            readonly easing: "exit";
        };
    };
};
export type ToastPlacement = "top" | "top-start" | "top-end" | "bottom" | "bottom-start" | "bottom-end";
export type ToastTone = "neutral" | "info" | "success" | "warning" | "danger";
export type ToastToneMark = "notifications" | "info" | "success" | "warning" | "alert";
export declare const toastRecipe: {
    readonly slots: readonly ["viewport", "root", "toneMark", "icon", "media", "content", "title", "description", "progress", "action", "close"];
    readonly defaults: {
        readonly tone: "neutral";
        readonly placement: "top";
        readonly durationMs: 3000;
    };
    readonly adaptive: {
        readonly web: "fixed-viewport";
        readonly native: "safe-area-overlay";
    };
    readonly viewport: {
        readonly layer: 1000;
        readonly gap: 12;
        readonly inset: 16;
        readonly maxWidth: 420;
        readonly safeAreaMode: "additive";
    };
    /**
     * Several toasts: the newest in front, each older one showing `peek` of its far edge, `scaleStep` smaller. A press
     * opens them into a list; their clocks wait and the list folds again `readingMs` after the last touch.
     */
    readonly stack: {
        readonly peek: 8;
        readonly scaleStep: 0.05;
        readonly readingMs: 5000;
    };
    readonly placements: {
        readonly top: {
            readonly blockEdge: "top";
            readonly inlineEdge: "center";
            readonly stackFrom: "top";
        };
        readonly "top-start": {
            readonly blockEdge: "top";
            readonly inlineEdge: "start";
            readonly stackFrom: "top";
        };
        readonly "top-end": {
            readonly blockEdge: "top";
            readonly inlineEdge: "end";
            readonly stackFrom: "top";
        };
        readonly bottom: {
            readonly blockEdge: "bottom";
            readonly inlineEdge: "center";
            readonly stackFrom: "bottom";
        };
        readonly "bottom-start": {
            readonly blockEdge: "bottom";
            readonly inlineEdge: "start";
            readonly stackFrom: "bottom";
        };
        readonly "bottom-end": {
            readonly blockEdge: "bottom";
            readonly inlineEdge: "end";
            readonly stackFrom: "bottom";
        };
    };
    readonly tones: {
        readonly neutral: {
            readonly foreground: Readonly<{
                source: "theme";
                key: "text";
                alpha?: number;
            }>;
            readonly accent: Readonly<{
                source: "theme";
                key: "textMuted";
                alpha?: number;
            }>;
            readonly badge: Readonly<{
                source: "theme";
                key: "surfaceAlt";
                alpha?: number;
            }>;
            readonly mark: "notifications";
        };
        readonly info: {
            readonly foreground: Readonly<{
                source: "theme";
                key: "text";
                alpha?: number;
            }>;
            readonly accent: Readonly<{
                source: "accent";
                key: "info";
                alpha?: number;
            }>;
            readonly badge: Readonly<{
                source: "statusSurface";
                key: StatusSurfaceTone;
                alpha?: number;
            }>;
            readonly mark: "info";
        };
        readonly success: {
            readonly foreground: Readonly<{
                source: "theme";
                key: "text";
                alpha?: number;
            }>;
            readonly accent: Readonly<{
                source: "accent";
                key: "success";
                alpha?: number;
            }>;
            readonly badge: Readonly<{
                source: "statusSurface";
                key: StatusSurfaceTone;
                alpha?: number;
            }>;
            readonly mark: "success";
        };
        readonly warning: {
            readonly foreground: Readonly<{
                source: "theme";
                key: "text";
                alpha?: number;
            }>;
            readonly accent: Readonly<{
                source: "accent";
                key: "warning";
                alpha?: number;
            }>;
            readonly badge: Readonly<{
                source: "statusSurface";
                key: StatusSurfaceTone;
                alpha?: number;
            }>;
            readonly mark: "warning";
        };
        readonly danger: {
            readonly foreground: Readonly<{
                source: "theme";
                key: "text";
                alpha?: number;
            }>;
            readonly accent: Readonly<{
                source: "theme";
                key: "danger";
                alpha?: number;
            }>;
            readonly badge: Readonly<{
                source: "statusSurface";
                key: StatusSurfaceTone;
                alpha?: number;
            }>;
            readonly mark: "alert";
        };
    };
    readonly material: {
        readonly radius: 24;
        readonly blur: 20;
        readonly opacity: 0.96;
        readonly light: {
            readonly background: Readonly<{
                source: "theme";
                key: "surface";
                alpha?: number;
            }>;
            readonly border: Readonly<{
                source: "theme";
                key: "border";
                alpha?: number;
            }>;
            readonly foreground: Readonly<{
                source: "theme";
                key: "text";
                alpha?: number;
            }>;
            readonly secondary: Readonly<{
                source: "theme";
                key: "textMuted";
                alpha?: number;
            }>;
            readonly close: Readonly<{
                source: "theme";
                key: "textMuted";
                alpha?: number;
            }>;
        };
        readonly dark: {
            readonly background: Readonly<{
                source: "theme";
                key: "surface";
                alpha?: number;
            }>;
            readonly border: Readonly<{
                source: "theme";
                key: "border";
                alpha?: number;
            }>;
            readonly foreground: Readonly<{
                source: "theme";
                key: "text";
                alpha?: number;
            }>;
            readonly secondary: Readonly<{
                source: "theme";
                key: "textMuted";
                alpha?: number;
            }>;
            readonly close: Readonly<{
                source: "theme";
                key: "textMuted";
                alpha?: number;
            }>;
        };
    };
    readonly surface: {
        readonly background: Readonly<{
            source: "theme";
            key: "bg";
            alpha?: number;
        }>;
        readonly border: Readonly<{
            source: "theme";
            key: "border";
            alpha?: number;
        }>;
        readonly borderWidth: 0;
        readonly darkBorderWidth: 1;
        readonly radius: "xl";
        readonly shadow: {
            readonly color: "#000000";
            readonly opacity: 0.08;
            readonly radius: 4;
            readonly offsetY: 1;
        };
        readonly minHeight: 56;
        readonly padding: {
            readonly block: 12;
            readonly inline: 16;
        };
        readonly gap: 12;
        readonly maxWidth: 420;
    };
    readonly anchor: {
        readonly blockSize: 32;
    };
    /**
     * @deprecated Toast has no edge stripe: the tinted icon badge (or product media) carries tone. Retired in 1.10.0
     * (width 0); since 1.32.0 neither renderer draws an element for it, so there is nothing for a product to hide
     * (2026-10-18 BurnTok still hid a strip that no longer existed). Kept only so the published recipe shape stays
     * compatible; remove in the next major.
     */
    readonly toneMark: {
        readonly width: 0;
        readonly radius: "full";
    };
    readonly icon: {
        readonly glyph: "sm";
        readonly badgeDiameter: 32;
        readonly badgeRadius: "full";
    };
    readonly media: {
        readonly size: 44;
    };
    readonly content: {
        readonly gap: 4;
    };
    readonly title: {
        readonly color: Readonly<{
            source: "theme";
            key: "text";
            alpha?: number;
        }>;
        readonly textVariant: "body";
        readonly fontWeight: "500";
    };
    readonly description: {
        readonly color: Readonly<{
            source: "theme";
            key: "textMuted";
            alpha?: number;
        }>;
        readonly textVariant: "body";
    };
    readonly progress: {
        readonly gap: 12;
        readonly dotSize: 6;
        readonly currentScale: 1.4;
        readonly doneColor: Readonly<{
            source: "theme";
            key: "contentBrand";
            alpha?: number;
        }>;
        readonly upcomingColor: Readonly<{
            source: "theme";
            key: "border";
            alpha?: number;
        }>;
        readonly labelColor: Readonly<{
            source: "theme";
            key: "textMuted";
            alpha?: number;
        }>;
        readonly currentLabelColor: Readonly<{
            source: "theme";
            key: "text";
            alpha?: number;
        }>;
        readonly textVariant: "caption";
    };
    readonly action: {
        readonly color: Readonly<{
            source: "theme";
            key: "contentBrand";
            alpha?: number;
        }>;
        readonly background: null;
        readonly radius: "md";
        readonly align: "start";
        readonly textVariant: "body";
        readonly fontWeight: "500";
        readonly minHeight: 44;
        readonly paddingHorizontal: 0;
    };
    readonly close: {
        readonly color: Readonly<{
            source: "theme";
            key: "textMuted";
            alpha?: number;
        }>;
        readonly diameter: 44;
        readonly glyph: "xs";
        readonly blockOverhang: number;
        readonly inlineOverhang: number;
    };
    readonly states: {
        readonly pressedOpacity: 0.86;
        readonly draggedOpacity: 0.64;
        readonly focus: {
            readonly color: Readonly<{
                source: "theme";
                key: "contentBrand";
                alpha?: number;
            }>;
            readonly width: 2;
            readonly offset: 2;
        };
    };
    readonly gesture: {
        readonly dismissThreshold: 50;
    };
    readonly transition: {
        /** Travel from the edge it is anchored to while fading in. */
        readonly distance: 12;
        readonly web: {
            readonly enter: {
                readonly duration: 200;
                readonly easing: "enter";
                readonly reducedMotion: "opacity";
            };
            readonly exit: {
                readonly reducedMotion: "opacity";
                readonly duration: 120;
                readonly easing: "exit";
            };
        };
        readonly native: {
            readonly enter: {
                readonly duration: 200;
                readonly easing: "enter";
                readonly reducedMotion: "opacity";
            };
            readonly exit: {
                readonly reducedMotion: "opacity";
                readonly duration: 120;
                readonly easing: "exit";
            };
        };
    };
};
/** Toast paint in the active palette. */
export declare function resolveToastMaterial(theme: ResolvedTheme, palette: ColorReferencePalette): Readonly<Record<"background" | "border" | "foreground" | "secondary" | "close", string>>;
export declare const tooltipRecipe: {
    readonly slots: readonly ["provider", "trigger", "content", "arrow"];
    readonly defaults: {
        readonly placement: "top";
        readonly align: "center";
    };
    readonly layer: 950;
    readonly surface: {
        readonly background: Readonly<{
            source: "theme";
            key: "text";
            alpha?: number;
        }>;
        readonly border: Readonly<{
            source: "theme";
            key: "text";
            alpha?: number;
        }>;
        readonly radius: "sm";
        readonly padding: 8;
        readonly borderWidth: 0;
        readonly darkBorderWidth: 1;
        readonly shadow: {
            readonly color: "#000000";
            readonly opacity: 0.12;
            readonly radius: 12;
            readonly offsetY: 4;
        };
    };
    readonly content: {
        readonly color: Readonly<{
            source: "theme";
            key: "bg";
            alpha?: number;
        }>;
        readonly textVariant: "label";
        readonly maxWidth: 280;
    };
    readonly arrow: {
        readonly width: 10;
        readonly height: 5;
        readonly color: Readonly<{
            source: "theme";
            key: "text";
            alpha?: number;
        }>;
        readonly padding: 8;
    };
    readonly positioning: {
        readonly sideOffset: 4;
        readonly collisionPadding: 12;
    };
    readonly transition: {
        readonly enter: {
            readonly scaleFrom: 0.97;
            readonly duration: 120;
            readonly easing: "enter";
            readonly reducedMotion: "opacity";
        };
        readonly exit: {
            readonly duration: 80;
            readonly easing: "exit";
            readonly reducedMotion: "opacity";
        };
    };
};
export declare const topBarRecipe: {
    readonly slots: readonly ["root", "leading", "title", "titleLeading", "titleAction", "trailing", "action", "actionLabel"];
    readonly defaults: {
        readonly centered: true;
    };
    readonly minHeight: 52;
    readonly sideMinWidth: 36;
    readonly paddingHorizontal: 16;
    readonly gap: 4;
    readonly largeTextThreshold: 1.6;
    readonly title: {
        readonly textVariant: "bodyLarge";
        readonly color: Readonly<{
            source: "theme";
            key: "text";
            alpha?: number;
        }>;
        readonly fontWeight: "600";
    };
    readonly titleAction: {
        readonly minHeight: 44;
        readonly minWidth: 44;
        readonly gap: 8;
        readonly pressedOpacity: 0.86;
    };
    readonly action: {
        readonly size: "small";
        readonly hitSlop: 0;
        readonly minHeight: 36;
        readonly minWidth: 36;
        readonly gap: 4;
        readonly paddingHorizontal: 4;
        readonly pressedOpacity: 0.86;
        readonly disabledOpacity: 0.5;
    };
    readonly actionLabel: {
        readonly textVariant: "caption";
        readonly color: Readonly<{
            source: "theme";
            key: "text";
            alpha?: number;
        }>;
        readonly fontWeight: "500";
    };
    /**
     * `TopBarActionGroup`: two or three icon-only tools in one pill with hairline dividers (Utilverse run screen
     * "more | close", 2026-12-07). The pill is the small control height with no touch expansion, like every header
     * tool since the 2026-10-21 compact-tools approval (`action.hitSlop` 0); each segment is 44 wide so the pill reads
     * as two tools rather than two touching circles. Its paint is a framed canvas pill, not a grey fill: neutral
     * controls use canvas fills with a hairline since the 2026-09-29 canvas-token review, and the same frame stays
     * legible over `surface="transparent"`.
     */
    readonly actionGroup: {
        readonly height: 36;
        readonly hitSlop: 0;
        readonly segmentMinWidth: 44;
        readonly paddingHorizontal: 4;
        readonly labeledSegment: {
            readonly paddingHorizontal: 12;
            readonly gap: 4;
            readonly typography: "label";
        };
        readonly radius: "full";
        readonly background: Readonly<{
            source: "theme";
            key: "surface";
            alpha?: number;
        }>;
        readonly border: Readonly<{
            source: "theme";
            key: "border";
            alpha?: number;
        }>;
        readonly borderWidth: 1;
        readonly content: Readonly<{
            source: "theme";
            key: "text";
            alpha?: number;
        }>;
        readonly glyph: "sm";
        readonly iconStrokeWidth: 2;
        readonly divider: {
            readonly color: Readonly<{
                source: "theme";
                key: "border";
                alpha?: number;
            }>;
            readonly width: 1;
            readonly height: 16;
        };
        readonly pressedBackground: Readonly<{
            source: "theme";
            key: "text";
            alpha?: number;
        }>;
        readonly disabledOpacity: 0.5;
        readonly focus: {
            readonly color: Readonly<{
                source: "theme";
                key: "contentBrand";
                alpha?: number;
            }>;
            readonly width: 2;
            readonly offset: 2;
        };
    };
    readonly background: Readonly<{
        source: "theme";
        key: "bg";
        alpha?: number;
    }>;
};
export declare const bottomCtaRecipe: {
    readonly slots: readonly ["root", "topAccessory", "description", "secondaryAction", "primaryAction", "bottomAccessory"];
    readonly minHeight: 64;
    readonly paddingHorizontal: 16;
    readonly paddingTop: 12;
    readonly paddingBottom: 12;
    readonly gap: 12;
    readonly contentMaxWidth: number;
    readonly background: Readonly<{
        source: "theme";
        key: "bg";
        alpha?: number;
    }>;
    /**
     * What separates the footer from content scrolling under it (2026-12-23): the content fades into the page colour over
     * this height, above the bar and outside its layout. The hairline and upward shadow before it cut a line of text in
     * half wherever the reader stopped. No fade once the end of the content is reached.
     */
    readonly fade: {
        readonly height: 24;
    };
    /** Size of the actions the bar draws itself. */
    readonly button: {
        readonly size: "large";
    };
    /** Between the actions and `topAccessory` (a consent, a total) or `bottomAccessory` (a quiet link). */
    readonly accessoryGap: 8;
    readonly border: Readonly<{
        source: "theme";
        key: "border";
        alpha?: number;
    }>;
    readonly borderWidth: 0;
    readonly shadow: {
        readonly color: "#000000";
        readonly opacity: 0;
        readonly radius: 0;
        readonly offsetY: 0;
        readonly elevation: 0;
    };
};
export declare const sectionRecipe: {
    readonly slots: readonly ["root", "header", "copy", "title", "description", "action", "content"];
    readonly gap: 12;
    readonly headerGap: 12;
    readonly copyGap: 4;
    readonly title: {
        readonly textVariant: "title";
        readonly color: Readonly<{
            source: "theme";
            key: "text";
            alpha?: number;
        }>;
        readonly fontWeight: "600";
    };
    readonly description: {
        readonly textVariant: "caption";
        readonly color: Readonly<{
            source: "theme";
            key: "textMuted";
            alpha?: number;
        }>;
    };
};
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
export declare const identityLinkRecipe: {
    readonly avatarSize: 22;
    readonly gap: 8;
    readonly suffixGap: 4;
    readonly name: {
        readonly textVariant: "label";
        readonly emphasis: "strong";
    };
    readonly suffix: {
        readonly textVariant: "label";
        readonly color: Readonly<{
            source: "theme";
            key: "textMuted";
            alpha?: number;
        }>;
        readonly separator: "·";
    };
    readonly hitSlopBlock: 12;
    readonly pressedOpacity: 0.86;
};
/**
 * QuickActions: two to four peer actions on an item page as one equal-width row of tiles, each its glyph over its
 * word (GitHub Mobile Star · Fork · Watch; Utilverse 좋아요 · 리믹스 · 홈에 추가 · 공유하기, 2026-12-07). Glyph over word
 * because four words beside their glyphs do not fit a phone width. The tile is the theme `surface` with the medium
 * corner and keeps the 44 touch height through its padding, not a larger type step; the glyph is the 16 inline size.
 * A selected tile (a given like, an added item) is told by the product's glyph and the accessible selected state, not
 * by a second fill.
 */
export declare const quickActionsRecipe: {
    readonly minItems: 2;
    readonly maxItems: 4;
    readonly gap: 8;
    readonly tile: {
        readonly minHeight: 44;
        readonly gap: 4;
        readonly paddingBlock: 8;
        readonly paddingInline: 4;
        readonly radius: "md";
        readonly background: Readonly<{
            source: "theme";
            key: "surface";
            alpha?: number;
        }>;
        /**
         * The hairline a tile draws when its fill is the same colour as its ground (`cardEdge`): inside a raised overlay
         * (Sheet or Dialog `surface="elevated"`), which paints the same `surface`, or on a canvas whose `bg` is `surface`.
         * It replaces a grey fill, as `listRecipe` filled cards do (2026-12-08 portfolio rule "회색 채움을 배경색으로 쓰지 않는다";
         * Utilverse 미니앱 더보기 sheet, C11·C13; white canvas 2026-12-09).
         */
        readonly edge: Readonly<{
            source: "theme";
            key: "border";
            alpha?: number;
        }>;
        readonly pressedOpacity: 0.86;
        readonly disabledOpacity: 0.5;
    };
    readonly icon: {
        readonly size: 16;
        readonly strokeWidth: 2;
        readonly color: Readonly<{
            source: "theme";
            key: "text";
            alpha?: number;
        }>;
    };
    readonly label: {
        readonly textVariant: "label";
        readonly emphasis: "medium";
        readonly lines: 1;
    };
};
/**
 * ItemSummary: the head of an item page in the repository layout (GitHub Mobile repo head; Utilverse 미니앱 정보,
 * 2026-12-07): a 56 artwork tile, then beside it the owner's IdentityLink over the item title (the page's one `title`
 * step, two lines) with an optional badge, then under the row a muted one-line description, the origin link
 * ("forked from") and an inline statistic line. The tile is a repository avatar, not a hero, so it stays 56.
 */
export declare const itemSummaryRecipe: {
    readonly artworkSize: 56;
    readonly gap: 12;
    readonly headGap: 16;
    readonly titleBlockGap: 4;
    readonly titleGap: 8;
    readonly title: {
        readonly textVariant: "title";
        readonly emphasis: "strong";
        readonly lines: 2;
    };
    readonly description: {
        readonly textVariant: "body";
        readonly color: Readonly<{
            source: "theme";
            key: "textMuted";
            alpha?: number;
        }>;
    };
    readonly origin: {
        readonly iconSize: 16;
        readonly gap: 4;
        readonly textVariant: "label";
        readonly hitSlopBlock: 12;
        readonly pressedOpacity: 0.86;
    };
};
//# sourceMappingURL=component-recipes.d.ts.map