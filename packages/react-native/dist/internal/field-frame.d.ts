import type { ComponentRef } from "react";
import { type ThemeColors } from "@hjmds/design-contracts/colors";
import { radius as radiusTokens } from "@hjmds/design-contracts/foundations";
import { type FieldFrameState } from "@hjmds/design-contracts/recipes/base";
import { type ReactNode, type RefObject } from "react";
import { View, type StyleProp, type TextInput, type TextStyle, type ViewProps, type ViewStyle } from "react-native";
import { Text } from "../primitives.js";
/**
 * The shared Field error announcement (Web: internal/field-error.tsx). Android announces the assertive
 * live region; iOS ignores live regions, so each new or changed error is announced once. Before 1.31
 * only MessageComposer and FieldGroup announced on iOS (2026-10-18), so other field errors were silent.
 */
export declare function useFieldErrorAnnouncement(error: string | undefined): void;
/** Tells the Sheet body around the field of an error that comes up. One the field opened with moves nothing. */
export declare function useFieldErrorReveal(error: string | undefined): RefObject<ComponentRef<typeof Text> | null>;
export declare function FieldMessage({ error, supportText, descriptionAlign }: Readonly<{
    error?: string;
    supportText?: string;
    descriptionAlign?: "start" | "end";
}>): import("react").JSX.Element | null;
/** The one field label (fieldRecipe.label). Select, Combobox and the pickers drew their own at 12, beside TextField's 14. */
export declare function FieldLabel({ children, required, disabledOpacity }: Readonly<{
    children: string;
    required?: boolean;
    disabledOpacity?: number;
}>): import("react").JSX.Element;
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
 * It fades over the resting border, which never changes colour, so focus arrives as one movement (2026-12-23).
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
 * Line height of a one-line editor. iOS puts the glyphs at the bottom of a taller line instead of its middle, so the
 * text sat below the icons beside it (2026-12-23 captures); the frame already owns the height, so iOS leaves it out.
 */
export declare function singleLineEditorLineHeight(lineHeight: number): TextStyle;
type FieldControlFrameInput = Readonly<{
    /** A text editor inside holds focus. Touch triggers (Select, DatePicker, TimePicker) leave it out. */
    focused?: boolean;
    invalid?: boolean;
    minHeight?: number;
    /** Radius role; `md` like every one-line field. */
    radius?: keyof typeof radiusTokens;
    background?: string;
    paddingHorizontal?: number;
    /** A visible label stands inside, over the value (fieldRecipe.inside); draw it with `FieldInsideColumn`. */
    inside?: boolean;
}>;
/**
 * The one box every field-like control draws: a single resting outline around the theme's base surface, the shared
 * height and inset, and the state ring. Nothing inside it adds a divider or a second border (2026-12-23). Put `ring`
 * last inside the element that takes `style`; that element must not clip.
 */
export declare function useFieldControlFrame({ focused, invalid, minHeight, radius, background, paddingHorizontal, inside, }?: FieldControlFrameInput): Readonly<{
    style: ViewStyle & {
        paddingHorizontal: number;
    };
    ring: ReactNode;
    labelColor: string;
    affixMargin: number;
}>;
/**
 * The label line over the value, between the affixes of a frame that took `inside`. The line is drawn only: the editor
 * or the trigger already carries the label as its accessible name, and reading it here said it twice.
 */
export declare function FieldInsideColumn({ label, color, required, intrinsic, children }: Readonly<{
    label: string;
    /** `labelColor` of the frame. */
    color: string;
    required?: boolean;
    /** Keeps the width of the content as the basis, for a trigger that may be sized by it. */
    intrinsic?: boolean;
    children: ReactNode;
}>): import("react").JSX.Element;
/** A press on the label, the padding or a decorative affix goes to the editor; buttons inside keep their own press. */
export declare function fieldFramePress(enabled: boolean, editor: RefObject<ComponentRef<typeof TextInput> | null>): ViewProps;
/**
 * How far a trailing action's target passes the frame's inset. Its glyph sits in the middle of a 36–44 target, so a
 * target placed inside the inset drew the glyph up to 28 from the frame and one flush with the frame drew it at 12, on
 * fields stacked in one form (2026-12-23 iOS captures). Negative as `marginEnd`, it puts the glyph's end on the inset,
 * where the text begins on the other side, and the target keeps its size.
 */
export declare function fieldActionOverhang(target: number, glyphSize: number): number;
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
 * The done key above an iOS number pad, labelled with the provider's `keyboardDoneLabel`. Those pads (number-pad,
 * decimal-pad, phone-pad) have no return key, so a number field could only be left by tapping another field
 * (2026-12-16 Utilverse QA). React Native's iOS TextInput already draws a one-button toolbar for exactly these keyboard
 * types once `inputAccessoryViewButtonLabel` is set. Its button is the field's return key: it submits, and blurs only under
 * the default `submitBehavior` (`blurAndSubmit`); a field with `submit` keeps focus and the key does not close the keyboard
 * (2026-12-16 Utilverse QA, a number-pad TextField in a footer). React Native skips the toolbar for every other keyboard
 * and when the caller links its own `inputAccessoryViewID`. The deprecated
 * `InputAccessoryView` component (warned on use since RN 0.88, slated for removal) is not needed for this. Spread before
 * the caller's props so a product's own label still wins.
 */
export declare function keyboardDoneProps(label: string | undefined): Readonly<{
    inputAccessoryViewButtonLabel?: string;
}>;
/**
 * react-native-web leaves the browser's own focus outline on the editor's `<input>`/`<textarea>`, a second rectangle
 * inside the frame that already shows focus (2026-12-13 Utilverse web host). The frame is the focus indicator.
 * `outlineStyle: "none"` is a CSS value React Native's style type does not list, hence the web-only spread.
 */
export declare const webEditorReset: TextStyle;
export {};
//# sourceMappingURL=field-frame.d.ts.map