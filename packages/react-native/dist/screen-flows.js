import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { Children, Fragment, isValidElement } from "react";
import { IdentityAction, IdentityNameAction } from "./internal/identity-action.js";
import { useEffect, useRef, useState } from "react";
import { useContext } from "react";
import { ProfileEditContext } from "./internal/slot-contexts.js";
import { TextArea } from "./inputs.js";
import { CompositionLayout, ScreenLayout } from "./screens.js";
import { ScreenExitButton } from "./internal/screen-exit.js";
import { HiddenPaneContext } from "./internal/hidden-pane.js";
import { Button, IconButton } from "./actions.js";
import { ActionRow } from "./internal/action-row.js";
import { Stack, Text, Grid } from "./primitives.js";
import { SearchField } from "./inputs.js";
import { Chip, RadioGroup } from "./inputs.js";
import { AlertDialog, Sheet } from "./overlays.js";
import { UploadItem } from "./upload-item.js";
import {} from "@hjmds/design-contracts/components/upload-item";
import {} from "@hjmds/design-contracts/components/alert-dialog";
import { initialFocusDefaults, validateCommentThread, resolvePermissionAction, resolvePermissionFooter, resolveOnboardingStep, resolveSearchCommit, resolveSearchDebounceMs, resolveSearchEmptyCause, resolveSearchFilterRailVisible, resolveSearchScreenPhase, screenHeaderRecipe, screenPatternRecipe, commentThreadRecipe, profileSummaryRecipe, searchScreenRecipe, resolveCommentMenuItems, resolveCommentReplyPage } from "@hjmds/design-contracts/screen-patterns";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { bottomCtaRecipe, chipRecipe, emptyStateRecipe, iconButtonRecipe, resolveIconButtonEdgeOverhang, resolveIconButtonPresentation } from "@hjmds/design-contracts/recipes";
import { visibleControlHeight } from "@hjmds/design-contracts/components/design-system-provider";
import EllipsisVertical from "lucide-react-native/icons/ellipsis-vertical";
import FunnelX from "lucide-react-native/icons/funnel-x";
import SearchX from "lucide-react-native/icons/search-x";
import Pencil from "lucide-react-native/icons/pencil";
import X from "lucide-react-native/icons/x";
import { LucideGlyph } from "./internal/lucide-glyph.js";
import { control, glyph, opacity, spacing } from "@hjmds/design-contracts/foundations";
import { MediaAlbumView, useMediaAlbumIndex } from "./internal/media-album.js";
import { validateMediaSetChoice } from "@hjmds/design-contracts/screen-patterns";
import { useHjmNativeTheme } from "./provider.js";
import { RailChipWidthContext } from "./internal/rail-chip.js";
import { AccessibilityInfo, Keyboard, Pressable, ScrollView, View } from "react-native";
import { PressableSurface } from "./internal/pressable-surface.js";
import { SheetScrollView } from "./internal/sheet-scroll-view.js";
import { containerRecipe } from "@hjmds/design-contracts/components/container";
import { ListRow } from "./data-display.js";
// The trigger alone has no optional peers; the viewer (gesture/zoom peers) stays in the image-viewer subpath.
import { ImageViewerTrigger } from "./internal/image-viewer-trigger.js";
import { MessageReactions } from "./internal/message-reactions.js";
import { Heading } from "./heading.js";
import { Menu } from "./navigation.js";
import { EmptyState, Skeleton } from "./feedback.js";
function Pane({ hidden = false, children }) { return _jsx(HiddenPaneContext.Provider, { value: hidden, children: _jsx(View, { style: { flex: 1, display: hidden ? "none" : "flex" }, children: children }) }); }
// `edge`: the action ends a header/row edge (IconButton/Button edge rule, 2026-10-17 audit); framed tones ignore it.
// `header`: a header tool, sized as the exit button beside it: 36, no touch overhang, no edge margin (2026-10-21 top-tool rule).
// `emphasis` overrides the primary/ghost pair for footers whose hierarchy a contract resolves (PermissionScreen), and for
// the button that steps back in a footer row. `ActionRow` hands its placement through.
// `bar`: a button in the screen's bottom bar, as tall as BottomCTA's there (44 beside 56 before 2027-01-02).
function Action({ action, secondary = false, emphasis, header = false, small = false, bar = false, edge, ...placement }) { if (action.icon)
    return _jsx(IconButton, { label: action.label, tone: "ghost", ...(header ? { size: "small", hitSlop: 0 } : { ...(small ? { size: "small" } : {}), ...(edge ? { edge } : {}) }), disabled: !!(action.disabled || action.pending), onPress: action.onAction, children: action.icon }); return _jsx(Button, { ...placement, tone: emphasis ?? (secondary ? "ghost" : "primary"), ...(header ? { size: "small", hitSlop: 0 } : { ...(small ? { size: "small" } : bar ? { size: bottomCtaRecipe.button.size } : {}), ...(edge ? { edge } : {}) }), disabled: !!(action.disabled || action.pending), loading: action.pending ?? false, onPress: action.onAction, children: action.label }); }
/** Keep the list mounted so input and scroll survive a detail visit. Routers may instead restore host scroll state.
 * Both panes reach the same window bottom, so `safeAreaBottom` goes to each (yajalal detail content sat under the home indicator, 2026-10-17). */
