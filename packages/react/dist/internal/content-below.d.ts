import { type RefObject } from "react";
/** Tells a bar below `body` whether content is still hidden under it, so its fade ends with the content. */
export declare function useContentBelow(body: RefObject<HTMLElement | null>, bar: RefObject<HTMLElement | null>, enabled: boolean): void;
/** A sticky bar covers content only while it is held above its own place at the end of its container. */
export declare function useStuckAboveContent(bar: RefObject<HTMLElement | null>, enabled: boolean): void;
//# sourceMappingURL=content-below.d.ts.map