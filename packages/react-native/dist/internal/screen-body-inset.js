import { createContext } from "react";
/**
 * Inline padding of the nearest ScreenLayout body (0 outside one, with `body-edge`/`none`, and inside overlays).
 * A horizontal rail with `bleed` reaches this far past its box and pads the same amount back inside its scroll
 * content (`listRowScrollRoom(outset)`), so it scrolls to the screen edges while its first and last items sit on the
 * gutter. Products used to drop the whole body gutter (`contentInset="body-edge"`) and re-add 16 per section to get
 * one edge-to-edge carousel (spint home, 2026-10-17). Web reads the same value from `--hjm-screen-body-inline`.
 */
export const ScreenBodyInsetContext = createContext(0);
/**
 * How the nearest ScreenLayout body scrolls: `screen` (the layout's own ScrollView), `content` (the child scroller
 * owns the body), or null outside a body and inside overlays. A VirtualList that fills its slot needs `content`: in a
 * screen-scrolled body it would nest in an unbounded ScrollView and neither bound nor virtualise
 * (2026-12-08 HJM extension design 2 §3).
 */
export const ScreenBodyScrollContext = createContext(null);
/**
 * True inside a Sheet, which already pads its content inline (`sheetRecipe.content.paddingHorizontal`). A ScreenLayout
 * there drops its own inline gutter and keeps its vertical rhythm, so the sheet's inset applies once. With both, a
 * CommentThreadScreen in Utilverse's 댓글 sheet put its rows 16 further in than the sheet title (2026-12-08 device QA:
 * title 24, avatar about 49 from the sheet edge). Web: `.hjm-sheet .hjm-screen` in styles.css.
 */
export const HostInlineInsetContext = createContext(false);
export const ScreenBodyViewportContext = createContext(null);
//# sourceMappingURL=screen-body-inset.js.map