import { useContext, type Context, type ReactNode } from "react";

import { KeyboardAvoidanceContext } from "../keyboard.js";
import { AvatarMaxSizeContext, AvatarSlotContext, PortraitSizeContext } from "./avatar-slot.js";
import { BottomNavigationInsetContext, BottomNavigationInsetReporterContext } from "./bottom-navigation-inset.js";
import { CalendarPaintContext } from "./calendar-paint.js";
import { FilledSlotContext } from "./filled-slot.js";
import { GlyphAppearanceContext, IconInkContext } from "./glyph-appearance.js";
import { HiddenPaneContext } from "./hidden-pane.js";
import { HostTopForgetContext, HostTopTintContext } from "./host-top-tint.js";
import { NavigationReselectContext } from "./navigation-reselect.js";
import { RaisedSurfaceContext } from "./raised-surface.js";
import { SurfaceFillContext } from "./surface-fill.js";
import { HostInlineInsetContext, ScreenBodyInsetContext, ScreenBodyScrollContext, ScreenBodyViewportContext } from "./screen-body-inset.js";
import { ScreenFooterContext, ScreenHeaderEdgeReporterContext } from "./screen-footer.js";
import { BodyOffsetReporterContext, ContentBelowContext, ContentBelowReporterContext } from "./scroll-edge-fade.js";
import { SheetBodyContext, SheetBodyScrollContext } from "./sheet-body-scroll.js";
import { ScreenScrollStageContext } from "./sticky-header.js";
import { AuthScreenHeroContext, DangerActionContext, FieldErrorRevealContext, FieldInvalidContext, ListItemLeadingContext, ListItemMotionContext, MediaAlbumPageContext, MessageHoldContext, ProfileEditContext, ScreenRefreshContext } from "./slot-contexts.js";
import { FrameContentContext, noFrameEdges, RowFrameEdgesContext, SurfaceFrameContext } from "./surface-frame.js";
import { InheritedTextAlignContext } from "./text-align.js";
import { InheritedTextColorContext } from "./text-colors.js";

type Cut = (children: ReactNode) => ReactNode;
const cut = <T,>(Target: Context<T>, value: T): Cut => children => <Target.Provider value={value}>{children}</Target.Provider>;

/**
 * Everything a component says to the content of its own box. A new context belongs here unless it is one of those below.
 *
 * Left alone, because they are as true inside an overlay as where it was opened: the theme, brand palette and safe area
 * (provider.tsx); the toast region and the alert queue, services an overlay calls; the region that contains overlays, the
 * overlay stack and the focus layers, which exist to cross overlays; ListMotion, whose rows are named members and not
 * whatever happens to be inside; and what coordinates touch and focus events, which bubble along the React tree through
 * an overlay (SheetScrollOwnership: a drag area in a Dialog opened from a Sheet must still hold that Sheet;
 * NestedKeyboardOwners, RegionKeyboardOwnership: whose keyboard is up).
 */
const cuts: readonly Cut[] = [
  // The card, list row or slot around it.
  cut(SurfaceFrameContext, null), cut(SurfaceFillContext, null), cut(FrameContentContext, null), cut(RowFrameEdgesContext, noFrameEdges),
  cut(ListItemLeadingContext, null), cut(ListItemMotionContext, null), cut(FilledSlotContext, false), cut(AvatarSlotContext, null), cut(AvatarMaxSizeContext, null), cut(PortraitSizeContext, null), cut(MediaAlbumPageContext, null), cut(MessageHoldContext, null),
  // The ink and alignment of the ground it was declared on.
  cut(InheritedTextColorContext, undefined), cut(InheritedTextAlignContext, undefined),
  cut(GlyphAppearanceContext, null), cut(IconInkContext, null),
  cut(FieldInvalidContext, false), cut(DangerActionContext, false),cut(FieldErrorRevealContext, null), cut(CalendarPaintContext, null), cut(AuthScreenHeroContext, {}), cut(ProfileEditContext, undefined),
  // The screen it covers: its body, footer, bars and refresh, and a Sheet's pull.
  cut(ScreenBodyInsetContext, 0), cut(ScreenBodyScrollContext, null), cut(ScreenBodyViewportContext, null), cut(ScreenScrollStageContext, null),
  cut(ScreenFooterContext, null), cut(ScreenHeaderEdgeReporterContext, null), cut(ScreenRefreshContext, null),
  cut(ContentBelowContext, undefined), cut(ContentBelowReporterContext, null), cut(BodyOffsetReporterContext, null),
  cut(BottomNavigationInsetContext, 0), cut(BottomNavigationInsetReporterContext, null), cut(NavigationReselectContext, null), cut(HostTopTintContext, null), cut(HostTopForgetContext, null),
  cut(SheetBodyContext, false), cut(SheetBodyScrollContext, null), cut(HiddenPaneContext, false),
  // A layout around it does not lift the overlay above the keyboard; one that lifts itself says so to its own body.
  cut(KeyboardAvoidanceContext, false),
];

export type OverlayGroundProps = Readonly<{
  /** The overlay paints the theme's `surface` (RaisedSurfaceContext). */
  raised?: boolean;
  /** The overlay pads its content inline itself (HostInlineInsetContext). */
  padsInline?: boolean;
}>;

/**
 * An overlay is a ground of its own: what the place it was declared in says to its own content does not reach into it,
 * although React context does. Every overlay, and every bare `Modal` here, wraps its content in this one.
 */
export function OverlayGround({ raised = false, padsInline = false, children }: OverlayGroundProps & Readonly<{ children: ReactNode }>) {
  return <RaisedSurfaceContext.Provider value={raised}><HostInlineInsetContext.Provider value={padsInline}>
    {cuts.reduceRight<ReactNode>((content, apply) => apply(content), children)}
  </HostInlineInsetContext.Provider></RaisedSurfaceContext.Provider>;
}

// What decides how content looks where it stands. Nothing here reports back to that place or measures it.
const look = <T,>(Target: Context<T>) => (): Cut => cut(Target, useContext(Target));
const looks: readonly (() => Cut)[] = [
  look(SurfaceFrameContext), look(SurfaceFillContext), look(FrameContentContext), look(RowFrameEdgesContext), look(AvatarSlotContext), look(AvatarMaxSizeContext), look(PortraitSizeContext),
  look(InheritedTextColorContext), look(InheritedTextAlignContext), look(GlyphAppearanceContext), look(IconInkContext),
  look(FieldInvalidContext), look(CalendarPaintContext), look(AuthScreenHeroContext), look(ProfileEditContext),
  look(RaisedSurfaceContext),
];

/**
 * For an overlay that draws the content of the place it was opened from once more (the hold menu's preview): called
 * where the overlay is declared, it dresses that one copy as the original is, inside an OverlayGround that ends the rest.
 */
export function useDeclaredLook(): (children: ReactNode) => ReactNode {
  const worn = looks.map(read => read());
  return children => worn.reduceRight<ReactNode>((content, apply) => apply(content), children);
}
