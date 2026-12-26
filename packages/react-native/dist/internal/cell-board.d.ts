import { type ComponentRef, type MutableRefObject, type ReactNode, type RefObject } from "react";
import { View, type LayoutChangeEvent } from "react-native";
import { type CellGridCellDescriptor, type CellGridContentAppearance, type CellGridLayout, type CellGridSelectedEdge, type CellGridVariant } from "@hjmds/design-contracts/components/cell-grid";
type Slot = Readonly<{
    width: number;
    height: number | undefined;
}>;
type CellBoardSlot = Readonly<{
    rootRef: RefObject<ComponentRef<typeof View> | null>;
    onLayout: (event: LayoutChangeEvent) => void;
    slot: Slot | null;
}>;
/** The room a board of cells may take, measured from its own root before the first paint. */
export declare function useCellBoardSlot(): CellBoardSlot;
/** Read at the time of a press, so a new inline callback does not redraw the cells. */
export type CellBoardHandlers = MutableRefObject<Readonly<{
    press?: ((id: string, index: number) => void) | undefined;
    longPress?: ((id: string, index: number) => void) | undefined;
    step?: (index: number) => void;
}>>;
export type CellBoardProps = Readonly<{
    cells: readonly CellGridCellDescriptor[];
    layout: CellGridLayout;
    variant: CellGridVariant;
    framed: boolean;
    disabled: boolean;
    selectedEdge: CellGridSelectedEdge;
    /**
     * `press`: every cell is a Pressable. `trace`: a touch area around the board takes the finger, and a cell answers only an
     * assistive activation. `none`: display only.
     */
    touch: "press" | "trace" | "none";
    longPress: boolean;
    handlers: CellBoardHandlers;
    renderCell: ((cell: CellGridCellDescriptor, index: number, appearance: CellGridContentAppearance) => ReactNode) | undefined;
    /** Something is drawn between the two layers: `plates` paint and announce, `contents` hold only the text and glyphs. */
    part?: "all" | "plates" | "contents";
}>;
/** The cells of CellGrid and CellTrace, at the size their owner resolved. */
export declare function CellBoard({ cells, layout, variant, framed, disabled, selectedEdge, touch, longPress, handlers, renderCell, part }: CellBoardProps): import("react").JSX.Element;
export {};
//# sourceMappingURL=cell-board.d.ts.map