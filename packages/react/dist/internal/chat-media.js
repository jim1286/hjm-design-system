"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useRef, useState } from "react";
import { chatMessageRecipe, resolveChatMediaColumns, resolveChatMediaStackCard, resolveChatMediaStackFrame, resolveChatMediaStackIndex } from "@hjmds/design-contracts/screen-patterns";
import { useOptionalHjmTheme } from "../provider.js";
import { VisuallyHidden } from "../layout.js";
export function ChatMediaView({ layout, index, onIndexChange, ...props }) {
    return layout === "stack" && props.media.length > 1
        ? _jsx(ChatMediaStack, { ...props, index: index, onIndexChange: onIndexChange })
        : _jsx(ChatMediaGrid, { ...props });
}
/** A key press (`detail` 0) is never the first half of a double click, so it opens at once. */
const open = (item, tap, detail) => { if (tap && detail > 0)
    tap(() => item.onPress?.());
else
    item.onPress?.(); };
function ChatMediaGrid({ media, tap }) {
    return _jsx("div", { className: "hjm-chat-message__media", style: { inlineSize: chatMessageRecipe.mediaWidth, gap: chatMessageRecipe.mediaGap, gridTemplateColumns: `repeat(${resolveChatMediaColumns(media.length)}, minmax(0, 1fr))` }, children: media.map(item => { const style = { aspectRatio: media.length > 1 ? 1 : item.aspectRatio ?? 1 }; return item.onPress ? _jsx("button", { type: "button", className: "hjm-chat-message__media-item", "aria-label": item.label, style: style, onClick: event => open(item, tap, event.detail), children: item.preview }, item.id) : _jsx("div", { role: "img", "aria-label": item.label, className: "hjm-chat-message__media-item", style: style, children: item.preview }, item.id); }) });
}
function ChatMediaStack({ media, tap, index, onIndexChange }) {
    const theme = useOptionalHjmTheme();
    const count = media.length;
    const { maxBehind, startDistance } = chatMessageRecipe.mediaStack;
    const { width, height, travel } = resolveChatMediaStackFrame(count, media.map(item => item.aspectRatio));
    const sign = theme?.environment.direction === "rtl" ? -1 : 1;
    const start = useRef(null);
    /** A drag that turned the photo ends in a click on it. */
    const dragged = useRef(false);
    /** How much of the front photo the drag has turned, toward the next one; null at rest. */
    const [drag, setDrag] = useState(null);
    const turn = (step) => { const next = Math.max(0, Math.min(count - 1, index + step)); if (next !== index)
        onIndexChange(next); };
    const toward = (event) => (start.current.x - event.clientX) * sign;
    const cancel = (event) => { if (start.current?.id === event.pointerId) {
        start.current = null;
        setDrag(null);
    } };
    const at = index + (drag ?? 0);
    const shown = media[index];
    const face = {
        className: "hjm-chat-message__stack-face", style: { inlineSize: width, blockSize: height }, "aria-label": shown.label, "aria-keyshortcuts": "ArrowLeft ArrowRight",
    };
    const cards = [];
    // The farthest card first, so each nearer one is drawn over it. Photos further back mount as their turn comes.
    for (let card = Math.min(count - 1, index + maxBehind + 1); card >= Math.max(0, index - 1); card -= 1) {
        const place = resolveChatMediaStackCard(card - at, count);
        cards.push(_jsx("div", { "aria-hidden": "true", className: "hjm-chat-message__stack-card", style: {
                inlineSize: width, blockSize: height, opacity: place.opacity, transform: `translateX(${place.offset * sign}px) scale(${place.scale})`,
                transition: drag !== null || theme?.environment.reducedMotion ? "none" : undefined,
            }, children: media[card].preview }, media[card].id));
    }
    return _jsxs("div", { className: "hjm-chat-message__stack", style: { inlineSize: chatMessageRecipe.mediaWidth, blockSize: height, "--hjm-chat-media-gap": `${chatMessageRecipe.mediaGap}px`, "--hjm-chat-bubble-radius": `${chatMessageRecipe.bubbleRadius}px` }, onDragStart: event => event.preventDefault(), onPointerDown: event => {
            if (start.current || event.button !== 0)
                return;
            dragged.current = false;
            start.current = { id: event.pointerId, x: event.clientX, y: event.clientY, time: event.timeStamp, turning: false };
        }, onPointerMove: event => {
            const from = start.current;
            if (from?.id !== event.pointerId)
                return;
            const distance = toward(event);
            if (!from.turning) {
                if (Math.abs(distance) <= startDistance || Math.abs(distance) <= Math.abs(event.clientY - from.y))
                    return;
                from.turning = true;
                dragged.current = true;
                event.currentTarget.setPointerCapture(event.pointerId);
            }
            setDrag(Math.max(-1, -index, Math.min(1, count - 1 - index, distance / travel)));
        }, onPointerUp: event => {
            const from = start.current;
            if (from?.id !== event.pointerId)
                return;
            const distance = toward(event);
            cancel(event);
            if (from.turning)
                turn(resolveChatMediaStackIndex(index, count, { distance, velocity: distance / Math.max(1, event.timeStamp - from.time) }) - index);
        }, onPointerCancel: cancel, onClickCapture: event => { if (dragged.current) {
            dragged.current = false;
            event.preventDefault();
            event.stopPropagation();
        } }, onKeyDown: event => {
            if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || (event.key !== "ArrowLeft" && event.key !== "ArrowRight"))
                return;
            event.preventDefault();
            turn((event.key === "ArrowRight" ? 1 : -1) * sign);
        }, children: [cards, shown.onPress ? _jsx("button", { ...face, type: "button", onClick: event => open(shown, tap, event.detail) }) : _jsx("div", { ...face, role: "img", tabIndex: 0 }), _jsx(VisuallyHidden, { children: _jsx("span", { "aria-live": "polite", children: `${index + 1}/${count}` }) })] });
}
//# sourceMappingURL=chat-media.js.map