// layoutStyle places the outer host that owns both panes, as on Web, so the screen keeps the same
// placement while list and detail swap. Passing it to the list ScreenLayout dropped it on detail.
// "Load more" ends the list inside the scroll body, centered like LoadMore; the fixed footer is the bottom CTA slot (2026-10-17 review).
export function ListDetailScreen({ list, detail, back, refresh, loadMore, layoutStyle, ...screen }) { return _jsxs(View, { style: [{ flex: 1 }, layoutStyle], children: [_jsx(Pane, { hidden: !!detail, children: _jsx(ScreenLayout, { ...screen, ...(refresh || screen.actions ? { actions: _jsxs(_Fragment, { children: [screen.actions, refresh ? _jsx(Action, { action: refresh, secondary: true, header: true }) : null] }) } : {}), children: loadMore ? _jsxs(View, { style: { flexGrow: 1, flexShrink: 1, minHeight: 0, gap: screenPatternRecipe.itemGap }, children: [list, _jsx(View, { style: { alignItems: "center" }, children: _jsx(Action, { action: loadMore, emphasis: "link", small: true }) })] }) : list }) }), detail ? _jsx(Pane, { children: _jsx(ScreenLayout, { title: detail.title, ...(detail.titleVisibility === undefined ? {} : { titleVisibility: detail.titleVisibility }), ...(detail.headerAlignment === undefined ? {} : { headerAlignment: detail.headerAlignment }), ...(detail.state === undefined ? {} : { state: detail.state }), stateAction: detail.stateAction, notice: detail.notice, actions: detail.actions, footer: detail.footer, ...(screen.safeAreaBottom === undefined ? {} : { safeAreaBottom: screen.safeAreaBottom }), exit: { kind: "back", label: back.label, onPress: back.onAction, disabled: !!(back.disabled || back.pending) }, children: detail.content }) }) : null] }); }
export function EditorScreen({ children, dirty, submitPlacement = "footer", submit, cancel, discard, draftStatus, stepBack, initialFocus = initialFocusDefaults.editor, ...screen }) {
    const [confirm, setConfirm] = useState(false);
    const cancelLocked = !!(cancel.disabled || cancel.pending || submit.pending);
    const submitAction = { ...submit, disabled: !!(submit.disabled || screen.state && screen.state.kind !== "ready") };
    // A prompt opened before an external save must not bypass the current leave lock
    // or reappear once the save finishes. Keep the draft mounted throughout.
    const stepping = !!stepBack, stepLocked = !!(stepBack?.disabled || stepBack?.pending || submit.pending);
    // A step-back exit replaces the cancel exit, so a discard prompt opened from the cancel exit cannot outlive it.
    useEffect(() => { if (cancelLocked || stepping)
        setConfirm(false); }, [cancelLocked, stepping]);
    // Preserve an async host result so AlertDialog can retain failure and retry.
    const leave = () => { if (!cancelLocked)
        return cancel.onAction(); };
    // Writing is the screen's purpose: focus the first field on entry unless the host opts out (2026-10-18).
    return _jsxs(_Fragment, { children: [_jsx(ScreenLayout, { ...screen, initialFocus: initialFocus, exit: stepBack ? { kind: "back", label: stepBack.label, disabled: stepLocked, onPress: () => { if (!stepLocked)
                        stepBack.onAction(); } }
                    : { kind: "close", label: cancel.label, disabled: cancelLocked, onPress: () => { if (cancelLocked)
                            return; if (dirty)
                            setConfirm(true);
                        else
                            leave(); } }, actions: submitPlacement === "header" ? _jsx(Action, { action: submitAction, header: true }) : screen.actions, footer: submitPlacement === "header" ? draftStatus : _jsxs(Stack, { gap: "sm", children: [draftStatus, _jsx(Action, { action: submitAction, bar: true })] }), children: children }), _jsx(AlertDialog, { open: confirm && !cancelLocked && !stepping, onOpenChange: setConfirm, request: { ...discard, mode: "confirm", onConfirm: leave } })] });
}
export function ProfileScreen({ summary, edit, children, accountActions, editPlacement = "below-summary", ...screen }) { return _jsx(ScreenLayout, { ...screen, children: _jsxs(Stack, { gap: "xl", children: [editPlacement === "summary" ? _jsx(ProfileEditContext.Provider, { value: edit, children: summary }) : (edit ? _jsx(CompositionLayout, { footer: _jsx(Action, { action: edit, emphasis: "secondary", fullWidth: true }), children: summary }) : summary), children, accountActions] }) }); }
/** Body, stacked actions and confirmations shared by ModerationScreen (screen chrome) and ModerationForm (none). */
function useModeration(fields, ready, { cancel, bar = false }) {
    const [confirm, setConfirm] = useState(false);
    const [confirmId, setConfirmId] = useState(null);
    const review = fields.variant === "review" ? fields : null, report = fields.variant === "review" ? null : fields;
    const hasBlock = !!report?.block;
    // Withdrawing the action ends that confirmation session; a later action needs
    // a new explicit press even if the screen itself stays mounted.
    useEffect(() => { if (!hasBlock)
        setConfirm(false); }, [hasBlock]);
    const confirming = review && !review.resolution ? review.decisions.find(decision => decision.id === confirmId && decision.confirmation) : undefined;
    // Same rule for a decision: its confirmation closes when the decision or its confirmation is withdrawn or resolved.
    useEffect(() => { if (confirmId !== null && !confirming)
        setConfirmId(null); }, [confirmId, confirming]);
    const cancelAction = cancel ? _jsx(Action, { action: cancel, emphasis: "secondary", bar: bar }) : null;
    if (review) {
        const busy = review.decisions.some(decision => decision.pending);
        const reasonMissing = (review.decisionReason.required ?? true) && !review.decisionReason.value.trim();
        const field = review.resolution ?? _jsx(TextArea, { label: review.decisionReason.label, value: review.decisionReason.value, onValueChange: review.decisionReason.onValueChange, ...(review.decisionReason.description === undefined ? {} : { description: review.decisionReason.description }), ...(review.decisionReason.maxLength === undefined ? {} : { maxLength: review.decisionReason.maxLength }), required: review.decisionReason.required ?? true, disabled: !!review.decisionReason.disabled || busy });
        // One decision at a time: a pending decision locks the others and the reason it was taken with.
        const decisions = review.resolution ? [] : review.decisions.map(decision => {
            const locked = !!decision.disabled || busy || !ready || reasonMissing;
            return _jsx(Button, { ...(bar ? { size: bottomCtaRecipe.button.size } : {}), tone: decision.tone ?? "secondary", disabled: locked, loading: decision.pending ?? false, onPress: () => { if (locked)
                    return; if (decision.confirmation)
                    setConfirmId(decision.id);
                else
                    decision.onAction(); }, children: decision.label }, decision.id);
        });
        return { body: _jsxs(Stack, { gap: "lg", children: [review.children, field] }),
            // Beside one decision cancel leads the row; large text and more decisions stack with cancel last.
            actions: decisions.length || cancelAction ? cancelAction ? _jsxs(ActionRow, { confirmFirst: true, children: [cancelAction, [...decisions].reverse()] }) : _jsx(ActionRow, { children: decisions }) : null,
            dialogs: confirming?.confirmation ? _jsx(AlertDialog, { open: true, onOpenChange: open => { if (!open)
                    setConfirmId(null); }, request: confirming.confirmation }) : null };
    }
    const r = report;
    return { body: _jsxs(Stack, { gap: "lg", children: [r.reasonPicker ?? (r.reasons.length ? _jsx(RadioGroup, { accessibilityLabel: r.reasonLabel, orientation: "vertical", items: r.reasons, value: r.reason, onValueChange: value => { if (value)
                        r.onReasonChange(value); } }) : null), r.children] }),
        actions: _jsxs(ActionRow, { confirmFirst: true, children: [cancelAction, r.block ? _jsx(Action, { action: { ...r.block.action, onAction: () => setConfirm(true) }, emphasis: "secondary", bar: bar }) : null, _jsx(Action, { action: { ...r.submit, disabled: r.submit.disabled || !ready || !r.reasons.some(item => item.value === r.reason) }, bar: bar })] }),
        dialogs: r.block ? _jsx(AlertDialog, { open: confirm, onOpenChange: setConfirm, request: r.block.confirmation }) : null };
}
// Every key of either variant, so the rest of the props reach ScreenLayout unchanged whichever variant is used.
const moderationFieldKeys = ["variant", "reasonPicker", "reasons", "reason", "onReasonChange", "reasonLabel", "children", "submit", "block", "decisionReason", "decisions", "resolution"];
export function ModerationScreen(props) {
    const screen = { ...props };
    for (const key of moderationFieldKeys)
        delete screen[key];
    const { body, actions, dialogs } = useModeration(props, !props.state || props.state.kind === "ready", { bar: true });
    return _jsxs(_Fragment, { children: [_jsx(ScreenLayout, { ...screen, footer: actions, children: body }), dialogs] });
}
export function ModerationForm(props) {
    const { body, actions, dialogs } = useModeration(props, true, { cancel: props.cancel });
    return _jsxs(_Fragment, { children: [_jsx(CompositionLayout, { ...(props.title === undefined ? {} : { title: props.title }), ...(props.headingLevel === undefined ? {} : { headingLevel: props.headingLevel }), ...(props.description === undefined ? {} : { description: props.description }), ...(props.actions === undefined ? {} : { actions: props.actions }), ...(props.layoutStyle === undefined ? {} : { layoutStyle: props.layoutStyle }), footer: actions, children: body }), dialogs] });
}
// PhotoSourceSheet moved to internal so PhotoAttachmentField (image-viewer subpath) composes it without the screen-flows graph.
export { PhotoSourceSheet } from "./internal/photo-source-sheet.js";
/**
 * One picked item: preview, upload status, then move/rotate/remove. Exported (2026-10-18, Utilverse photo tools) so a
 * virtualized host (FlatList renderItem) renders the same cell as the screen grid instead of a copy.
 */
