"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { isValidElement, useLayoutEffect, useRef } from "react";
import { badgeRecipe, listRowRecipe } from "@hjmds/design-contracts/recipes";
import { notificationRowRecipe } from "@hjmds/design-contracts/screen-patterns";
import { PortraitSizeContext } from "./slot-contexts.js";
function isKindBadge(badge) {
    return typeof badge === "object" && badge !== null && !isValidElement(badge) && "render" in badge;
}
/**
 * The actor's picture with the kind on its bottom-end corner. The ring is a hole in the picture, not a painted line, so
 * it is always the ground below it: hover, dark or a card. The unread dot
 * stands before it, in the row's gutter. The slot owns the size, so no product sets it.
 */
export function NotificationPortrait({ children, badge, unread }) {
    const recipe = notificationRowRecipe.badge;
    const kind = isKindBadge(badge) ? badge : undefined;
    return _jsxs("span", { className: "hjm-notification-portrait", "data-badged": badge ? "" : undefined, "data-unread": unread ? "" : undefined, style: {
            "--hjm-notification-badge-size": `${recipe.size}px`,
            "--hjm-notification-badge-glyph": `${recipe.glyph}px`,
            "--hjm-notification-badge-ring": `${recipe.ringWidth}px`,
            "--hjm-notification-badge-offset": `${recipe.offset}px`,
        }, children: [_jsx("span", { className: "hjm-notification-portrait__picture", children: _jsx(PortraitSizeContext.Provider, { value: notificationRowRecipe.avatarSize, children: children }) }), badge ? _jsx("span", { className: "hjm-notification-portrait__badge", "data-tone": kind ? kind.tone ?? "brand" : undefined, "aria-hidden": "true", children: kind ? kind.render({ color: "currentColor", size: recipe.glyph, strokeWidth: listRowRecipe.leadingIcon.plate.strokeWidth }) : badge }) : null] });
}
/**
 * The sentence with its time right after it. `lines` cuts the sentence, never the time: when the two do not fit in that
 * many lines the time takes a line of its own. CSS cannot ask whether a clamp cut something, so this measures before
 * paint. Until then (server markup) the run is allowed one more line, which is the height it ends at.
 */
export function NotificationSentence({ children, time, lines }) {
    const box = useRef(null);
    const measure = useRef(() => { });
    useLayoutEffect(() => {
        measure.current = () => {
            const node = box.current;
            if (!node)
                return;
            node.removeAttribute("data-time-line");
            if (lines === undefined)
                return;
            const lineHeight = Number.parseFloat(getComputedStyle(node).lineHeight);
            // Half a line of room: a fractional line height must not count as one line more.
            if (node.scrollHeight > (lines + 0.5) * lineHeight)
                node.setAttribute("data-time-line", "");
        };
        measure.current();
    });
    useLayoutEffect(() => {
        const node = box.current;
        if (!node || lines === undefined || typeof ResizeObserver === "undefined")
            return undefined;
        const extent = () => `${node.clientWidth}x${node.clientHeight}`;
        let measured = extent();
        const observer = new ResizeObserver(() => {
            if (extent() === measured)
                return;
            measure.current();
            measured = extent();
        });
        observer.observe(node);
        return () => observer.disconnect();
    }, [lines]);
    return _jsxs("span", { ref: box, className: "hjm-notification-sentence", "data-clamped": lines === undefined ? undefined : "", style: lines === undefined ? undefined : { "--hjm-notification-lines": lines, "--hjm-notification-run-lines": lines + 1 }, children: [_jsx("span", { className: "hjm-notification-sentence__copy", children: children }), " ", _jsx("span", { className: "hjm-text hjm-notification-sentence__time", "data-tone": notificationRowRecipe.timeTone, children: time })] });
}
/**
 * The sentence with the actor's name as its one strong run. With a profile action the name is a second place to press
 * for it. The row is one control, so the name adds none of its own: the picture beside it already names the same action
 * for assistive technology.
 */
export function actorSentence(sentence, actorName, action) {
    const at = actorName ? sentence.indexOf(actorName) : -1;
    if (!actorName || at < 0)
        return sentence;
    return _jsxs(_Fragment, { children: [sentence.slice(0, at), _jsx("span", { className: action ? "hjm-identity-name-action" : undefined, style: { fontWeight: notificationRowRecipe.actorFontWeight }, onClick: action ? event => { event.stopPropagation(); if (!action.disabled)
                    action.onPress(); } : undefined, children: actorName }), sentence.slice(at + actorName.length)] });
}
/** What assistive technology hears for the unread ground, unless the product's own words already say it. */
export function spokenUnread(unread, unreadLabel, said) {
    return unread && unreadLabel !== undefined && !said.includes(unreadLabel) ? unreadLabel : undefined;
}
//# sourceMappingURL=notification-parts.js.map