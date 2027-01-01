import { type ReactNode } from "react";
/**
 * The heart ToggleFeedbackButton and LikeButton share: red in every state, filled when on and outlined when off, with
 * rays and a small pulse when it is turned on.
 */
export declare function BurstGlyph({ selected, active, plays, icon }: Readonly<{
    selected: boolean;
    active?: boolean;
    /**
     * Counts the presses that turned it on, 0 once turned off. Given, only a higher count plays, so a change that came
     * from elsewhere stays still; omitted, `selected` turning on plays.
     */
    plays?: number;
    icon?: ReactNode;
}>): import("react").JSX.Element;
//# sourceMappingURL=burst-glyph.d.ts.map