export function MediaSelectionCell({ item, index, count, labels, actionLabels, removeLabel, moveUpLabel, moveDownLabel, onRemove, onMove, onRetry, onCancel, rotate, disabled = false }) {
    const id = item.descriptor.id;
    return _jsxs(Stack, { gap: "xs", children: [item.preview, _jsx(UploadItem, { descriptor: item.descriptor, labels: labels, onRetry: onRetry, onCancel: onCancel }), _jsxs(Stack, { axis: "inline", gap: "xs", layoutStyle: { flexWrap: "wrap" }, children: [_jsx(Button, { accessibilityLabel: moveUpLabel(item), size: "small", tone: "ghost", disabled: disabled || index === 0, onPress: () => onMove(id, -1), children: actionLabels.moveUp }), _jsx(Button, { accessibilityLabel: moveDownLabel(item), size: "small", tone: "ghost", disabled: disabled || index === count - 1, onPress: () => onMove(id, 1), children: actionLabels.moveDown }), rotate ? _jsx(Button, { accessibilityLabel: rotate.itemLabel(item), size: "small", tone: "ghost", disabled: disabled, onPress: () => rotate.onRotate(id), children: rotate.label }) : null, _jsx(Button, { accessibilityLabel: removeLabel(item), size: "small", tone: "ghost", disabled: disabled, onPress: () => onRemove(id), children: actionLabels.remove })] })] });
}
/** A photo is the primary content; upload status stays below it instead of replacing the thumbnail. */
export function MediaSelectionScreen({ library, selectionSummary, items, add, done, labels, actionLabels, removeLabel, moveUpLabel, moveDownLabel, onRemove, onMove, onRetry, onCancel, rotate, disabled, ...screen }) {
    const itemActions = { labels, actionLabels, removeLabel, moveUpLabel, moveDownLabel, onRemove, onMove, onRetry, onCancel, ...(rotate === undefined ? {} : { rotate }), ...(disabled === undefined ? {} : { disabled }) };
    return _jsx(ScreenLayout, { ...screen, ...(add || screen.actions ? { actions: _jsxs(_Fragment, { children: [screen.actions, add ? _jsx(Action, { action: add, header: true }) : null] }) } : {}), footer: _jsxs(Stack, { gap: "sm", children: [selectionSummary, _jsx(Action, { action: done, bar: true })] }), children: library ?? _jsx(Grid, { columns: { compact: 2, expanded: 3 }, gap: { compact: "md" }, children: items.map((item, index) => _jsx(MediaSelectionCell, { item: item, index: index, count: items.length, ...itemActions }, item.descriptor.id)) }) });
}
/** Announce only when the text changes; iOS queues it behind the current utterance instead of cutting it off. */
function useSearchAnnouncement(text) {
    useEffect(() => {
        if (!text)
            return;
        if (AccessibilityInfo.announceForAccessibilityWithOptions)
            AccessibilityInfo.announceForAccessibilityWithOptions(text, { queue: true });
        else
            AccessibilityInfo.announceForAccessibility(text);
    }, [text]);
}
/** Default remove mark for recent queries and applied filters; the button or chip carries the accessible name. */
function RemoveGlyph({ size }) {
    return _jsx(LucideGlyph, { icon: X, size: size, color: useHjmNativeTheme().colors.textMuted });
}
function SearchIdleSections({ recent, suggested, legacy, onCommit }) {
    const visible = recent?.items.slice(0, Math.max(0, recent.maxVisible ?? searchScreenRecipe.recentVisible)) ?? [];
    // Without the structured sections the legacy `recentSearches` slot renders exactly as before 2026-10-06.
    if (!visible.length && !suggested?.items.length)
        return _jsx(_Fragment, { children: legacy });
    // Recent queries come first: they are capped (`maxVisible`), while the host slot can be any length and pushed them off
    // the screen under a long followed-player list (2026-12-26, 오늘야구).
    return _jsxs(Stack, { gap: "xl", children: [recent && visible.length ? _jsxs(Stack, { gap: "sm", children: [_jsxs(Stack, { axis: "inline", justify: "between", align: "center", gap: "sm", children: [_jsx(Heading, { level: "level5", children: recent.title }), _jsx(Button, { tone: "ghost", size: "small", edge: "end", onPress: recent.onClearAll, children: recent.clearAllLabel })] }), _jsx(Stack, { gap: "xxs", children: visible.map(item => _jsx(ListRow, { density: "compact", leading: recent.icon, title: item, onPress: () => onCommit(item), trailingAction: _jsx(IconButton, { label: recent.removeLabel(item), tone: "ghost", edge: "end", onPress: () => recent.onRemove(item), children: recent.removeIcon ?? _jsx(RemoveGlyph, { size: glyph.sm }) }) }, item)) })] }) : null, legacy, suggested?.items.length ? _jsx(SearchSuggestedChips, { suggested: suggested, onCommit: onCommit }) : null] });
}
function SearchSuggestedChips({ suggested, onCommit }) {
    return _jsxs(Stack, { gap: "sm", children: [_jsx(Heading, { level: "level5", children: suggested.title }), _jsx(Stack, { axis: "inline", wrap: true, gap: "xs", children: suggested.items.map(item => _jsx(Chip, { label: item, onPress: () => onCommit(item) }, item)) })] });
}
function SearchSuggestionList({ query, suggestions, onCommit }) {
    const typed = query.trim();
    const items = suggestions.items.slice(0, Math.max(0, suggestions.maxVisible ?? searchScreenRecipe.suggestionVisible));
    return _jsxs(Stack, { gap: "xxs", children: [_jsx(ListRow, { density: "compact", leading: suggestions.icon, title: suggestions.commitLabel(typed), onPress: () => onCommit(typed) }), items.map(item => _jsx(ListRow, { density: "compact", leading: suggestions.icon, title: item.query, onPress: () => onCommit(item.query) }, item.query))] });
}
function SearchResultsHeader({ summary, applied, cause, onSortChange }) {
    const sort = summary?.sort;
    const showCount = summary && cause === "none" && summary.countVisibility !== "hidden";
    // A count-free search still owns its sorting action; do not hide it with the total.
    const showSort = summary && cause === "none" && sort;
    if (!summary?.notice && !showCount && !showSort && !applied?.items.length)
        return null;
    return _jsxs(Stack, { gap: "sm", children: [summary?.notice, showCount || showSort ? _jsxs(Stack, { axis: "inline", justify: showCount ? "between" : "end", align: "center", gap: "sm", wrap: true, children: [showCount ? (summary.count === null ? _jsx(Skeleton, { shape: "text", width: "30%" }) : _jsx(Text, { tone: "muted", children: summary.countLabel(summary.count) })) : null, sort ? _jsx(Menu, { presentation: "anchored", triggerLabel: sort.triggerLabel, title: sort.label, dismissLabel: sort.dismissLabel, items: sort.options.map(option => ({ id: option.id, label: option.label })), selection: { mode: "single", selectedKey: sort.value, onSelectionChange: next => { if (next)
                                onSortChange(next); } }, renderTrigger: trigger => _jsx(Button, { size: "small", tone: "ghost", edge: "end", accessibilityState: trigger.accessibilityState, onPress: trigger.onPress, ...(sort.icon === undefined ? {} : { trailing: sort.icon }), children: sort.triggerLabel }) }) : null] }) : null, applied?.items.length ? _jsxs(Stack, { axis: "inline", wrap: true, gap: "xs", align: "center", children: [applied.items.map(item => _jsx(Chip, { label: item.label, accessibilityLabel: applied.removeLabel(item.label), trailing: applied.removeIcon ?? _jsx(RemoveGlyph, { size: glyph[chipRecipe.selectionIndicator.glyph] }), onPress: () => applied.onRemove(item.key) }, item.key)), cause === "filters" ? null : _jsx(Button, { tone: "ghost", size: "small", onPress: applied.onClearAll, children: applied.clearAllLabel })] }) : null] });
}
function SearchResultsBody({ summary, applied, suggested, cause, onCommit, children }) {
    // The row owns its two-line geometry; only the first placeholder is an accessible status.
    if (summary?.count === null)
        return _jsx(Stack, { gap: "xxs", children: Array.from({ length: searchScreenRecipe.loadingRows }, (_, index) => _jsx(ListRow, { loading: true, title: "", description: summary.loadingLabel, ...(index === 0 ? { loadingLabel: summary.loadingLabel } : {}) }, index)) });
    if (cause === "none" || !summary?.empty)
        return _jsx(_Fragment, { children: children });
    // Centres in the height the results region has left; the applied filters above keep their place (Web twin).
    return _jsxs(Stack, { gap: "lg", layoutStyle: { marginVertical: "auto" }, children: [_jsx(EmptyState, { density: "compact", announcement: "polite", icon: mark => _jsx(LucideGlyph, { icon: cause === "filters" ? FunnelX : SearchX, ...mark }), title: summary.empty.title, ...(summary.empty.description === undefined ? {} : { description: summary.empty.description }), ...(cause === "filters" && applied ? { action: _jsx(Button, { tone: "secondary", onPress: applied.onClearAll, children: applied.clearAllLabel }) } : {}) }), cause === "query" && suggested?.items.length ? _jsx(SearchSuggestedChips, { suggested: suggested, onCommit: onCommit }) : null, children] });
}
function SearchFilterTrigger({ sheet, appliedCount }) {
    const trigger = sheet.trigger;
    return _jsx(Chip, { label: trigger.label(appliedCount), accessibilityLabel: trigger.accessibilityLabel(appliedCount), layoutStyle: { alignSelf: "center" }, ...(trigger.icon === undefined ? {} : { leading: trigger.icon }), onPress: () => sheet.onOpenChange(true) });
}
/**
 * The filter sheet SearchScreen opens, on its own (unreleased, 2026-12-09 Utilverse MINIAPP_LIST_BROWSING_DESIGN H2): a
 * list outside a search screen — a profile's mini-apps, 즐겨찾기 — narrows with the same draft rules instead of a product
 * copy of them. The draft is seeded from `value` on open and dropped on every close; only the primary "show N" applies
 * it (disabled at 0), and the reset clears the draft only. SearchScreen renders this same component.
 */
