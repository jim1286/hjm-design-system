import type { HjmDesignProfile } from "@hjmds/design-contracts/design-profile";
import { type AriaAttributes, type Dispatch, type Ref, type SetStateAction } from "react";
/** ARIA's string "false" is valid; grammar/spelling express invalid input just like true. */
export declare function isAriaInvalid(value: AriaAttributes["aria-invalid"]): boolean;
export declare function classNames(...values: readonly (string | false | null | undefined)[]): string | undefined;
export declare function assignRef<Element>(ref: Ref<Element> | undefined, value: Element | null): void;
export declare function composeRefs<Element>(...refs: readonly (Ref<Element> | undefined)[]): (value: Element | null) => void;
type ControllableStateOptions<Value> = Readonly<{
    value?: Value;
    defaultValue: Value;
    onChange?: (value: Value) => void;
}>;
export declare function useControllableState<Value>({ value, defaultValue, onChange, }: ControllableStateOptions<Value>): readonly [
    Value,
    Dispatch<SetStateAction<Value>>
];
export declare function useWindowWidth(): number;
export declare function useElementWidth<Element extends HTMLElement>(externalRef?: Ref<Element>): readonly [number | undefined, (node: Element | null) => void];
export declare const DesignProfileContext: import("react").Context<Readonly<{
    id: string;
    controls?: Readonly<{
        button?: Readonly<{
            appearance: import("@hjmds/design-contracts/recipes/base").ButtonAppearance;
            shape: import("@hjmds/design-contracts/recipes/base").ButtonShape;
        }>;
        screenExit?: Readonly<{
            appearance: import("@hjmds/design-contracts/screen-patterns").ScreenExitAppearance;
        }>;
    }>;
    palette: Readonly<Record<import("@hjmds/design-contracts/colors").ResolvedTheme, Readonly<import("@hjmds/design-contracts/colors").ThemeColors>>>;
    tokens: Readonly<{
        radius: Readonly<Record<"sm" | "md" | "lg" | "xl" | "full", number>>;
        fontFamily: import("@hjmds/design-contracts/foundations").FontFamilyRoles;
        typography: Readonly<Record<"label" | "caption" | "title" | "body" | "heading" | "bodyLarge" | "titleLarge", Readonly<{
            fontSize: number;
            lineHeight: number;
            fontWeight: import("@hjmds/design-contracts/foundations").FontWeightValue;
            letterSpacing?: number;
        }>>>;
        heading: Readonly<Record<"level1" | "level2" | "level3" | "level4" | "level5", Readonly<{
            fontSize: number;
            lineHeight: number;
            fontWeight: import("@hjmds/design-contracts/foundations").FontWeightValue;
            letterSpacing?: number;
        }>>>;
        shadow: Readonly<Record<"overlay" | "raised" | "floating", Readonly<{
            color: string;
            opacity: number;
            radius: number;
            offsetY: number;
        }>>>;
    }>;
    material: Readonly<Record<"canvas" | "card", import("@hjmds/design-contracts/effect-surface").EffectSurfaceDescriptor | null> & {
        surface?: Readonly<{
            blurStrength: number;
            fillOpacity: number;
            insetShadows: readonly Readonly<Readonly<{
                color: string;
                opacity: number;
                radius: number;
                offsetY: number;
            }> & {
                offsetX: number;
            }>[];
        }> | null;
    }>;
    interactions: Readonly<{
        contentTransition: import("@hjmds/design-contracts/content-transition").ContentTransitionPreset;
        selectionMotion: "none" | "slide";
    }>;
    compositions: Readonly<{
        collection: "rows" | "cards" | "grid";
        toolbar: "inline" | "collapsible";
    }>;
    screens: Readonly<{
        overview: "dashboard" | "editorial" | "landscape";
    }>;
}> | undefined>;
export declare function useDesignProfileDefaults(): HjmDesignProfile | undefined;
export {};
//# sourceMappingURL=internal.d.ts.map