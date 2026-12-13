"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useRef } from "react";
import { IconButton } from "./actions.js";
import { CounterBadge } from "./supplemental-display.js";
import { useHjmTheme } from "./provider.js";
import { iconButtonRecipe } from "@hjmds/design-contracts/recipes";
export function NotificationBell({ label, count, icon, onPress, disabled = false, active = true, edge, layoutStyle, indicator = "count" }) {
    if (!Number.isSafeInteger(count) || count < 0)
        throw new RangeError("Unread count must be a nonnegative integer");
    if (indicator !== "count" && indicator !== "dot")
        throw new TypeError(`Unknown NotificationBell indicator: ${String(indicator)}`);
    const { environment } = useHjmTheme();
    const art = useRef(null);
    const previous = useRef(count);
    useEffect(() => {
        const increased = count > previous.current;
        previous.current = count;
        if (!increased || !active || environment.reducedMotion || document.hidden || !art.current?.animate)
            return;
        // One bounded pulse for new unread items; never ring continuously or on mount.
        const animation = art.current.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(12deg)' }, { transform: 'rotate(-12deg)' }, { transform: 'rotate(6deg)' }, { transform: 'rotate(0deg)' }], { duration: 400, easing: 'ease-out' });
        const stop = () => { if (document.hidden)
            animation.cancel(); };
        document.addEventListener('visibilitychange', stop);
        return () => { animation.cancel(); document.removeEventListener('visibilitychange', stop); };
    }, [count, active, environment.reducedMotion]);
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
        ? _jsx(CounterBadge, { count: count, dot: true, accessibilityLabel: label, variant: iconButtonRecipe.badge.variant })
        : _jsx(CounterBadge, { count: count, size: iconButtonRecipe.badge.size, variant: iconButtonRecipe.badge.variant });
    return _jsxs("span", { className: "hjm-notification-bell", "data-edge": edge, "data-indicator": indicator === "dot" ? "dot" : undefined, style: { alignSelf: 'flex-start', position: 'relative', display: 'inline-flex', ...layoutStyle, width: 'max-content' }, children: [_jsx(IconButton, { size: "small", hitSlop: 0, label: label, disabled: disabled, onClick: onPress, children: _jsx("span", { ref: art, "aria-hidden": "true", style: { display: 'inline-flex', transformOrigin: 'top center' }, children: icon }) }), _jsx("span", { className: "hjm-notification-bell__badge", "aria-hidden": "true", children: badge })] });
}
//# sourceMappingURL=notification-bell.js.map