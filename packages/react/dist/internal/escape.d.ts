import type { KeyboardEvent as ReactKeyboardEvent } from "react";
/**
 * Something open that an Escape can end. `popup` layers (Popover, ContextMenu, a drag) stand on a `surface` (Dialog,
 * Sheet, SidePanel), so they come before it whichever was opened first.
 */
export type EscapeLayer = Readonly<{
    kind: "surface" | "popup";
    /** Whether this Escape is for the layer; asked as the key goes down and again before it is dismissed. */
    claims(event: KeyboardEvent): boolean;
    /** Whether the target is in the layer, so that handlers inside it get the key first. */
    contains(target: Node): boolean;
    /** Absent for a layer that ends itself from its own listener: it only keeps the key from the layers under it. */
    dismiss?(): void;
}>;
/**
 * The one way a layer gets its Escape: one key ends one layer, the innermost. Handlers inside the layer have their turn
 * first and say they used the key with `preventDefault()`. Then the layer's React boundary (`settleEscape`) decides, so
 * handlers of the page behind, React ancestors of the portal included, see a used key as `defaultPrevented`.
 */
export declare function listenForEscape(layer: EscapeLayer): () => void;
/**
 * `onKeyDown` of the element that wraps a layer's content. Every portal's React handlers run in one native listener on
 * its container, so only a React handler stands between the content and what is behind it.
 */
export declare function settleEscape(event: ReactKeyboardEvent): void;
//# sourceMappingURL=escape.d.ts.map