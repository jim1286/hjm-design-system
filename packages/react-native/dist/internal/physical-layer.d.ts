import type { ReactNode } from "react";
/**
 * The ground for marks placed by measured `x`. `onLayout` reports `x` from the physical left edge, but on a right-to-left
 * device React Native turns a style's `left` into `start`, which the surrounding direction then resolves to the right.
 * With a left-to-right direction of its own the layer keeps `left` on the left on every device, whatever direction the
 * items beside it read in. It fills its parent's padding box, so the coordinates stay the parent's.
 */
export declare function PhysicalLayer({ children }: Readonly<{
    children: ReactNode;
}>): import("react").JSX.Element;
//# sourceMappingURL=physical-layer.d.ts.map