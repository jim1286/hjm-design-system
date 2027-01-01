import { type ComponentRef, type ReactNode, type RefObject } from "react";
import { Animated, type ScrollView, type View } from "react-native";
type Member = {
    measure(): void;
    range: Readonly<{
        start: number;
        end: number;
    }> | null;
    onStuck(stuck: boolean): void;
    onSettled(y: number): void;
};
export type ScreenScrollStage = Readonly<{
    offset: Animated.Value;
    /** What an overlay header covers at the top of the scroller. */
    inset(): number;
    content(): ComponentRef<typeof View> | null;
    join(member: Member): () => void;
    /** From the scroller: its offset, and every moment its content may have moved. */
    onOffset(y: number): void;
    remeasure(): void;
}>;
/** The nearest screen-scrolled ScreenLayout body; null in a body that scrolls itself and inside overlays. */
export declare const ScreenScrollStageContext: import("react").Context<Readonly<{
    offset: Animated.Value;
    /** What an overlay header covers at the top of the scroller. */
    inset(): number;
    content(): ComponentRef<typeof View> | null;
    join(member: Member): () => void;
    /** From the scroller: its offset, and every moment its content may have moved. */
    onOffset(y: number): void;
    remeasure(): void;
}> | null>;
/** Attaches a value to one axis of a scroller's native scroll event; in a browser the caller sets it from its handler. */
export declare function attachScrollValue(scroller: ComponentRef<typeof ScrollView> | null, axis: "x" | "y", value: Animated.Value): (() => void) | null;
/** `onCovered` tells whether a pinned header stands where the bar's fade would draw over it. */
export declare function useScreenScrollStage(scroller: RefObject<ComponentRef<typeof ScrollView> | null>, topInset: number): Readonly<{
    stage: ScreenScrollStage;
    covered: boolean;
}>;
/**
 * A second drawing of a header, shown only while the one in `frame` has left the top. Reading order keeps the original;
 * this one is for the eyes and the finger. Render it last inside `frame`.
 */
export declare function StickyHeader({ frame, height, keep, arrive, children }: Readonly<{
    frame: RefObject<ComponentRef<typeof View> | null>;
    height: number;
    /** Content that stays visible under the header before the end of the frame pushes it away. */
    keep: number;
    /** Distance over which it fades in; 0 when it replaces a header that stands in exactly the same place. */
    arrive?: number;
    children: ReactNode;
}>): import("react").JSX.Element | null;
export {};
//# sourceMappingURL=sticky-header.d.ts.map