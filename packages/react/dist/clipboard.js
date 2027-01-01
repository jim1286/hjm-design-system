"use client";
import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { forwardRef, useCallback, useEffect, useRef, useState } from "react";
import { Button, IconButton } from "./actions.js";
import { IconTransition } from "./icon-transition.js";
import { Icon } from "./supplemental-display.js";
const defaultFeedbackDuration = 2000;
/** One copy state machine for the labelled and the icon presentation. */
function useClipboardCopy({ value, feedbackDuration, onCopy, onCopyError }) {
    const [copied, setCopied] = useState(false);
    const pending = useRef(false);
    const generation = useRef(0);
    const mounted = useRef(false);
    const timer = useRef(undefined);
    useEffect(() => {
        mounted.current = true;
        return () => {
            mounted.current = false;
            generation.current += 1;
            if (timer.current !== undefined)
                clearTimeout(timer.current);
        };
    }, []);
    useEffect(() => {
        // A new value makes the previous "copied" claim false: it referred to the
        // old string, and leaving it up tells the user something untrue.
        generation.current += 1;
        setCopied(false);
        if (timer.current !== undefined)
            clearTimeout(timer.current);
    }, [value]);
    const copy = useCallback(async () => {
        // OS clipboard promises cannot be cancelled. A per-value generation ignores
        // obsolete feedback/callbacks instead of announcing an old source as copied.
        // The ref alone keeps it single flight: the write takes a moment too short to show as busy (2027-01-01).
        if (!mounted.current || pending.current)
            return;
        const request = ++generation.current;
        pending.current = true;
        setCopied(false);
        if (timer.current !== undefined)
            clearTimeout(timer.current);
        try {
            await navigator.clipboard.writeText(value);
            if (!mounted.current || request !== generation.current)
                return;
            setCopied(true);
            if (timer.current !== undefined)
                clearTimeout(timer.current);
            timer.current = setTimeout(() => setCopied(false), feedbackDuration);
            onCopy?.(value);
        }
        catch (error) {
            // Clipboard access can be denied; swallowing that would leave the user
            // believing the value was copied.
            if (mounted.current && request === generation.current)
                onCopyError?.(error);
        }
        finally {
            // Keep the OS write single-flight across value changes as well: starting a
            // second write early could let the first overwrite its clipboard contents.
            pending.current = false;
        }
    }, [value, feedbackDuration, onCopy, onCopyError]);
    return { copied, copy };
}
/**
 * Copying is three things products kept re-deriving: the async clipboard call,
 * the temporary "copied" state, and announcing that state to a screen reader.
 * The last one is the part that was always missing — a label that only changes
 * visually tells a non-sighted user nothing happened.
 */
export const ClipboardButton = forwardRef(function ClipboardButton(
// Default `secondary` (2026-10-06): copying is a helper beside the screen's main action, and the
// inherited Button default `primary` added a second primary to screens that already had one.
// Pass `tone="primary"` explicitly when copying *is* the screen's main action.
{ value, labels, feedbackDuration = defaultFeedbackDuration, onCopy, onCopyError, tone = "secondary", ...props }, forwardedRef) {
    const { copied, copy } = useClipboardCopy({ value, feedbackDuration, onCopy, onCopyError });
    // Button's completion keeps the width and draws the check; it takes text only, so a label with its own elements swaps.
    const textLabels = typeof labels.idle === "string" && typeof labels.copied === "string" ? { idle: labels.idle, copied: labels.copied } : null;
    return (_jsxs(_Fragment, { children: [_jsx(Button, { ...props, tone: tone, ref: forwardedRef, onClick: () => { void copy(); }, ...(textLabels ? { completion: { confirmed: copied, label: textLabels.copied } } : {}), children: textLabels ? textLabels.idle : copied ? labels.copied : labels.idle }), _jsx("span", { role: "status", className: "hjm-visually-hidden", children: copied ? labels.copied : "" })] }));
});
/**
 * Copy as a tool action (a code block or share-link header): an icon button named by the localized label, copy → check
 * while the copied state lasts. A bordered text button there read as a form action (2026-10-17 review E10).
 */
export const ClipboardIconButton = forwardRef(function ClipboardIconButton({ value, labels, feedbackDuration = defaultFeedbackDuration, onCopy, onCopyError, tone = "ghost", ...props }, forwardedRef) {
    const { copied, copy } = useClipboardCopy({ value, feedbackDuration, onCopy, onCopyError });
    return (_jsxs(_Fragment, { children: [_jsx(IconButton, { ...props, tone: tone, label: copied ? labels.copied : labels.idle, ref: forwardedRef, onClick: () => { void copy(); }, children: _jsx(IconTransition, { stateKey: copied ? "copied" : "copy", children: _jsx(Icon, { name: copied ? "check" : "copy" }) }) }), _jsx("span", { role: "status", className: "hjm-visually-hidden", children: copied ? labels.copied : "" })] }));
});
//# sourceMappingURL=clipboard.js.map