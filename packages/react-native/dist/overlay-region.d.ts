import { type ReactNode } from "react";
import type { HjmCompositionStyleProp } from "./composition-style.js";
export type OverlayRegionProps = Readonly<{
    /** The region's content. HJM overlays opened anywhere below present in the region's layer. */
    children: ReactNode;
    /**
     * How far system UI covers each edge of the region. Pass the window inset only for edges that touch the window
     * (a region under the host's top bar passes top 0). Required: the region cannot know where it sits in the window,
     * and a default would either pad the status bar twice or leave the home indicator uncovered.
     */
    safeAreaInsets: Readonly<{
        top: number;
        right: number;
        bottom: number;
        left: number;
    }>;
    /** Whether the region is in front. A region that is not takes no Android back press. Default true. */
    active?: boolean;
    /**
     * Called when the region goes from nothing open to an overlay open, and back. A host whose own controls sit beside the
     * region (a docked panel under a preview) can step aside so the overlay gets the region's height: Utilverse's draft
     * screen left a mini-app's Sheet two or three lines (2026-12-18 QA round 15). Not called for the region's first
     * state while nothing is open.
     */
    onOpenChange?: (open: boolean) => void;
    /** Placement only (default `flex: 1`). */
    layoutStyle?: HjmCompositionStyleProp;
}>;
/**
 * Keeps HJM overlays opened below it (Sheet, Dialog, AlertDialog, Menu, ImageViewer and what opens them: Select,
 * DatePicker, TimePicker) inside this view instead of the window. Outside a region they stay window-level Modals.
 *
 * While an overlay is open the region blocks touches to its content, hides the content from screen readers, sends
 * Android back to the topmost overlay, and gives overlays its own safe-area insets and keyboard viewport. What is
 * outside the region (a host top bar) stays visible, pressable and reachable by screen readers. ImmersiveOverlay,
 * ContextMenu, message reactions and the photo cropper are still window-level (overlay-stack.md).
 *
 * Grid and DescriptionList/StatisticGroup breakpoints, ToastRegion and FloatingActionButton read the region's measured
 * size instead of the window's. Which public exports present where is listed in `@hjmds/react-native/embeddability.json`.
 */
export declare function OverlayRegion({ children, safeAreaInsets, active, onOpenChange, layoutStyle }: OverlayRegionProps): import("react").JSX.Element;
//# sourceMappingURL=overlay-region.d.ts.map