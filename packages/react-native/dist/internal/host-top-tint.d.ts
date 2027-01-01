type Report = (key: object, tint: string | null) => void;
/** ScreenHost's ear: each screen that starts right under the status bar says what colour it goes on with there. */
export declare const HostTopTintContext: import("react").Context<Report | null>;
/** The newest screen decides, tinted or not, so a plain screen pushed over a tinted one clears the strip and its going back restores it. */
export declare function useHostTopTint(): Readonly<{
    tint: string | null;
    report: Report;
    forget: (key: object) => void;
}>;
export declare const HostTopForgetContext: import("react").Context<((key: object) => void) | null>;
/** `under`: this screen was measured to start at the status bar's lower edge. A pane or a screen in a sheet never reports. */
export declare function useReportTopTint(under: boolean, tint: string | null): void;
export {};
//# sourceMappingURL=host-top-tint.d.ts.map