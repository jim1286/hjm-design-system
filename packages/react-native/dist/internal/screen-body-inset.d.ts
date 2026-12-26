import { type ComponentRef } from "react";
import type { View } from "react-native";
/**
 * Inline padding of the nearest ScreenLayout body (0 outside one, with `body-edge`/`none`, and inside overlays).
 * A horizontal rail with `bleed` reaches this far past its box and pads the same amount back inside its scroll
 * content (`listRowScrollRoom(outset)`), so it scrolls to the screen edges while its first and last items sit on the
 * gutter. Products used to drop the whole body gutter (`contentInset="body-edge"`) and re-add 16 per section to get
 * one edge-to-edge carousel (spint home, 2026-10-17). Web reads the same value from `--hjm-screen-body-inline`.
 */
export declare const ScreenBodyInsetContext: import("react").Context<number>;
/**
 * How the nearest ScreenLayout body scrolls: `screen` (the layout's own ScrollView), `content` (the child scroller
 * owns the body), or null outside a body and inside overlays. A VirtualList that fills its slot needs `content`: in a
 * screen-scrolled body it would nest in an unbounded ScrollView and neither bound nor virtualise
 * (2026-12-08 HJM extension design 2 §3).
 */
export declare const ScreenBodyScrollContext: import("react").Context<"screen" | "content" | null>;
/**
 * True inside a Sheet, which already pads its content inline (`sheetRecipe.content.paddingHorizontal`). A ScreenLayout
 * there drops its own inline gutter and keeps its vertical rhythm, so the sheet's inset applies once. With both, a
 * CommentThreadScreen in Utilverse's 댓글 sheet put its rows 16 further in than the sheet title (2026-12-08 device QA:
 * title 24, avatar about 49 from the sheet edge). Web: `.hjm-sheet .hjm-screen` in styles.css.
 */
export declare const HostInlineInsetContext: import("react").Context<boolean>;
/**
 * The visible extent of the nearest screen-scrolled ScreenLayout body (`ScreenBodyScrollContext` is `screen`; read it
 * only then, since overlays reset that context and not this one). `visibleBottom` is the viewport's height less the
 * body's bottom padding, in the scroll content's coordinates with the body at rest (null until the viewport is
 * measured); `content()` is the scroll content view, which `measureLayout` places a descendant against without the
 * scroll offset. A SwipeDeck sized from its width alone grew past the viewport of a short body and put its button
 * row under the tab bar (2026-12-17 Utilverse draft preview, about 430pt of body); a flex layout cannot bound it there,
 * because a scroll body's content has no height to shrink into.
 */
export type ScreenBodyViewport = Readonly<{
    visibleBottom: number | null;
    content(): ScreenBodyContentHost | null;
}>;
export type ScreenBodyContentHost = ComponentRef<typeof View>;
export declare const ScreenBodyViewportContext: import("react").Context<Readonly<{
    visibleBottom: number | null;
    content(): ScreenBodyContentHost | null;
}> | null>;
//# sourceMappingURL=screen-body-inset.d.ts.map