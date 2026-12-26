"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { Check } from "lucide";
import { imageChoiceRecipe, resolveImageChoiceOuterSize, resolveImageChoiceToggle } from "@hjmds/design-contracts/components/image-choice";
import { glyph } from "@hjmds/design-contracts/foundations";
import { filterShareSheetRecipients, resolveShareSheetSendOutcome, shareSheetRecipe, validateShareSheet, validateShareSheetRecipients, } from "@hjmds/design-contracts/share-sheet";
import { Button, IconButton } from "./actions.js";
import { EmptyState, Notice } from "./feedback.js";
import { SearchField } from "./forms.js";
import { colorReferenceCss } from "./internal/color-reference-css.js";
import { LucideGlyph } from "./internal/lucide-glyph.js";
import { Spinner } from "./internal/spinner.js";
import { Stack, Text } from "./layout.js";
import { Sheet } from "./overlays.js";
import { Icon } from "./supplemental-display.js";
const subscribeNever = () => () => { };
const browserShareAvailable = () => typeof navigator !== "undefined" && typeof navigator.share === "function";
const serverShareAvailable = () => false;
function isAbort(error) {
    return typeof error === "object" && error !== null && "name" in error && error.name === "AbortError";
}
const { recipient, picker } = shareSheetRecipe;
const recipientStyle = {
    "--hjm-share-column": `${resolveImageChoiceOuterSize()}px`,
    "--hjm-share-avatar": `${recipient.avatarSize}px`,
    "--hjm-share-label-gap": `${imageChoiceRecipe.itemLabelGap}px`,
    "--hjm-share-check": `${recipient.check.diameter}px`,
    "--hjm-share-check-ring": `${recipient.check.ring.width}px`,
    "--hjm-share-check-background": colorReferenceCss(recipient.check.background),
    "--hjm-share-check-content": colorReferenceCss(recipient.check.content),
    "--hjm-share-check-ring-color": colorReferenceCss(recipient.check.ring.color),
};
/** People, not tiles: a round avatar straight on the sheet, chosen by a check on its edge. */
function RecipientGrid({ label, items, chosen, sent, sentLabel, disabled, onToggle }) {
    const baseId = useId();
    return _jsx("div", { className: "hjm-share-recipients", role: "group", "aria-label": label, style: recipientStyle, children: items.map((person, index) => {
            const locked = sent.has(person.id), selected = locked || chosen.has(person.id);
            const description = locked ? sentLabel : person.description;
            const descriptionId = description === undefined ? undefined : `${baseId}-description-${index}`;
            return _jsxs("button", { type: "button", role: "checkbox", className: "hjm-share-recipients__person", "data-press": "surface", "data-locked": locked || undefined, "aria-checked": selected, "aria-label": person.label, "aria-describedby": descriptionId, disabled: disabled || locked || person.disabled === true, onClick: () => onToggle(person.id), children: [_jsxs("span", { className: "hjm-share-recipients__avatar", "aria-hidden": "true", children: [_jsx("span", { className: "hjm-share-recipients__image", children: person.image }), selected ? _jsx("span", { className: "hjm-share-recipients__check", children: _jsx(LucideGlyph, { node: Check, size: glyph[recipient.check.glyph], strokeWidth: 3 }) }) : null] }), picker.showItemLabels ? _jsx(Text, { variant: imageChoiceRecipe.itemLabelVariant, className: "hjm-share-recipients__name", "aria-hidden": "true", style: { WebkitLineClamp: picker.itemLabelLines }, children: person.label }) : null, description === undefined ? null : _jsx(Text, { id: descriptionId, variant: imageChoiceRecipe.itemDescriptionVariant, tone: imageChoiceRecipe.itemDescriptionTone, className: "hjm-share-recipients__status", "aria-hidden": "true", children: description })] }, person.id);
        }) });
}
/**
 * One Sheet for sharing a link (2026-10-26, generalized from BurnTok's share sheets): optional in-app recipients with a
 * batch send, with copy link and the OS share sheet as two round actions right under them. The footer holds only the send
 * button, and only while someone is chosen.
 */
