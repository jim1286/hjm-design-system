import { type CSSProperties } from "react";
/**
 * True from the first render until `duration` has passed. The mark is taken off afterwards, because a CSS animation left
 * on an element starts again whenever a hidden tab or Activity shows it.
 */
export declare function useEntering(enabled: boolean, duration: number): boolean;
/** Values the `hjm-enter-*` keyframes read. Literal ms: the motion tokens are 0ms under reduced motion, where the fade stays. */
export declare function useEntranceStyle(): CSSProperties;
//# sourceMappingURL=entrance.d.ts.map