/**
 * The white thumb of Switch and Slider (2026-12-23): no outline, one light shadow, the same in both themes. The 3:1
 * needed to find the control comes from the track beside it, not from a line around the thumb.
 */
export declare const thumbContract: {
    readonly background: Readonly<{
        source: "fixed";
        key: `#${string}`;
        alpha?: number;
    }>;
    readonly borderWidth: 0;
    readonly shadow: {
        readonly color: "#000000";
        readonly opacity: 0.2;
        readonly radius: 3;
        readonly offsetY: 1;
        readonly elevation: 2;
    };
};
/** Internal visual fragments keep future recipes from inventing new chrome. */
export declare const focusIndicatorContract: {
    readonly color: Readonly<{
        source: "theme";
        key: "contentBrand";
        alpha?: number;
    }>;
    readonly width: 2;
    readonly offset: 2;
};
export declare const fieldFrameContract: {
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
export declare const formSupportContract: {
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
export declare const floatingSurfaceContract: {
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
export declare const selectionTreatmentContract: {
    readonly chosen: {
        readonly mark: {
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
        readonly multipleMark: "selectionControl";
        readonly reserveBox: true;
    };
    readonly current: {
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
        readonly labelFontWeight: "600";
    };
    readonly active: {
        readonly background: Readonly<{
            source: "theme";
            key: "bg";
            alpha?: number;
        }>;
        readonly ring: {
            readonly color: Readonly<{
                source: "theme";
                key: "contentBrand";
                alpha?: number;
            }>;
            readonly width: 1;
            readonly inset: true;
        };
    };
};
export type SelectionTreatmentKind = keyof typeof selectionTreatmentContract;
export declare const collectionItemContract: {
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
//# sourceMappingURL=component-contracts.d.ts.map