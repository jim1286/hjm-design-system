/**
 * True inside a GridReveal that waits for `ready`. An Image in it covers its picture until it has loaded: the host draws
 * the picture before the load event reaches the product, so the finished picture showed first and was then masked
 * (2026-12-23 iOS recording, about 0.2s). The Image does the covering because only it knows a failure: its fallback, and
 * whatever stands beside it, is never hidden.
 */
export declare const HeldPictureContext: import("react").Context<boolean>;
//# sourceMappingURL=held-picture.d.ts.map