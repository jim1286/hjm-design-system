import { type DrawingGuide, type DrawingInk, type DrawingShape } from "@hjmds/design-contracts/components/drawing-pad";
import type { HjmCompositionStyleProp } from "./composition-style.js";
export type { DrawingGuide, DrawingInk, DrawingShape };
export type DrawingViewProps = Readonly<{
    /** Accessible name of the picture. */
    label: string;
    /** What DrawingPad gave to `onValueChange`. It knows its own shape. */
    value: string;
    /** The guide it was drawn on, to show it too. Default none: only the strokes. */
    guide?: DrawingGuide | undefined;
    /** Canonical layout-only placement: give a width; the height follows the drawing's shape. */
    layoutStyle?: HjmCompositionStyleProp;
}>;
/** DrawingView (beta): a drawing shown small in a row or large on a page. Not a press target. */
export declare function DrawingView({ label, value, guide, layoutStyle }: DrawingViewProps): import("react").JSX.Element;
export type DrawingPadProps = Readonly<{
    /** Accessible name of the pad. */
    label: string;
    /** The drawing as one string; `""` is an empty pad. Store it as it is. */
    value: string;
    /** Once a stroke is finished or undone, not while the finger moves. */
    onValueChange: (value: string) => void;
    /** Pen colours in order, each with its name. The first is picked at the start. */
    inks: readonly Readonly<{
        ink: DrawingInk;
        label: string;
    }>[];
    labels: Readonly<{
        inks: string;
        eraser: string;
        undo: string;
    }>;
    /** Paper of an empty pad. A drawing keeps the shape it was started on. Default `"square"`. */
    shape?: DrawingShape | undefined;
    /** Letters, boxes or squares to draw on. Default none. */
    guide?: DrawingGuide | undefined;
    /** Longest `value` the product can store. A stroke that would pass it is not added. Default 8,000. */
    maxLength?: number;
    /** A stroke was refused for `maxLength`: tell the person the page is full. */
    onFull?: () => void;
    /** Default `false`. */
    disabled?: boolean;
    /** Canonical layout-only placement. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}>;
/**
 * DrawingPad (beta): a pad drawn or written on with a finger, with its colours, eraser and undo below. The eraser paints the
 * paper colour and is undone like a stroke; a guide lies over the ink, so it stays. For a full-screen editor that exports a
 * photo use DrawingEditor.
 */
export declare function DrawingPad({ label, value, onValueChange, inks, labels, shape, guide, maxLength, onFull, disabled, layoutStyle }: DrawingPadProps): import("react").JSX.Element;
//# sourceMappingURL=drawing-pad.d.ts.map