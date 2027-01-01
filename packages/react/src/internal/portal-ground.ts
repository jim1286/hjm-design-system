"use client";

import { createElement, type Context, type ReactNode } from "react";
import { ButtonSizeContext } from "./button-size.js";
import { CalendarHeaderEndContext } from "./calendar-header.js";
import { CalendarPaintContext } from "./calendar-paint.js";
import { NavigationReselectContext } from "./navigation-reselect.js";
import { ScreenFooterContext } from "./screen-footer.js";
import { AuthScreenHeroContext, AuthScreenTitledContext, BottomNavigationInsetContext, BottomNavigationInsetReporterContext, FieldDisabledOpacityContext, FieldLabelPlacementContext, MediaAlbumPageContext, PortraitSizeContext, ProfileEditContext } from "./slot-contexts.js";
import { SurfaceFrameContext } from "./surface-frame.js";

type Cut = (children: ReactNode) => ReactNode;
const cut = <T,>(Target: Context<T>, value: T): Cut => children => createElement(Target.Provider, { value }, children);

/**
 * Everything a component says to the content of its own box. A new context belongs here unless it is as true in the
 * portal as where it was opened: the theme, brand palette and design profile, the toast, alert queue, tooltip and overlay
 * stack services, the focus layers, a parent popover's open state (closing it closes what it opened), and ListMotion,
 * whose rows are named members. Ink and alignment need nothing here: they are CSS, which the portal's place in the
 * document already ends. The Native list is OverlayGround.
 */
const cuts: readonly Cut[] = [
  cut(SurfaceFrameContext, null), cut(ScreenFooterContext, null), cut(ButtonSizeContext, null),
  cut(FieldDisabledOpacityContext, undefined), cut(FieldLabelPlacementContext, undefined), cut(CalendarPaintContext, null), cut(CalendarHeaderEndContext, null),
  cut(MediaAlbumPageContext, null), cut(ProfileEditContext, undefined), cut(PortraitSizeContext, null), cut(AuthScreenHeroContext, {}), cut(AuthScreenTitledContext, false),
  cut(BottomNavigationInsetContext, 0), cut(BottomNavigationInsetReporterContext, null), cut(NavigationReselectContext, null),
];

/**
 * An overlay is a ground of its own: neither the card nor the footer it was opened from reaches into it, although
 * React context does. Every portal wraps its content in this.
 */
export function PortalGround({ children }: Readonly<{ children: ReactNode }>) {
  return cuts.reduceRight<ReactNode>((content, apply) => apply(content), children);
}
