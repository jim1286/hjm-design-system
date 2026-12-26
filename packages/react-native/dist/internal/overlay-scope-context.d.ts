export type OverlayScope = Readonly<{
    /** Whether the screen that declares the overlay is in front. */
    active: boolean;
    /** What that screen shows. An overlay opened for one id has left once the id changes. */
    id?: string;
}>;
export type UseOverlayScope = () => OverlayScope | null;
export declare const OverlayScopeContext: import("react").Context<UseOverlayScope>;
//# sourceMappingURL=overlay-scope-context.d.ts.map