export function FilterSheet(sheet) {
    // The draft lives only while the sheet is open: seeded from `value` on open, dropped on every close.
    const [session, setSession] = useState(null);
    if (sheet.open && !session)
        setSession({ draft: sheet.value });
    if (!sheet.open && session)
        setSession(null);
    const draft = session ? session.draft : sheet.value;
    const setDraft = (next) => setSession(current => current ? { draft: next } : current);
    const count = sheet.count(draft);
    // Two plain Buttons: the Sheet lays them out as equal cells, the primary one last as on Web.
    const footer = _jsxs(_Fragment, { children: [_jsx(Button, { tone: "secondary", disabled: sheet.isDefault(draft), onPress: () => setDraft(sheet.reset(draft)), children: sheet.labels.reset }), _jsx(Button, { disabled: count === 0, onPress: () => { sheet.onApply(draft); sheet.onOpenChange(false); }, children: sheet.labels.apply(count) })] });
    return _jsx(Sheet, { open: sheet.open, onOpenChange: open => sheet.onOpenChange(open), title: sheet.title, closeLabel: sheet.labels.close, size: sheet.size ?? "auto", scrollable: true, footer: footer, children: sheet.renderContent(draft, setDraft) });
}
/** Abort is supplied to the host request; the host must ignore aborted responses before committing results. */
export function SearchScreen({ embedded = false, query, queryLabel, queryField, queryClearLabel, onQueryChange, onSearch, debounceMs, filters, recentSearches, children, onSubmit, committedQuery, filtersOverflow = "wrap", filtersRole = "narrow", hostGutter = "none", queryLabelVisibility = "hidden", searching, searchingLabel, recentQueries, suggestedQueries, suggestions, resultSummary, appliedFilters, filterSheet, initialFocus = initialFocusDefaults.search, ...screen }) {
    // The host owns localized copy. A custom queryField owns its own clear affordance.
    if (queryField == null && !queryClearLabel?.trim())
        throw new TypeError("SearchScreen requires a localized queryClearLabel for its default search field");
    const searchDelay = resolveSearchDebounceMs(debounceMs);
    const callback = useRef(onSearch);
    callback.current = onSearch;
    useEffect(() => { const controller = new AbortController(); const timer = setTimeout(() => callback.current(query, { signal: controller.signal }), searchDelay); return () => { clearTimeout(timer); controller.abort(); }; }, [query, searchDelay]);
    // Every commit path funnels through here so "only committed searches are recorded" holds at the API:
    // onSearch (debounced typing) never reaches onSubmit. Without onSubmit (one-step search) a pick only fills the field.
    // Every commit closes the keyboard so results get the screen. The search key already blurs the field; a picked
    // suggestion/recent/suggested query did not, and utilverse called Keyboard.dismiss() in onSubmit (1.13.0 adoption,
    // 2026-10-06). Done here, not in onSubmit, so one-step search (no onSubmit) behaves the same.
    const commit = (value) => { const next = resolveSearchCommit(value); if (next === null)
        return; Keyboard.dismiss(); if (next !== query)
        onQueryChange(next); onSubmit?.(next); };
    // onSubmit separates "typing" from "committed" without making products rebuild the default field through
    // queryField (2026-10-06 search redesign, usage/components/search-screen.md). The single-line TextInput keeps
    // its default blur-on-submit, so the keyboard closes and results get the screen. The debounce is left alone.
    const submitProps = onSubmit ? { returnKeyType: "search", onSubmitEditing: (event) => commit(event.nativeEvent.text) } : {};
    // Hidden label: the placeholder names the search target and accessibilityLabel keeps the field named.
    const labelProps = queryLabelVisibility === "hidden" ? { accessibilityLabel: queryLabel, placeholder: queryLabel } : { label: queryLabel };
    const phase = resolveSearchScreenPhase(query, committedQuery);
    const appliedCount = appliedFilters?.items.length ?? 0;
    const cause = phase === "results" && resultSummary ? resolveSearchEmptyCause(resultSummary.count, appliedCount) : "none";
    // Two-step search shows narrowing filters only beside results; scope filters show in every phase because they choose
    // what the search looks up. A query-caused zero hides narrowing filters (none can fix it) but keeps scope filters (resolveSearchFilterRailVisible, Web twin).
    const showRail = resolveSearchFilterRailVisible(phase, committedQuery !== undefined, cause, filtersRole);
    const trigger = filterSheet?.trigger ? _jsx(SearchFilterTrigger, { sheet: filterSheet, appliedCount: appliedCount }) : null;
    const rail = !showRail ? null : trigger && filters != null ? _jsxs(Stack, { axis: "inline", align: "center", gap: "xs", wrap: filtersOverflow === "wrap", children: [trigger, filters] }) : trigger ?? filters;
    // Wrapping chips grow the pinned area line by line at large text; the scroll rail caps it at one row.
    // It bleeds over ScreenLayout's notice padding so chips scroll to the screen edge instead of clipping mid-chip.
    // With contentInset="none" the host owns the gutter, which SearchScreen cannot measure; `hostGutter` names it so the
    // rail still reaches the host edge (utilverse 1.13.0 adoption, 2026-10-06: the rail stopped at the Container/Sheet
    // padding). A token name, not a number, keeps product code off raw spacing. Rejected: measuring the window offset
    // (layout jump on the first frame, and wrong inside a centered max-width host).
    const { direction } = useHjmNativeTheme().environment;
    const inset = (screen.contentInset === "none" ? 0 : screenPatternRecipe.padding) + containerRecipe.gutters[hostGutter];
    const filterSlot = rail != null && filtersOverflow === "scroll" ? _jsx(ScrollView, { horizontal: true, showsHorizontalScrollIndicator: false, keyboardShouldPersistTaps: "handled", style: { direction, marginHorizontal: -inset, flexGrow: 0 }, contentContainerStyle: { paddingHorizontal: inset }, children: _jsx(RailChipWidthContext.Provider, { value: chipRecipe.railMaxWidth, children: rail }) }) : rail;
    const visibleSuggestions = suggestions?.items.slice(0, Math.max(0, suggestions.maxVisible ?? searchScreenRecipe.suggestionVisible)).length ?? 0;
    const countAnnouncement = phase === "typing" && suggestions ? suggestions.countLabel(visibleSuggestions) : phase === "results" && resultSummary && resultSummary.count !== null ? resultSummary.countLabel(resultSummary.count) : "";
    // Same text as the Web status region: the busy indicator's label is only read when focused, so progress is announced too.
    useSearchAnnouncement(searching && searchingLabel ? searchingLabel : countAnnouncement);
    const scrollView = useRef(null);
    // Inside a Sheet's plain body the results scroller adopts the sheet's pull wiring, so the sheet reads this list's
    // offset instead of taking downward scrolls of a scrolled list as a drag (2026-10-30 Spint city sheet).
    const scrollRef = (node) => { scrollView.current = node; const own = screen.scrollRef; if (typeof own === "function")
        own(node);
    else if (own)
        own.current = node; };
    // Other words are another list: opened below the browsing content someone had scrolled, it began at its second result
    // (2026-12-30 Utilverse QA).
    const searched = useRef(query);
    useEffect(() => { if (searched.current === query)
        return; searched.current = query; scrollView.current?.scrollTo?.({ y: 0, animated: false }); }, [query]);
    // A new order starts at the top; the previous offset would land mid-list in unrelated results.
    const changeSort = (id) => { resultSummary?.sort?.onChange(id); scrollView.current?.scrollTo?.({ y: 0, animated: false }); };
    const idle = _jsx(SearchIdleSections, { recent: recentQueries, suggested: suggestedQueries, legacy: recentSearches, onCommit: commit });
    const body = phase === "idle" ? _jsxs(_Fragment, { children: [idle, committedQuery === undefined ? children : null] })
        : phase === "typing" ? (suggestions ? _jsx(SearchSuggestionList, { query: query, suggestions: suggestions, onCommit: commit }) : null)
            : _jsxs(_Fragment, { children: [_jsx(SearchResultsHeader, { summary: resultSummary, applied: appliedFilters, cause: cause, onSortChange: changeSort }), _jsx(SearchResultsBody, { summary: resultSummary, applied: appliedFilters, suggested: suggestedQueries, cause: cause, onCommit: commit, children: children })] });
    // Search-first routes have no visible heading: navigation and input share one row.
    // Keep explicit host headers and described/titled screens in their existing layout.
    const inlineNavigation = !embedded && screen.titleVisibility === "hidden" && screen.header == null;
    const input = queryField ?? _jsx(SearchField, { ...labelProps, clearLabel: queryClearLabel, value: query, onValueChange: onQueryChange, busy: searching ?? false, busyLabel: searchingLabel ?? queryLabel, ...submitProps });
    // The inline row stands in for the route header, so it keeps the header's height and vertical padding: in the notice
    // slot alone (horizontal padding only) the field sat flush under the status bar while titled routes start a header
    // band lower (2026-12-07 Utilverse search).
    const queryRow = inlineNavigation ? _jsx(View, { style: { minHeight: screenHeaderRecipe.minHeight, paddingVertical: screenHeaderRecipe.paddingVertical, justifyContent: "center" }, children: _jsxs(Stack, { axis: "inline", align: "center", gap: "sm", children: [screen.exit ? _jsx(ScreenExitButton, { ...screen.exit }) : null, _jsx(View, { style: { flex: 1, minWidth: 0 }, children: input }), screen.actions] }) }) : input;
    // The query field is the search screen's primary input (2026-10-18 entry focus).
    // Empty results belong to the visible body below the pinned query/filter/map region.
    // SearchResultsBody centres itself in that region. Centring the applied filters with it dropped the chips to the middle
    // the moment a filter matched nothing (2026-12-23).
    const centerResults = phase === "results" && cause !== "none" && resultSummary?.empty !== undefined;
    const notice = _jsxs(Stack, { gap: "sm", children: [queryRow, filterSlot, screen.notice] });
    // A virtualized host needs the full remaining body height; without this flex the FlatList measured at zero.
    const results = _jsx(Stack, { gap: "lg", layoutStyle: screen.scroll === "content" || embedded ? { flex: 1 } : centerResults ? { flexGrow: 1 } : undefined, children: body });
    // The scroller clips at its own edge, so inside a Sheet a card's shadow was cut at both sides (2026-12-31 Yajalal). It reaches
    // the host edge by `hostGutter` and gives the same inset back to the rows.
    const hostInset = containerRecipe.gutters[hostGutter];
    const embeddedResults = screen.scroll === "content" ? results
        : _jsx(SheetScrollView, { ref: scrollRef, keyboardShouldPersistTaps: "handled", style: { flex: 1, minHeight: 0, marginHorizontal: -hostInset }, contentContainerStyle: { flexGrow: 1, paddingHorizontal: hostInset }, children: results });
    return _jsxs(_Fragment, { children: [embedded ? _jsx(CompositionLayout, { notice: notice, ...(screen.state === undefined ? {} : { state: screen.state }), stateAction: screen.stateAction, loadingIndicator: screen.loadingIndicator, footer: screen.footer, layoutStyle: [{ flex: 1 }, screen.layoutStyle], children: embeddedResults })
                : _jsx(ScreenLayout, { ...screen, contentAlignment: centerResults ? "start" : screen.contentAlignment ?? "start", initialFocus: initialFocus, ...(inlineNavigation ? { header: _jsx(_Fragment, {}) } : {}), scrollRef: scrollRef, notice: notice, children: results }), filterSheet ? _jsx(FilterSheet, { ...filterSheet }) : null] });
}
// Permission guidance occupies the current screen body; keep its default centered on both platforms.
/** The one picture of the screen, so larger than EmptyState's disc on the same ground and ink. */
function PermissionMark({ icon }) {
    const { palette } = useHjmNativeTheme();
    const size = glyph.xxxl * 2;
    return _jsx(View, { accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants", style: { width: size, height: size, borderRadius: size / 2, alignItems: "center", justifyContent: "center", backgroundColor: resolveColorReference(emptyStateRecipe.icon.plate.background, palette) }, children: icon({ size: glyph.xxl, color: resolveColorReference(emptyStateRecipe.icon.color, palette) }) });
}
export function PermissionScreen({ status, illustration, icon, explanation, request, settings, continueAction, recheck, alternative, skip, ...screen }) {
    const kind = resolvePermissionAction(status);
    const primary = kind === "request" ? request : kind === "settings" ? settings : kind === "continue" ? continueAction : null;
    // Order and emphasis come from the contract: primary → recheck (denied) → alternative → skip.
    const actions = { primary, recheck, alternative, skip };
    // A screen that is loading or failed offers only its own retry; the permission request waits until there is something to read.
    const footer = resolvePermissionFooter(status, { recheck: !!recheck, alternative: !!alternative, skip: !!skip }).filter(({ slot }) => slot === "skip" || !screen.state || screen.state.kind === "ready");
    return _jsx(ScreenLayout, { ...screen, contentAlignment: screen.contentAlignment ?? "center", ...(footer.length ? { footer: _jsx(Stack, { gap: "xs", children: footer.map(({ slot, emphasis }) => _jsx(Action, { action: actions[slot], emphasis: emphasis, bar: true }, slot)) }) } : {}), children: _jsxs(Stack, { gap: "xl", align: "center", children: [illustration ?? (icon ? _jsx(PermissionMark, { icon: icon }) : null), explanation] }) });
}
// Large headings and a software keyboard can consume the entire fixed header
// area. Keep step guidance in the existing scroll body, with completion actions fixed.
export function OnboardingScreen({ steps, index, onIndexChange, nextLabel, backLabel, complete, skip, progressLabel, exit, layoutStyle, safeAreaBottom, backPlacement = "footer" }) {
    const position = resolveOnboardingStep(steps.length, index);
    const step = steps[index];
    // Completion and skip persist the same flow: keep navigation stable until the receipt.
    const scrollRef = useRef(null);
    // A new step starts at its guidance even when the previous story was scrolled.
    useEffect(() => { scrollRef.current?.scrollTo({ y: 0, animated: false }); }, [index]);
    const pending = !!(complete.pending || skip?.pending);
    const headerBack = backPlacement === "header" && !position.first;
    // Header placement keeps the header row on the first step too (an empty exit slot), so headings do not jump between steps.
    const stepExit = headerBack ? { kind: "back", label: backLabel, onPress: () => onIndexChange(index - 1) } : exit;
    // Skip stands at the end of the title's line, as on Web: in the header row when there is one, else beside the title that
    // opens the body. A row of its own floated, centred, between the progress line and the step content (2026-12-22 Yajalal).
    const skipAction = skip ? { ...skip, disabled: !!(skip.disabled || pending) } : null;
    const headerSkip = skipAction && (backPlacement === "header" || !!exit);
    const title = _jsx(Text, { variant: "titleLarge", accessibilityRole: "header", children: step.title });
    return _jsx(ScreenLayout, { scrollRef: scrollRef, ...(headerSkip ? { actions: _jsx(Action, { action: skipAction, secondary: true, header: true }) } : {}), ...(layoutStyle === undefined ? {} : { layoutStyle }), ...(safeAreaBottom === undefined ? {} : { safeAreaBottom }), title: step.title, titleVisibility: "hidden", ...(stepExit ? { exit: { ...stepExit, disabled: !!(stepExit.disabled || pending) } } : backPlacement === "header" ? { hjmExitSlot: true } : { header: _jsx(_Fragment, {}) }), footer: _jsxs(ActionRow, { confirmFirst: true, children: [!position.first && !headerBack ? _jsx(Action, { action: { label: backLabel, disabled: pending, onAction: () => onIndexChange(index - 1) }, emphasis: "secondary", bar: true }) : null, _jsx(Action, { action: position.last ? { ...complete, disabled: !!(complete.disabled || pending) } : { label: nextLabel, disabled: pending, onAction: () => onIndexChange(index + 1) }, bar: true })] }), children: _jsxs(Stack, { gap: "md", children: [_jsxs(Stack, { gap: "xs", children: [skipAction && !headerSkip
                            // The title wraps and skip keeps its place on the first line.
                            ? _jsxs(View, { style: { flexDirection: "row", alignItems: "flex-start", gap: spacing.sm }, children: [_jsx(View, { style: { flex: 1, minWidth: 0, minHeight: control.buttonHeight.small, justifyContent: "center" }, children: title }), _jsx(Action, { action: skipAction, secondary: true, small: true, edge: "end" })] })
                            : title, _jsx(Text, { tone: "muted", children: step.description })] }), _jsx(Text, { variant: "caption", tone: "muted", children: progressLabel(index + 1, steps.length) }), step.content] }) });
}
function CommentTextAction({ label, onPress, disabled = false, expanded }) {
    return _jsx(Pressable, { accessibilityRole: "button", accessibilityLabel: label, accessibilityState: { disabled, ...(expanded === undefined ? {} : { expanded }) }, disabled: disabled, hitSlop: commentThreadRecipe.trailingGap, onPress: onPress, style: { alignSelf: "flex-start", opacity: disabled ? 0.5 : 1 }, children: _jsx(Text, { variant: "caption", tone: "muted", emphasis: "strong", children: label }) });
}
function CommentMenuButton({ item, menu, items }) {
    const { palette } = useHjmNativeTheme();
    const label = menu.label(item);
    return _jsx(Menu, { presentation: menu.presentation ?? "anchored", triggerLabel: label, dismissLabel: menu.dismissLabel, items: items.map(entry => ({ id: entry.id, label: entry.label, ...(entry.tone === undefined ? {} : { tone: entry.tone }), ...(entry.disabled === undefined ? {} : { disabled: entry.disabled }) })), onActionAfterDismiss: id => menu.onAction(item, id), renderTrigger: trigger => _jsx(IconButton, { label: label, tone: "ghost", size: commentThreadRecipe.actionButtonSize, onPress: trigger.onPress, children: _jsx(LucideGlyph, { icon: EllipsisVertical, size: commentThreadRecipe.menuGlyphSize, color: resolveIconButtonPresentation("ghost", palette).content }) }) });
}
/** Virtualized hosts reuse the same row as CommentThreadScreen; product slots add content, not a second layout. */
export function CommentThreadRow({ item, onLike, onReply, replyLabel, layoutStyle, commentMenu }) {
    validateMediaSetChoice(item.media != null, item.mediaAlbum !== undefined);
    const [albumIndex, setAlbumIndex] = useMediaAlbumIndex(item.mediaAlbum);
    // The nickname opens the same member profile as the picture (2026-10-29); without avatarAction it stays plain text.
    const authorName = (name) => item.avatarAction ? _jsx(IdentityNameAction, { action: item.avatarAction, children: name }) : name;
    // bodyText inlines the author, so its time always moves under the body; rich bodies opt in with timePlacement.
    const timeInActions = item.bodyText !== undefined || item.timePlacement === "actions";
    const avatarSize = item.parentId === null ? commentThreadRecipe.avatarSize : commentThreadRecipe.replyAvatarSize;
    const theme = useHjmNativeTheme();
    const menuItems = commentMenu ? resolveCommentMenuItems(commentMenu.items(item)) : [];
    // commentThreadRecipe.actionAnchor: the 44 targets centre on the identity's first line, using the line height Text
    // renders (token × controlled/OS text scale). The heart is always last, so hearts share one line down the thread
    // whatever else a row offers (2026-12-23); the menu and product actions stand before it. The column takes the IconButton
    // edge overhang so its glyph slot ends on the row inset; the 44-wide like count shares the column and would absorb a
    // margin on the button alone.
    const visibleTarget = visibleControlHeight(iconButtonRecipe.sizes[commentThreadRecipe.actionButtonSize].diameter, theme.environment.minimumVisualTarget);
    const anchorVariant = item.bodyText !== undefined ? commentThreadRecipe.actionAnchor.inlineTextVariant : commentThreadRecipe.actionAnchor.authorTextVariant;
    const anchorOffset = (theme.tokens.typography[anchorVariant].lineHeight * theme.textScaling.scale - visibleTarget) / 2;
    // Without a like (`likeAction: null`) the menu ends the row; a product control at the end owns its edge.
    const endsOnHjmControl = item.likeAction === undefined || item.likeAction === null && menuItems.length > 0;
    const edgeOverhang = endsOnHjmControl ? resolveIconButtonEdgeOverhang("ghost", commentThreadRecipe.actionButtonSize, visibleTarget) : 0;
    // The like count sits under the heart so the text column carries only identity, body and reply.
    // The avatar column is the avatar's size (the profile action's 44 target is hitSlop), so the avatar starts on the row
    // inset and the text column starts at avatarSize + avatarGap, where replyIndent puts a branch (2026-12-08: a 44 column
    // put the avatar 6 in and the parent's text 12 right of its replies).
    return _jsxs(Stack, { axis: "inline", align: "start", gap: 0, ...(layoutStyle === undefined ? {} : { layoutStyle }), children: [item.avatar ? _jsx(View, { style: { width: avatarSize, marginEnd: commentThreadRecipe.avatarGap, alignItems: "center" }, children: item.avatarAction ? _jsx(IdentityAction, { action: item.avatarAction, visibleSize: avatarSize, children: item.avatar }) : item.avatar }) : null, _jsxs(View, { style: { flex: 1, minWidth: 0, gap: commentThreadRecipe.lineGap }, children: [(() => {
                        const identity = _jsxs(_Fragment, { children: [item.bodyText !== undefined ? (item.authorBadge ? _jsxs(Stack, { axis: "inline", gap: "xxs", align: "center", layoutStyle: { flexWrap: "wrap" }, children: [authorName(_jsx(Text, { emphasis: "strong", children: item.author })), item.authorBadge, _jsx(Text, { children: item.bodyText })] }) : _jsxs(Text, { children: [authorName(_jsx(Text, { emphasis: "strong", children: item.author })), " ", item.bodyText] })) : (item.author || item.authorBadge || (item.timeLabel && !timeInActions)) ? _jsxs(Stack, { axis: "inline", gap: "xxs", align: "center", layoutStyle: { flexWrap: "wrap" }, children: [item.author ? authorName(_jsx(Text, { variant: "caption", emphasis: "strong", children: item.author })) : null, item.authorBadge, item.timeLabel && !timeInActions ? _jsx(Text, { variant: "caption", tone: "muted", children: item.timeLabel }) : null] }) : null, typeof item.body === "string" || typeof item.body === "number" ? _jsx(Text, { children: item.body }) : item.body, item.media ? _jsx(View, { style: { width: commentThreadRecipe.mediaMaxWidth, maxWidth: "100%", borderRadius: commentThreadRecipe.mediaRadius, overflow: "hidden", marginTop: commentThreadRecipe.lineGap, alignSelf: "flex-start" }, children: item.media }) : null] });
                        return item.reactions ? _jsx(MessageReactions, { previewSurface: true, ...item.reactions, ...((item.canReply ?? item.parentId === null) && !item.replyDisabled ? { replyAction: { label: replyLabel, onPress: () => onReply(item.id), ...(item.reactions.replyIcon === undefined ? {} : { icon: item.reactions.replyIcon }) } } : {}), children: _jsx(View, { style: { gap: commentThreadRecipe.lineGap }, children: identity }) }) : identity;
                    })(), item.mediaAlbum ? _jsx(View, { style: { marginTop: commentThreadRecipe.lineGap, alignSelf: "flex-start" }, children: _jsx(MediaAlbumView, { album: item.mediaAlbum, index: albumIndex, onIndexChange: setAlbumIndex, width: commentThreadRecipe.mediaMaxWidth, radius: commentThreadRecipe.mediaRadius }) }) : null, (timeInActions && item.timeLabel) || (item.canReply ?? item.parentId === null) || item.reactionSummary || item.textActions?.length ? _jsxs(Stack, { axis: "inline", gap: "sm", align: "center", layoutStyle: { flexWrap: "wrap" }, children: [timeInActions && item.timeLabel ? _jsx(Text, { variant: "caption", tone: "muted", children: item.timeLabel }) : null, item.reactionSummary, (item.canReply ?? item.parentId === null) ? _jsx(CommentTextAction, { label: replyLabel, disabled: item.replyDisabled ?? false, onPress: () => onReply(item.id) }) : null, item.textActions?.map(action => _jsx(CommentTextAction, { label: action.label, disabled: action.disabled ?? false, onPress: action.onPress }, action.id))] }) : null, item.panel != null ? _jsx(View, { style: { marginTop: commentThreadRecipe.panelGap - commentThreadRecipe.lineGap }, children: item.panel }) : null] }), _jsxs(View, { style: { flexShrink: 0, marginStart: commentThreadRecipe.trailingGap, marginTop: anchorOffset, ...(edgeOverhang ? { marginEnd: -edgeOverhang } : {}) }, children: [_jsxs(Stack, { axis: "inline", gap: 0, align: "center", layoutStyle: { flexShrink: 0, alignSelf: "flex-end" }, children: [item.actions, commentMenu && menuItems.length ? _jsx(View, { style: { ...(item.actions ? {} : { marginStart: -commentThreadRecipe.menuOverlap }), ...(item.likeAction === null ? {} : { marginEnd: -commentThreadRecipe.menuOverlap }) }, children: _jsx(CommentMenuButton, { item: item, menu: commentMenu, items: menuItems }) }) : null, item.likeAction !== undefined ? item.likeAction : _jsx(IconButton, { label: item.likeLabel, tone: "ghost", size: commentThreadRecipe.actionButtonSize, onPress: () => onLike(item.id), children: item.likeIcon })] }), item.likeCountLabel ? _jsx(View, { style: { minWidth: commentThreadRecipe.likeColumnWidth - edgeOverhang * 2, marginEnd: edgeOverhang, alignSelf: "flex-end", alignItems: "center", marginTop: -commentThreadRecipe.likeCountRise }, children: _jsx(Text, { variant: "caption", tone: "muted", numberOfLines: 1, children: item.likeCountLabel }) }) : null] })] }, item.id);
}
/** Controlled thread: server ordering, permission checks and receipt-based draft clearing belong to the product. */
/**
 * Brings the revealed reply into the thread's view, once per id: one just sent came in under the composer, and nothing
 * on the page said it was sent (2026-12-30 Utilverse QA). A reply already in view moves nothing.
 */
function RevealedReply({ id, revealed, body, children }) {
    const { environment: { reducedMotion } } = useHjmNativeTheme();
    const host = useRef(null);
    const reveal = () => {
        const scroll = body.current, content = scroll?.getInnerViewRef?.(), frame = scroll?.getNativeScrollRef?.();
        if (revealed.current === id || !scroll || !content || !frame || !host.current?.measureLayout)
            return;
        revealed.current = id;
        // Where it stands in the content, then how much of the content is on screen: both are native reads.
        host.current.measureLayout(content, (_x, top, _width, height) => {
            host.current?.measureInWindow((_wx, shownTop) => frame.measureInWindow((_fx, frameTop, _fw, frameHeight) => {
                if (shownTop < frameTop)
                    scroll.scrollTo({ y: Math.max(0, top), animated: !reducedMotion });
                else if (shownTop + height > frameTop + frameHeight)
                    scroll.scrollTo({ y: Math.max(0, top + height + commentThreadRecipe.rowGap - frameHeight), animated: !reducedMotion });
            }));
        });
    };
    return _jsx(View, { ref: host, collapsable: false, onLayout: reveal, children: children });
}
export function CommentThreadScreen({ items, expandedIds, onExpandedChange, onLike, onReply, replyLabel, repliesLabel, composer, threadHeader, threadFooter, commentMenu, moreRepliesLabel, revealedReplyId, scrollRef, ...screen }) {
    validateCommentThread(items);
    const body = useRef(null);
    const revealed = useRef(undefined);
    const shareBody = (scroll) => { body.current = scroll; if (typeof scrollRef === "function")
        scrollRef(scroll);
    else if (scrollRef)
        scrollRef.current = scroll; };
    // How far the reader opened each branch is presentation state; data, ordering and expansion stay with the product.
    const [openedReplies, setOpenedReplies] = useState({});
    // Index replies once; rescanning every item for each root makes long threads quadratic.
    const roots = [], repliesByParent = new Map();
    const expanded = new Set(expandedIds);
    for (const item of items) {
        if (item.parentId === null)
            roots.push(item);
        else {
            const siblings = repliesByParent.get(item.parentId);
            if (siblings)
                siblings.push(item);
            else
                repliesByParent.set(item.parentId, [item]);
        }
    }
    const row = (item) => _jsx(CommentThreadRow, { item: item, onLike: onLike, onReply: onReply, replyLabel: replyLabel, ...(commentMenu === undefined ? {} : { commentMenu }) }, item.id);
    const replyRow = (item) => item.id === revealedReplyId ? _jsx(RevealedReply, { id: item.id, revealed: revealed, body: body, children: row(item) }, item.id) : row(item);
    // Product context belongs in the same scroll body as comments. Putting a tall
    // overview in the fixed header forced a second scroll region in Spint (2026-10-08).
    return _jsx(ScreenLayout, { ...screen, scrollRef: shareBody, footer: !screen.state || screen.state.kind === "ready" || screen.state.kind === "empty" ? composer : null, children: _jsxs(Stack, { gap: "lg", children: [threadHeader, _jsx(View, { style: { gap: commentThreadRecipe.rowGap }, children: roots.map(item => { const replies = repliesByParent.get(item.id) ?? []; const total = item.repliesCount; if (total !== undefined && (!Number.isSafeInteger(total) || total < 0))
                        throw new RangeError("CommentThreadItem repliesCount must be nonnegative"); const count = Math.max(replies.length, total ?? 0); return _jsxs(View, { style: { gap: commentThreadRecipe.rowGap }, children: [row(item), count || item.repliesNotice || item.repliesFooter ? _jsxs(View, { style: { gap: commentThreadRecipe.rowGap, marginStart: commentThreadRecipe.replyIndent }, children: [_jsx(CommentTextAction, { label: repliesLabel(count, expanded.has(item.id)), expanded: expanded.has(item.id), onPress: () => onExpandedChange(item.id) }), expanded.has(item.id) ? _jsxs(_Fragment, { children: [item.repliesNotice, (() => { if (!moreRepliesLabel)
                                                return replies.map(replyRow); const visible = openedReplies[item.id] ?? commentThreadRecipe.replyPageSize; const page = resolveCommentReplyPage({ loaded: replies.length, total: count, visible, revealIndex: replies.findIndex(reply => reply.id === revealedReplyId), canFetch: item.repliesPage !== undefined }); const older = page.more === "fetch" && item.repliesPage?.place === "start"; const more = page.more ? _jsx(CommentTextAction, { label: moreRepliesLabel(page.remaining), disabled: page.more === "fetch" && !!item.repliesPage?.pending, onPress: () => { setOpenedReplies(current => ({ ...current, [item.id]: older ? Number.MAX_SAFE_INTEGER : page.shown + commentThreadRecipe.replyPageSize })); if (page.more === "fetch")
                                                    item.repliesPage?.onLoadMore(); } }) : null; return _jsxs(_Fragment, { children: [older ? more : null, replies.slice(0, page.shown).map(replyRow), older ? null : more] }); })(), item.repliesFooter] }) : null] }) : null] }, item.id); }) }), threadFooter] }) });
}
function ProfileStatCopy({ stat }) {
    return _jsxs(_Fragment, { children: [_jsx(Text, { align: "center", emphasis: "strong", children: stat.value }), _jsx(Text, { align: "center", variant: "caption", tone: "muted", children: stat.label })] });
}
/** Rows of `profileSummaryRecipe.stats.maxPerRow` cells; a short last row is padded so every cell keeps one width. */
function profileStatRows(stats) {
    const perRow = Math.min(profileSummaryRecipe.stats.maxPerRow, stats.length);
    const rows = [];
    for (let start = 0; start < stats.length; start += perRow) {
        const row = stats.slice(start, start + perRow);
        while (row.length < perRow)
            row.push(null);
        rows.push(row);
    }
    return rows;
}
/** Profile identity and counts are common; routing and mutations stay controlled by the product. */
// Fragments group JSX without creating an action cell; menus remain one cell.
function profileActionItems(actions) {
    return Children.toArray(actions).flatMap(action => isValidElement(action) && action.type === Fragment
        ? profileActionItems(action.props.children)
        : [action]);
}
// The fallback pencil is Lucide's Pencil like the comment menu's EllipsisVertical; products normally pass their own glyph
// via `nameEdit.icon`.
function NameEditGlyph() {
    const { palette } = useHjmNativeTheme();
    return _jsx(LucideGlyph, { icon: Pencil, size: glyph[iconButtonRecipe.sizes[profileSummaryRecipe.nameEdit.size].glyph], color: resolveIconButtonPresentation("ghost", palette).content });
}
export function ProfileSummary({ name, headingLevel = 2, avatar, badge, nameActions, nameEdit, avatarView, stats = [], actions, actionsLayout = "inline", children }) {
    const actionLayout = profileSummaryRecipe.actionsLayouts[actionsLayout];
    const edit = useContext(ProfileEditContext);
    const { tone: editTone, size: editSize } = profileSummaryRecipe.editAction;
    // On its own in the row it takes the whole width; a lone small button at the start edge looked adrift in the card.
    const editButton = edit ? _jsx(Button, { tone: editTone, size: editSize, fullWidth: !actions, disabled: !!(edit.disabled || edit.pending), loading: edit.pending ?? false, onPress: edit.onAction, children: edit.label }) : null;
    const nameEditButton = nameEdit ? _jsx(IconButton, { label: nameEdit.label, tone: "ghost", size: profileSummaryRecipe.nameEdit.size, disabled: !!(nameEdit.disabled || nameEdit.pending), onPress: nameEdit.onAction, children: nameEdit.icon ?? _jsx(NameEditGlyph, {}) }) : null;
    const avatarFrame = _jsx(View, { style: { alignItems: "center", justifyContent: "center", width: profileSummaryRecipe.avatarSize, height: profileSummaryRecipe.avatarSize, flexShrink: 0, borderRadius: profileSummaryRecipe.avatarSize / 2, overflow: "hidden" }, children: avatar });
    return _jsxs(CompositionLayout, { title: name, headingLevel: headingLevel, leading: avatarView ? _jsx(ImageViewerTrigger, { label: avatarView.label, onPress: avatarView.onPress, disabled: avatarView.disabled ?? false, children: avatarFrame }) : avatarFrame, badge: badge, actions: nameEdit || nameActions ? _jsxs(_Fragment, { children: [nameEditButton, nameActions] }) : undefined, footer: children, children: [stats.length ? _jsx(Stack, { gap: profileSummaryRecipe.stats.rowGap, layoutStyle: { width: "100%" }, children: profileStatRows(stats).map((row, index) => _jsx(Stack, { axis: "inline", gap: "md", align: "stretch", layoutStyle: { width: "100%" }, children: row.map((stat, cell) => stat ?
                        // Cells start at the top: a label that wraps to two lines must not lower its value below its neighbours (2026-10-28).
                        _jsx(Stack, { gap: "xxs", align: "center", justify: "start", layoutStyle: { flex: 1, minWidth: 0 }, children: stat.onPress ? _jsx(PressableSurface, { press: "control", accessibilityRole: "button", accessibilityLabel: `${stat.value} ${stat.label}`, accessibilityState: { disabled: stat.disabled ?? false }, disabled: stat.disabled ?? false, onPress: stat.onPress, 
                                // No Button padding: a pressable cell keeps the plain cell's text width and value position (2026-12-23).
                                style: ({ pressed }) => ({ alignItems: "center", gap: spacing.xxs, minHeight: control.minTouchTarget, opacity: stat.disabled ? opacity.disabled : pressed ? opacity.pressed : 1, width: "100%" }), children: _jsx(ProfileStatCopy, { stat: stat }) })
                                : _jsx(ProfileStatCopy, { stat: stat }) }, stat.id) : _jsx(View, { accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants", style: { flex: 1, minWidth: 0 } }, `empty-${cell}`)) }, index)) }) : null, editButton || actions ? actionsLayout === "equal" ? (_jsx(Grid, { columns: { compact: Math.max(1, profileActionItems([editButton, actions]).length) }, gap: { compact: actionLayout.gap }, style: { width: "100%" }, children: profileActionItems([editButton, actions]) })) : _jsxs(Stack, { axis: actionLayout.axis, gap: actionLayout.gap, wrap: actionsLayout === "inline", layoutStyle: { width: "100%" }, children: [editButton, actions] }) : null] });
}
//# sourceMappingURL=screen-flows.js.map