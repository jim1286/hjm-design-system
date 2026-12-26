import type { ComponentRef } from "react";
import { type LinkDescriptor, type LinkDestination } from "@hjmds/design-contracts/components/link";
import type { SemanticIconName } from "@hjmds/design-contracts/components/icon";
import { type ElevationStep } from "@hjmds/design-contracts/foundations";
import { type LinkSize, type LinkTone, type IconButtonEdge, type IconButtonTone as ContractIconButtonTone, type IconButtonShape, type IconButtonSize } from "@hjmds/design-contracts/recipes";
import { type ButtonAlign as ContractButtonAlign, type ButtonAppearance as ContractButtonAppearance, type ButtonEdge as ContractButtonEdge, type ButtonShape as ContractButtonShape, type ButtonSize as ContractButtonSize, type ButtonTone as ContractButtonTone } from "@hjmds/design-contracts/recipes/base";
import { forwardRef, type ReactElement, type ReactNode } from "react";
import { type View as NativeView, type PressableProps } from "react-native";
import { type PressMotion } from "./internal/pressable-surface.js";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import { type NativeIconRenderProps } from "./primitives.js";
export type { PressMotion };
export type ButtonTone = ContractButtonTone;
export type ButtonSize = ContractButtonSize;
export type ButtonShape = ContractButtonShape;
export type ButtonAppearance = ContractButtonAppearance;
export type ButtonAlign = ContractButtonAlign;
export type ButtonEdge = ContractButtonEdge;
export type { IconButtonEdge, IconButtonShape, IconButtonSize } from "@hjmds/design-contracts/recipes";
export type ButtonProps = Omit<PressableProps, "accessibilityRole" | "accessibilityState" | "children" | "disabled" | "hitSlop" | "style"> & Readonly<{
    children?: ReactNode;
    tone?: ButtonTone;
    size?: ButtonSize;
    /** Frame geometry. `pill` replaces product code that overrode `borderRadius`. */
    shape?: ButtonShape;
    appearance?: ButtonAppearance;
    /** Label placement inside the frame; `leading` suits a full-width row action. */
    align?: ButtonAlign;
    /** Toggle state. Preserves tone background; reports selection to assistive tech. */
    selected?: boolean;
    disabled?: boolean;
    loading?: boolean;
    /** Explicit confirmed mutation result. Both text labels reserve the same slot in every state. */
    completion?: Readonly<{
        confirmed: boolean;
        label: string;
    }>;
    /** Keep the busy control discoverable by default; opt in only for legacy disabled semantics. */
    disableWhileLoading?: boolean;
    /** Allow the control to grow beyond its recipe height for large or custom content. */
    growWithContent?: boolean;
    loadingLabel?: ReactNode;
    leading?: ReactNode;
    trailing?: ReactNode;
    /**
     * Container edge(s) this button sits on (start/end follow the reading direction). A ghost button overhangs that
     * edge by its inline padding so the label or trailing glyph lines up with the inset (`resolveButtonEdgeOverhang`).
     */
    edge?: ButtonEdge;
    fullWidth?: boolean;
    /** `none` keeps the pressed opacity and drops the shrink, for a button tapped in quick succession. */
    pressMotion?: PressMotion;
    hitSlop?: PressableProps["hitSlop"];
    accessibilityState?: PressableProps["accessibilityState"];
    /** Canonical layout-only placement. Controlled visual and state keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
    renderLoadingIndicator?: (props: Readonly<{
        color: string;
        size: "small";
    }>) => ReactNode;
}>;
export declare const Button: ReturnType<typeof forwardRef<ComponentRef<typeof NativeView>, ButtonProps>>;
export type IconButtonTone = ContractIconButtonTone;
type IconButtonNameProps = Readonly<{
    label: string;
}>;
type IconButtonContentProps = Readonly<{
    children: ReactNode;
}>;
export type IconButtonProps = Omit<PressableProps, "accessibilityLabel" | "accessibilityRole" | "accessibilityState" | "children" | "disabled" | "hitSlop" | "style"> & IconButtonNameProps & IconButtonContentProps & Readonly<{
    tone?: IconButtonTone;
    size?: IconButtonSize;
    shape?: IconButtonShape;
    /** Toggle state. Preserves tone background; reports selection to assistive tech. */
    selected?: boolean;
    disabled?: boolean;
    loading?: boolean;
    /**
     * Container edge(s) this button sits on (start/end follow the reading direction). A ghost button keeps its touch
     * target but overhangs the edge by (diameter − glyph slot) / 2 so the glyph slot lines up with the container inset
     * (`resolveIconButtonEdgeOverhang`, 2026-10-17 measured audit). Framed tones align their frame and do not move.
     */
    edge?: IconButtonEdge;
    /**
     * Shadow token step for a floating control (iconButtonRecipe.elevation, default `none`). Filled tones only; an
     * elevated ghost button throws (Android draws no elevation without a fill).
     */
    elevation?: ElevationStep;
    /** Keep the busy control discoverable by default; opt in only for legacy disabled semantics. */
    disableWhileLoading?: boolean;
    /** `none` keeps the pressed opacity and drops the shrink, for a button tapped in quick succession. */
    pressMotion?: PressMotion;
    hitSlop?: PressableProps["hitSlop"];
    accessibilityState?: PressableProps["accessibilityState"];
    renderLoadingIndicator?: (props: Readonly<{
        color: string;
        size: "small";
    }>) => ReactNode;
    /** Canonical layout-only placement. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}>;
export declare const IconButton: ReturnType<typeof forwardRef<ComponentRef<typeof NativeView>, IconButtonProps>>;
type IconButtonLinkHostProps = Omit<PressableProps, "accessible" | "accessibilityLabel" | "accessibilityRole" | "accessibilityState" | "children" | "disabled" | "hitSlop" | "onPress" | "role" | "style">;
/** Pressable props HJM prepared for a router adapter (for example Expo Router `<Link asChild>`). */
export type IconButtonLinkRenderProps = IconButtonLinkHostProps & Readonly<{
    accessible: true;
    accessibilityLabel: string;
    accessibilityRole: "link";
    accessibilityState: NonNullable<PressableProps["accessibilityState"]>;
    children: ReactNode;
    disabled: boolean;
    hitSlop: PressableProps["hitSlop"];
    onPress: NonNullable<PressableProps["onPress"]>;
    role: "link";
    style: NonNullable<PressableProps["style"]>;
    destination: LinkDestination;
}>;
/**
 * Native navigation with IconButton paint, matching Web IconButtonLink. Routing follows the TopBarAction link
 * precedent: the product either handles `onNavigate` or composes its router link through `renderLink`.
 */
export type IconButtonLinkProps = IconButtonLinkHostProps & IconButtonNameProps & IconButtonContentProps & Readonly<{
    destination: LinkDestination;
    /** Optional when `renderLink` lets the router own activation. */
    onNavigate?: (destination: LinkDestination) => void | Promise<void>;
    renderLink?: (props: IconButtonLinkRenderProps) => ReactElement;
    /** The link points at the current screen: unchanged tone background and `accessibilityState.selected`. */
    current?: boolean;
    disabled?: boolean;
    tone?: IconButtonTone;
    size?: IconButtonSize;
    shape?: IconButtonShape;
    edge?: IconButtonEdge;
    hitSlop?: PressableProps["hitSlop"];
    /** Canonical layout-only placement. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}>;
export declare function IconButtonLink({ label, children, destination, onNavigate, renderLink, current, disabled, tone, size, shape, edge, hitSlop, layoutStyle, ...props }: IconButtonLinkProps): import("react").JSX.Element;
export type LinkProps = Omit<PressableProps, "accessibilityLabel" | "accessibilityRole" | "children" | "disabled" | "style"> & Readonly<{
    descriptor: LinkDescriptor;
    /** Product router boundary for both internal and external destinations. */
    onNavigate: (destination: LinkDestination) => void | Promise<void>;
    leading?: ReactNode;
    trailing?: ReactNode;
    /**
     * Product glyph boundary for `descriptor.leadingIcon` / `trailingIcon`. HJM resolves size
     * (`linkRecipe.icon.glyph`), the link tone, decorative semantics and RTL mirroring through `Icon`,
     * so the caller only maps a semantic name to a glyph (for example `createLucideGlyph`).
     */
    renderIcon?: (props: NativeIconRenderProps<SemanticIconName>) => ReactNode;
    accessibilityHint?: string;
    /**
     * `brand` (default) or `neutral` (body text colour), as Web `tone`: a link inside a quiet metadata line that should
     * not compete with the screen's primary action (2026-12-07 Utilverse "forked from" line). It stays underlined.
     */
    tone?: LinkTone;
    /** `medium` (default) keeps `bodyLarge`; `small` steps the label down to `label` (linkRecipe.sizes) beside label text. */
    size?: LinkSize;
    /** Canonical layout-only placement. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}>;
export declare function Link({ descriptor, onNavigate, leading, trailing, renderIcon, accessibilityHint, tone, size, layoutStyle, ...props }: LinkProps): import("react").JSX.Element;
export { BottomCTA, type BottomCTAAction, type BottomCTAProps } from "./bottom-cta.js";
//# sourceMappingURL=actions.d.ts.map