"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { IconButton } from "./actions.js";
import { CounterBadge } from "./supplemental-display.js";
import { useHjmTheme } from "./provider.js";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import { iconButtonRecipe, type IconButtonEdge } from "@hjmds/design-contracts/recipes";
export type NotificationBellProps = Readonly<{ label: string; count: number; icon: ReactNode; onPress: () => void; disabled?: boolean; active?: boolean;
  /** Container edge(s) the bell sits on, as IconButton `edge`: its glyph slot lands on the container inset (top-bar end). */
  edge?: IconButtonEdge;
  /** Canonical layout-only placement on the root element. Controlled visual keys are excluded. `width` is ignored: the badge is anchored to the icon's edge. */
  layoutStyle?: HjmCompositionStyleProp;
  /**
   * `count` (default): the floating number. `dot`: only "something unread", a dot on the glyph's top-end corner, for
   * surfaces where the number is not worth reading (2026-12-07 Utilverse messages-tab bell). The dot has no name of its own,
   * so `label` must say whether anything is unread.
   */
  indicator?: NotificationBellIndicator }>;
export type NotificationBellIndicator = "count" | "dot";
export function NotificationBell({ label, count, icon, onPress, disabled = false, active = true, edge, layoutStyle, indicator = "count" }: NotificationBellProps) {
  if (!Number.isSafeInteger(count) || count < 0) throw new RangeError("Unread count must be a nonnegative integer");
  if (indicator !== "count" && indicator !== "dot") throw new TypeError(`Unknown NotificationBell indicator: ${String(indicator)}`);
  const { environment } = useHjmTheme();
  const art = useRef<HTMLSpanElement>(null);
  const previous = useRef(count);
  useEffect(() => {
    const increased = count > previous.current; previous.current = count;
    if (!increased || !active || environment.reducedMotion || document.hidden || !art.current?.animate) return;
    // One bounded pulse for new unread items; never ring continuously or on mount.
    const animation = art.current.animate([{transform:'rotate(0deg)'},{transform:'rotate(12deg)'},{transform:'rotate(-12deg)'},{transform:'rotate(6deg)'},{transform:'rotate(0deg)'}],{duration:400,easing:'ease-out'});
    const stop=()=>{if(document.hidden)animation.cancel();};document.addEventListener('visibilitychange',stop);
    return ()=>{animation.cancel();document.removeEventListener('visibilitychange',stop);};
  },[count,active,environment.reducedMotion]);
  // Keep the badge anchored to the icon even in a stretching Stack or grid. layoutStyle comes
  // after the defaults (alignSelf included) except `width`: the floating badge sits on the root's
  // inline-end edge, so a wider root would detach it from the icon. Use margins or alignSelf to place.
  // `edge` puts the IconButton edge overhang on this root (.hjm-notification-bell[data-edge]), not on the button: the
  // badge is anchored to the root's end, and a margin on the inner button would shrink the root and pull the badge in
  // by the overhang (2026-10-17 1.27.2 adoption, as Native).
  // The badge's size and offset come from iconButtonRecipe.badge (.hjm-notification-bell__badge): it rides above the
  // glyph so only its floating ring touches it (2026-10-23: the medium badge at top 0 hid 82% of an 18px glyph).
  // The badge span is aria-hidden; the dot still takes the bell's label because CounterBadge refuses an unnamed dot.
  const badge = indicator === "dot"
    ? <CounterBadge count={count} dot accessibilityLabel={label} variant={iconButtonRecipe.badge.variant}/>
    : <CounterBadge count={count} size={iconButtonRecipe.badge.size} variant={iconButtonRecipe.badge.variant}/>;
  return <span className="hjm-notification-bell" data-edge={edge} data-indicator={indicator === "dot" ? "dot" : undefined} style={{alignSelf:'flex-start',position:'relative',display:'inline-flex',...layoutStyle,width:'max-content'}}><IconButton size="small" hitSlop={0} label={label} disabled={disabled} onClick={onPress}><span ref={art} aria-hidden="true" style={{display:'inline-flex',transformOrigin:'top center'}}>{icon}</span></IconButton><span className="hjm-notification-bell__badge" aria-hidden="true">{badge}</span></span>;
}
