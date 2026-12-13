import type { ComponentRef } from "react";
import { type ThemeColors } from "@hjmds/design-contracts/colors";
import { type FieldFrameState } from "@hjmds/design-contracts/recipes/base";
import { type ReactNode, type RefObject } from "react";
import { View, type StyleProp, type TextStyle, type ViewStyle } from "react-native";
/**
 * The shared Field error announcement (Web: internal/field-error.tsx). Android announces the assertive
 * live region; iOS ignores live regions, so each new or changed error is announced once. Before 1.31
 * only MessageComposer and FieldGroup announced on iOS (2026-10-18), so other field errors were silent.
 */
export declare function useFieldErrorAnnouncement(error: string | undefined): void;
/** Error line for controls that draw their own caption (Select, Combobox) with the same announcement. */
export declare function FieldErrorText({ error }: Readonly<{
    error: string;
}>): import("react").JSX.Element;
export declare function FieldMessage({ error, supportText, descriptionAlign }: Readonly<{
    error?: string;
    supportText?: string;
    descriptionAlign?: "start" | "end";
}>): import("react").JSX.Element | null;
export declare function NativeFieldFrame({ label, required, error, description, descriptionAlign, children, style, groupControl, disabledOpacity, frameRef }: Readonly<{
    label?: string;
    required?: boolean;
    error?: string;
    description?: string;
    descriptionAlign?: "start" | "end";
    children: ReactNode;
    style?: StyleProp<ViewStyle>;
    groupControl?: boolean;
    disabledOpacity?: number;
    frameRef?: RefObject<ComponentRef<typeof View> | null>;
}>): import("react").JSX.Element;
/**
 * The field frame's state stroke and focus halo (fieldRecipe.states, fieldRecipe.focusHalo, resolveFieldFrameState),
 * drawn as an overlay so the frame keeps its resting border and never resizes: growing the frame's own border moved
 * the text and grew a one-line field by 2pt whenever focus or validity changed (2026-12-13). Place it last inside the
 * frame with `offset` = minus the frame's border width (an absolute child is placed from the padding edge), or as a
 * sibling over a frame that clips its children with `offset` 0. The halo is an `outline`: it follows the radius, takes
 * no space and is not clipped by the frame, though a scroll container flush against the field still clips it.
 */
export declare function FieldStateRing({ color, state, restWidth, radius, offset }: Readonly<{
    /** The resolved `state.border` colour (six-digit hex from the palette). */
    color: string;
    state: FieldFrameState;
    restWidth: number;
    radius: number;
    offset: number;
}>): import("react").JSX.Element | null;
/**
 * Caret and selection in the focus colour (fieldRecipe.caret). Spread before the caller's props so a product value
 * still wins. Android paints `selectionColor` as an opaque highlight over the text, so it gets the translucent value
 * and its caret and handles the opaque one; iOS tints caret, handles and highlight from `selectionColor`.
 */
export declare function fieldCaretProps(colors: ThemeColors): Readonly<{
    selectionColor: string;
    cursorColor?: string;
    selectionHandleColor?: string;
}>;
/**
 * react-native-web leaves the browser's own focus outline on the editor's `<input>`/`<textarea>`, a second rectangle
 * inside the frame that already shows focus (2026-12-13 Utilverse web host). The frame is the focus indicator.
 * `outlineStyle: "none"` is a CSS value React Native's style type does not list, hence the web-only spread.
 */
export declare const webEditorOutlineReset: TextStyle;
//# sourceMappingURL=field-frame.d.ts.map