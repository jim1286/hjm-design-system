import { type ReactNode } from "react";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import { type IconButtonEdge } from "@hjmds/design-contracts/recipes";
export type NotificationBellProps = Readonly<{
    label: string;
    count: number;
    icon: ReactNode;
    onPress: () => void;
    disabled?: boolean;
    active?: boolean;
    /** Container edge(s) the bell sits on, as IconButton `edge`: its glyph slot lands on the container inset (top-bar end). */
    edge?: IconButtonEdge;
    /** Canonical layout-only placement on the root element. Controlled visual keys are excluded. `width` is ignored: the badge is anchored to the icon's edge. */
    layoutStyle?: HjmCompositionStyleProp;
    /**
     * `count` (default): the floating number. `dot`: only "something unread", a dot on the glyph's top-end corner, for
     * surfaces where the number is not worth reading (2026-12-07 Utilverse messages-tab bell). The dot has no name of its own,
     * so `label` must say whether anything is unread.
     */
    indicator?: NotificationBellIndicator;
}>;
export type NotificationBellIndicator = "count" | "dot";
export declare function NotificationBell({ label, count, icon, onPress, disabled, active, edge, layoutStyle, indicator }: NotificationBellProps): import("react").JSX.Element;
//# sourceMappingURL=notification-bell.d.ts.map