export function ShareSheet({ open, onOpenChange, title, labels, link, shareTitle, shareText, copyLink, systemShare, onLinkCopied, onSystemShare, icons, recipients, notice, }) {
    validateShareSheet({ title, link, labels });
    if (recipients)
        validateShareSheetRecipients(recipients.items);
    // navigator.share exists only in some browsers and never on the server; read it after hydration.
    const browserShare = useSyncExternalStore(subscribeNever, browserShareAvailable, serverShareAvailable);
    const copy = copyLink === false ? null : copyLink ?? ((value) => navigator.clipboard.writeText(value));
    const share = systemShare === false ? null : systemShare ?? (browserShare ? (content) => navigator.share(content) : null);
    const [externalAction, setExternalAction] = useState(null);
    const [feedback, setFeedback] = useState(null);
    const [selected, setSelected] = useState([]);
    const [sentHere, setSentHere] = useState(() => new Set());
    const [sending, setSending] = useState(false);
    const [sendError, setSendError] = useState("");
    const [localQuery, setLocalQuery] = useState("");
    // Refs close the gap before React re-renders the busy state, so a double tap cannot start a second request.
    const externalInFlight = useRef(false);
    const batchInFlight = useRef(false);
    // Bumped on every close: results of requests started in an earlier visit must not report into the next one.
    const visit = useRef(0);
    const mounted = useRef(false);
    useEffect(() => {
        mounted.current = true;
        return () => { mounted.current = false; visit.current += 1; };
    }, []);
    useEffect(() => {
        if (open)
            return;
        visit.current += 1;
        setFeedback(null);
        setSelected([]);
        setSentHere(new Set());
        setSendError("");
        setLocalQuery("");
    }, [open]);
    useEffect(() => {
        // A different link makes a "copied" claim about the old one false.
        setFeedback(null);
    }, [link]);
    async function runExternal(action) {
        if (externalInFlight.current)
            return;
        const run = action === "copy" ? copy : share;
        if (!run)
            return;
        externalInFlight.current = true;
        const current = visit.current;
        setExternalAction(action);
        setFeedback(null);
        try {
            if (action === "copy") {
                await copy(link);
                if (current !== visit.current)
                    return;
                setFeedback("copied");
                onLinkCopied?.();
            }
            else {
                await share({ url: link, ...(shareTitle ? { title: shareTitle } : {}), ...(shareText ? { text: shareText } : {}) });
                // Resolving only means the OS sheet closed on a target; never announce delivery.
                if (current === visit.current)
                    onSystemShare?.("completed");
            }
        }
        catch (error) {
            if (current !== visit.current)
                return;
            if (action === "share" && isAbort(error))
                onSystemShare?.("dismissed");
            else
                setFeedback("failed");
        }
        finally {
            externalInFlight.current = false;
            if (mounted.current)
                setExternalAction(null);
        }
    }
    const sent = new Set([...(recipients?.sentIds ?? []), ...sentHere]);
    const pending = selected.filter(id => !sent.has(id));
    async function sendSelected() {
        if (!recipients || batchInFlight.current || pending.length === 0)
            return;
        batchInFlight.current = true;
        const current = visit.current, requested = pending;
        setSending(true);
        setSendError("");
        try {
            const result = await recipients.onSend(requested);
            if (current !== visit.current)
                return;
            const outcome = resolveShareSheetSendOutcome(requested, result);
            const delivered = new Set(outcome.sent);
            setSentHere(previous => new Set([...previous, ...outcome.sent]));
            // Failed recipients stay selected, so the next press retries only them.
            setSelected(previous => previous.filter(id => !delivered.has(id)));
            if (outcome.failed.length)
                setSendError(result.error ?? recipients.labels.sendFailed);
        }
        catch {
            if (current === visit.current)
                setSendError(recipients.labels.sendFailed);
        }
        finally {
            batchInFlight.current = false;
            if (mounted.current)
                setSending(false);
        }
    }
    const remoteSearch = recipients?.search?.onQueryChange !== undefined;
    const query = remoteSearch ? recipients?.search?.query ?? "" : localQuery;
    const visible = recipients ? (remoteSearch ? recipients.items : filterShareSheetRecipients(recipients.items, query)) : [];
    const status = recipients?.status ?? "ready";
    const actionButton = (action, label, icon) => _jsxs(Stack, { align: "center", gap: shareSheetRecipe.actionCaptionGap, children: [_jsx(IconButton, { label: label, tone: shareSheetRecipe.actionButton.tone, size: shareSheetRecipe.actionButton.size, loading: externalAction === action, disabled: externalAction !== null, onClick: () => void runExternal(action), children: icon }), _jsx(Text, { variant: shareSheetRecipe.actionCaptionVariant, "aria-hidden": "true", children: label })] });
    const actions = copy || share ? _jsxs(Stack, { axis: "inline", justify: "center", gap: shareSheetRecipe.actionGap, children: [copy ? actionButton("copy", labels.copyLink, icons?.copyLink ?? _jsx(Icon, { name: "copy" })) : null, share ? actionButton("share", labels.systemShare, icons?.systemShare ?? _jsx(Icon, { name: "share" })) : null] }) : null;
    const footer = recipients && pending.length > 0 ? _jsx(Button, { tone: shareSheetRecipe.sendButton.tone, size: shareSheetRecipe.sendButton.size, loading: sending, onClick: () => void sendSelected(), children: recipients.labels.send(pending.length) }) : undefined;
    const searching = query.trim() !== "";
    // A search only narrows the list, so the sheet keeps the height the full list gave it.
    const listRef = useRef(null);
    const [restingHeight, setRestingHeight] = useState(0);
    const holdHeight = () => { if (!searching)
        setRestingHeight(listRef.current?.offsetHeight ?? 0); };
    return _jsx(Sheet, { open: open, onOpenChange: onOpenChange, title: title, closeLabel: labels.close, busy: sending, size: recipients ? shareSheetRecipe.size.recipients : shareSheetRecipe.size.externalOnly, footer: footer, children: _jsxs(Stack, { gap: shareSheetRecipe.bodyGap, children: [notice, sendError ? _jsx(Notice, { tone: "danger", title: sendError }) : null, recipients ? _jsxs(_Fragment, { children: [_jsx(SearchField, { "aria-label": recipients.labels.search, placeholder: recipients.labels.search, clearLabel: recipients.labels.clearSearch, loading: recipients.search?.searching === true, value: query, onValueChange: next => { holdHeight(); (remoteSearch ? recipients.search.onQueryChange : setLocalQuery)(next); } }), _jsx("div", { ref: listRef, style: searching ? { minBlockSize: restingHeight } : undefined, children: status === "error" ? _jsx(Notice, { tone: "danger", title: recipients.labels.loadFailed, action: recipients.onRetry ?
                                    _jsx(IconButton, { label: recipients.labels.retry, tone: "secondary", size: "small", loading: recipients.retrying === true, onClick: recipients.onRetry, children: _jsx(Icon, { name: "refresh" }) }) : undefined })
                                : status === "loading" ? _jsx("div", { className: "hjm-share-sheet__loading", children: _jsx(Spinner, { label: recipients.labels.loading }) })
                                    : visible.length === 0 ? _jsx(EmptyState, { density: "compact", title: query.trim() ? recipients.labels.noResults : recipients.labels.empty })
                                        : _jsx(RecipientGrid, { label: recipients.labels.group, items: visible, chosen: new Set(pending), sent: sent, sentLabel: recipients.labels.sent, disabled: sending, onToggle: id => setSelected(previous => resolveImageChoiceToggle("multiple", previous, id)) }) })] }) : null, actions, feedback === "copied" ? _jsx(Notice, { tone: "success", appearance: "status", title: labels.linkCopied }) : null, feedback === "failed" ? _jsx(Notice, { tone: "danger", title: labels.actionFailed }) : null] }) });
}
//# sourceMappingURL=share-sheet.js.map