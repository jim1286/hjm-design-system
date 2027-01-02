import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { SheetScrollView } from "./internal/sheet-scroll-view.js";
import { useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from "react";
import Clock from "lucide-react-native/icons/clock";
import { Pressable, ScrollView, View } from "react-native";
import { timePickerDraft, timePickerItems, timePickerParts, timePickerRowText, timePickerText, resolveTimePickerPart, selectTimePickerPart, resolveTimePickerValue, resolveTimePickerWheelIndex, resolveTimePickerLanding, moveTimePickerWheelIndex, resolveTimePickerRestIndex, resolveTimePickerStart, readTimePickerValue, validateTimePicker, createTimePickerMotion, isTimePickerRow, timePickerRecipe } from "@hjmds/design-contracts/components/time-picker";
import { fieldRecipe } from "@hjmds/design-contracts/recipes/base";
import { datePickerRecipe } from "@hjmds/design-contracts/components/date-picker";
import { glyph, opacity as opacityToken, spacing } from "@hjmds/design-contracts/foundations";
import { FieldInsideColumn, FieldMessage, useFieldControlFrame } from "./internal/field-frame.js";
import { Button } from "./actions.js";
import { Sheet } from "./overlays.js";
import { Text } from "./primitives.js";
import { useHjmNativeTheme } from "./provider.js";
import { LucideGlyph } from "./internal/lucide-glyph.js";
import { warnUnreadValue } from "./internal/diagnostics.js";
import { isWebRenderer } from "./internal/web-a11y.js";
const clockTime = () => { const now = new Date(); return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`; };
// React Native Web reports no drag for a mouse, so a wheel there would turn without choosing.
const defaultSelectionStyle = isWebRenderer ? timePickerRecipe.defaults.selectionStyle : timePickerRecipe.defaults.nativeSelectionStyle;
export function TimePicker({ selectionStyle = defaultSelectionStyle, ref, readoutVisibility = "visible", ...given }) {
    const props = { ...given, value: readTimePickerValue(given.value), selectionStyle };
    if (props.value === null && given.value != null)
        warnUnreadValue("TimePicker", given.value);
    validateTimePicker(props);
    const { value, onValueChange, labels, disabled, readOnly, required = false, description, error, presentation = "field", layoutStyle, safeAreaInsets } = props;
    const { colors, environment } = useHjmNativeTheme();
    const [open, setOpen] = useState(false), [draft, setDraft] = useState(() => timePickerDraft(value));
    /** The draft as of the last scroll event, which a confirmation can read before that event's render. */
    const latest = useRef(draft);
    const update = (next) => { latest.current = next; setDraft(next); };
    const [motion] = useState(createTimePickerMotion);
    // A confirmation answered after a wait uses the handlers and rules of that moment, not of the press.
    const live = useRef(props);
    live.current = props;
    // Closing or removing the picker drops a confirmation that is still waiting.
    useEffect(() => () => motion.cancel(), [open, motion]);
    /** The time the columns stand on, once they do; null when there is nothing to confirm. */
    const whenSettled = (done) => motion.settle(settled => done(settled ? resolveTimePickerValue(latest.current, live.current) : null));
    useImperativeHandle(ref, () => ({ settle: () => new Promise(whenSettled) }));
    const triggerRef = useRef(null);
    const locked = !!(disabled || readOnly);
    const frame = useFieldControlFrame({ invalid: Boolean(error), inside: true });
    // Every value sent and not yet echoed: a fast wheel sends several before the first echo returns, and remembering only
    // the last one took the earlier echoes for outside changes (2026-12-22 Unairplane wheel QA).
    const emitted = useRef([]);
    const columns = { period: useRef(null), hour: useRef(null), minute: useRef(null) };
    const parts = timePickerParts(props);
    useLayoutEffect(() => {
        // Preserve an incomplete inline draft when the parent echoes its null validity value.
        const echo = emitted.current.indexOf(value);
        if (presentation === "inline" && echo >= 0) {
            emitted.current.splice(0, echo + 1);
            return;
        }
        emitted.current = [];
        // A time set from outside is not the one a waiting confirmation was pressed for. It ends both turns here, before
        // another scroll event: left to a later render, a row still passing by joined the new time (2026-12-23 Choose Window:
        // a 19:08 preset became 19:45), and a column whose value happened to match was never stopped.
        motion.cancel();
        const start = value === null && open && presentation === "field" && selectionStyle === "wheel" ? resolveTimePickerStart(readTimePickerValue(props.openAt) ?? clockTime(), props) : value;
        update(timePickerDraft(start));
        for (const part of parts)
            columns[part].current?.place();
    }, [value, open, presentation]);
    useEffect(() => { if (locked)
        setOpen(false); }, [locked]);
    const resolved = resolveTimePickerValue(draft, props);
    function select(part, next) {
        if (locked)
            return;
        const updated = selectTimePickerPart(latest.current, part, next, props);
        // A turning hour can report the row it stands on again under the other half. Sending that would wait for an echo that never comes.
        if (updated === latest.current && selectionStyle === "wheel")
            return;
        update(updated);
        const result = resolveTimePickerValue(updated, props);
        if (presentation === "inline") {
            emitted.current.push(result);
            onValueChange(result);
        }
    }
    const dimmed = { opacity: disabled ? fieldRecipe.disabledOpacity : 1 };
    function commit() {
        if (locked || !open)
            return;
        whenSettled(time => { if (time !== null) {
            live.current.onValueChange(time);
            setOpen(false);
        } });
    }
    const shown = value === null ? labels.placeholder : timePickerText(timePickerDraft(value), props);
    const confirm = _jsx(Button, { disabled: locked || resolved === null, onPress: commit, children: labels.confirm });
    const panel = _jsxs(View, { style: { gap: timePickerRecipe.sectionGap, direction: environment.direction }, children: [readoutVisibility === "hidden" ? null : _jsx(Text, { fontRole: "ui", accessibilityLiveRegion: "polite", accessibilityLabel: timePickerText(draft, props), style: { textAlign: "center", fontSize: timePickerRecipe.readoutSize, lineHeight: timePickerRecipe.readoutLineHeight, fontVariant: ["tabular-nums"], fontWeight: "500" }, children: timePickerText(draft, props) }), _jsx(View, { style: { flexDirection: "row", gap: timePickerRecipe.gap }, children: parts.map(part => _jsx(TimeColumn, { ref: columns[part], motion: motion, part: part, label: part === "period" ? props.dayPeriod.label : labels[part], draft: draft, latest: latest, options: props, locked: locked, onSelect: next => select(part, next) }, part)) })] });
    return _jsxs(View, { style: [{ gap: fieldRecipe.label.gap }, layoutStyle], children: [presentation === "inline" ? _jsx(View, { style: dimmed, children: panel }) : _jsxs(_Fragment, { children: [_jsxs(Pressable, { ref: triggerRef, accessibilityRole: "button", accessibilityLabel: `${labels.label}, ${shown}`, accessibilityState: { disabled: locked, expanded: open }, disabled: locked, onPress: () => setOpen(true), style: ({ pressed }) => ({ ...frame.style, gap: spacing.xs, opacity: disabled ? fieldRecipe.disabledOpacity : pressed ? opacityToken.pressed : 1 }), children: [_jsx(LucideGlyph, { icon: Clock, size: glyph[datePickerRecipe.sizes.medium.glyph], color: colors.textMuted }), _jsx(FieldInsideColumn, { label: labels.label, color: frame.labelColor, required: required, children: _jsx(Text, { fontRole: "ui", variant: fieldRecipe.inside.textVariant, style: { color: value === null ? colors.textSub : colors.textBody, fontVariant: ["tabular-nums"] }, children: shown }) }), frame.ring] }), _jsx(Sheet, { open: open, onOpenChange: setOpen, title: labels.label, closeLabel: labels.cancel, scrollable: true, returnFocusRef: triggerRef, footer: confirm, ...(safeAreaInsets ? { safeAreaInsets } : {}), children: panel })] }), _jsx(FieldMessage, { ...(error === undefined ? {} : { error }), ...(description === undefined ? {} : { supportText: description }) })] });
}
function TimeColumn({ ref, motion, part, label, draft, latest, options, locked, onSelect }) {
    const { colors, tokens, environment } = useHjmNativeTheme();
    const scroll = useRef(null);
    /** The last offset reported, for a wheel a finger stopped without dragging. */
    const offset = useRef(0);
    const caught = useRef(false);
    /**
     * A finger is dragging. Android can report the end of the previous glide into the next drag (it waits for three still
     * frames and a row under the finger keeps it from hearing the touch), and that end must not finish this turn.
     */
    const dragging = useRef(false);
    /**
     * What the finger on a row is doing. Rows refuse to give their touch up, so a drag of this column does not cancel the
     * press either: lifting within the press margin of the first row chose that row and turned the wheel back
     * (2026-12-24 Choose Window). A touch that turned the column chooses nothing by its lift.
     */
    const touch = useRef("none");
    /** The row a wheel stopped between rows was sent to. */
    const sent = useRef(null);
    /**
     * The row of the last animated scroll. Android neither stops that animation for a plain scrollTo nor reports a
     * momentum end for it, so it can still carry the wheel there after a time set from outside. Its last scroll event has
     * no other mark, so the row is kept until the next drag instead of being guessed finished.
     */
    const moving = useRef(null);
    /** The time was set from outside during a turn. What is left of that turn chooses nothing and ends on the new time. */
    const taken = useRef(false);
    const wheel = options.selectionStyle === "wheel";
    const items = timePickerItems(part, draft, options);
    const rowHeight = timePickerRecipe.rowHeight, height = rowHeight * timePickerRecipe.visibleRows;
    const chosen = resolveTimePickerPart(draft, part);
    const index = items.findIndex(item => item.value === chosen);
    const text = (value) => timePickerRowText(part, value, options);
    const spoken = (value) => part === "period" ? text(value) : `${text(value)} ${label}`;
    // Reads `latest`: a time set from outside is placed before the render that shows it, and its hours can be the other half's.
    const restRow = () => resolveTimePickerRestIndex(timePickerItems(part, latest.current, options), resolveTimePickerPart(latest.current, part));
    const reveal = () => {
        if (wheel) {
            scroll.current?.scrollTo({ y: restRow() * rowHeight, animated: false });
            return;
        }
        const value = resolveTimePickerPart(latest.current, part), row = timePickerItems(part, latest.current, options).findIndex(item => item.value === value);
        if (row >= 0)
            scroll.current?.scrollTo({ y: Math.max(0, row - 2) * rowHeight, animated: false });
    };
    const moveTo = (row) => {
        moving.current = environment.reducedMotion ? null : row;
        scroll.current?.scrollTo({ y: row * rowHeight, animated: !environment.reducedMotion });
    };
    function place() {
        // A second time from outside does not end what is left of the turn.
        taken.current = taken.current || motion.isTurning(part) || moving.current !== null;
        sent.current = null;
        caught.current = false;
        dragging.current = false;
        reveal();
        motion.rest(part);
    }
    useImperativeHandle(ref, () => ({ place }));
    useEffect(place, [wheel, options.minuteStep]);
    // A list keeps its chosen row in view. A wheel is already on the row it chose, and moving it would stop the glide.
    useEffect(() => { if (!wheel)
        reveal(); }, [index]);
    useEffect(() => {
        if (locked)
            reveal();
        // Locking or removing a turning wheel leaves no stop to wait for.
        return () => { sent.current = null; dragging.current = false; motion.cancel(); motion.rest(part); };
    }, [locked, wheel, motion]);
    function emit(target) {
        const item = items[target];
        if (locked || !item || item.disabled || (wheel && item.value === resolveTimePickerPart(latest.current, part)))
            return;
        onSelect(item.value);
    }
    function choose(target) {
        sent.current = null;
        taken.current = false;
        emit(target);
        if (wheel)
            moveTo(target);
        motion.rest(part);
    }
    /**
     * A turn ended. Between rows (a finger caught the glide, or the row became unavailable on the way) the wheel is sent to
     * the nearest one and still counts as turning until it reports standing there. Ends the glide reports on the way are
     * not that. Under reduced motion the move is immediate, and Android reports no end for it.
     */
    function settle(at) {
        if (dragging.current || !motion.isTurning(part))
            return;
        if (sent.current !== null && !isTimePickerRow(at, sent.current))
            return;
        sent.current = null;
        const target = resolveTimePickerWheelIndex(items, at);
        if (target !== null)
            emit(target);
        if (target !== null && !isTimePickerRow(at, target)) {
            moveTo(target);
            if (!environment.reducedMotion) {
                sent.current = target;
                return;
            }
        }
        motion.rest(part);
    }
    /** A finger that stopped a glide and lifted without dragging: no drag or momentum event has to follow. */
    function release() {
        if (taken.current) {
            reveal();
            return;
        }
        if (!caught.current) {
            // A finger down stops the scroll to a pressed row (UIKit), and that scroll counts as no turn, so the wheel stayed
            // between rows or on the old one while the time had changed (2027-01-02 Choose Window). Send it on its way again.
            if (!dragging.current && !motion.isTurning(part) && !isTimePickerRow(offset.current, restRow()))
                moveTo(restRow());
            return;
        }
        caught.current = false;
        sent.current = null;
        settle(offset.current);
    }
    return _jsxs(View, { style: { flex: 1, minWidth: 0, gap: tokens.spacing.xs }, children: [_jsx(Text, { variant: "label", tone: "muted", style: { textAlign: "center" }, children: label }), _jsxs(View, { accessible: wheel, ...(wheel ? {
                    accessibilityRole: "adjustable",
                    accessibilityLabel: label,
                    accessibilityValue: { text: chosen === null ? options.labels.placeholder : spoken(chosen) },
                    accessibilityState: { disabled: locked || items.every(item => item.disabled) },
                    accessibilityActions: [{ name: "increment" }, { name: "decrement" }],
                    onAccessibilityAction: (event) => {
                        if (locked || !["increment", "decrement"].includes(event.nativeEvent.actionName))
                            return;
                        const target = moveTimePickerWheelIndex(items, index, event.nativeEvent.actionName === "increment" ? 1 : -1);
                        if (target !== null)
                            choose(target);
                    },
                } : {}), style: { height }, children: [wheel && index >= 0 && _jsx(View, { pointerEvents: "none", style: { position: "absolute", top: (height - rowHeight) / 2, left: 0, right: 0, height: rowHeight, borderWidth: timePickerRecipe.selectionStroke, borderColor: colors.borderControl, borderRadius: tokens.radius[timePickerRecipe.radius], zIndex: 1 } }), _jsx(SheetScrollView, { gestureRole: "input", ref: scroll, onLayout: reveal, nestedScrollEnabled: true, keyboardShouldPersistTaps: "handled", style: { height, flexGrow: 0 }, onScrollBeginDrag: () => {
                            if (touch.current === "down")
                                touch.current = "turned";
                            if (!wheel)
                                return;
                            dragging.current = !locked;
                            taken.current = false;
                            moving.current = null;
                            caught.current = false;
                            sent.current = null;
                            if (!locked)
                                motion.turn(part);
                        }, ...(wheel ? {
                            snapToOffsets: items.flatMap((item, index) => item.disabled ? [] : [index * rowHeight]),
                            snapToStart: false, snapToEnd: false, bounces: false,
                            // A pull past the first or last row stays with the wheel. UIKit hands a drag that starts at the end of a scroller
                            // to the one around it (`transfersVerticalScrollingToParent`, on by default), and the sheet body moved instead
                            // (2026-12-23 Choose Window). React Native does not expose that switch, so 1pt keeps the outer rows off the end;
                            // its row snapping never lands below 0 or past the content, so the wheel still rests on the row. iOS only.
                            contentInset: { top: 1, bottom: 1 },
                            decelerationRate: environment.reducedMotion ? 0 : "fast",
                            scrollEnabled: !locked && items.some(item => !item.disabled),
                            showsVerticalScrollIndicator: false,
                            accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants",
                            // Touching a wheel again takes back a confirmation that was waiting for it to stop.
                            onTouchStart: (event) => {
                                motion.cancel();
                                // The first finger down means any earlier drag is over, also one the system took away without an end.
                                if (event.nativeEvent.touches.length <= 1)
                                    dragging.current = false;
                                caught.current = !dragging.current && motion.isTurning(part);
                            },
                            onTouchEnd: release,
                            // The time follows the row in the frame, during a glide too, so the readout never names one the wheel is not on.
                            onScroll: (event) => {
                                offset.current = event.nativeEvent.contentOffset.y;
                                if (taken.current && moving.current !== null && isTimePickerRow(offset.current, moving.current)
                                    && !isTimePickerRow(offset.current, restRow())) {
                                    reveal();
                                    return;
                                }
                                if (!motion.isTurning(part))
                                    return;
                                // Arriving is enough for a wheel sent to a row; UIKit need not report the end of so short a scroll.
                                if (sent.current !== null) {
                                    settle(offset.current);
                                    return;
                                }
                                const target = resolveTimePickerWheelIndex(items, event.nativeEvent.contentOffset.y);
                                if (target !== null)
                                    emit(target);
                            },
                            scrollEventThrottle: 16,
                            // Native snapping owns the glide and onMomentumScrollEnd ends it. Android reports that end after every drag; iOS
                            // skips it when nothing glides (`targetContentOffset` is iOS only).
                            // https://reactnative.dev/docs/scrollview#onscrollenddrag
                            onScrollEndDrag: (event) => {
                                dragging.current = false;
                                if (taken.current) {
                                    reveal();
                                    return;
                                }
                                const { velocity, contentOffset, targetContentOffset } = event.nativeEvent;
                                if (!targetContentOffset || !motion.isTurning(part))
                                    return;
                                const speed = velocity?.y ?? 0, landing = resolveTimePickerLanding(items, contentOffset.y, targetContentOffset.y, speed);
                                const row = resolveTimePickerWheelIndex(items, landing);
                                // Without motion there is no glide to wait for: the wheel is put on its landing row.
                                if (environment.reducedMotion && row !== null)
                                    choose(row);
                                else if (speed === 0 || Math.abs(landing - contentOffset.y) < 1)
                                    settle(contentOffset.y);
                            },
                            onMomentumScrollEnd: (event) => { if (taken.current)
                                reveal();
                            else
                                settle(event.nativeEvent.contentOffset.y); },
                        } : {}), children: _jsx(View, { onStartShouldSetResponder: () => true, onResponderTerminationRequest: () => false, onTouchStart: event => { if (event.nativeEvent.touches.length <= 1)
                                touch.current = "down"; }, 
                            // React Native settles the press before it reports the touch end, so the mark is still there for it. Clearing it
                            // here leaves the next press without a touch (VoiceOver) alone.
                            onTouchEnd: event => { if (event.nativeEvent.touches.length === 0)
                                touch.current = "none"; }, onTouchCancel: () => { touch.current = "none"; }, style: wheel ? { paddingVertical: (height - rowHeight) / 2 } : undefined, children: items.map((item, itemIndex) => _jsx(Pressable, { cancelable: false, accessibilityRole: "radio", accessibilityLabel: spoken(item.value), accessibilityState: { checked: chosen === item.value, disabled: locked || item.disabled }, disabled: locked || item.disabled, onPress: () => { if (!locked && !item.disabled && touch.current !== "turned")
                                    choose(itemIndex); }, 
                                // One mark for the chosen time in both styles: an outline and the heavier value, no fill and no trailing check.
                                // The wheel's centre frame is that outline, so its cells draw none (2026-12-10 Unairplane 이륙 시각 시트: a grey
                                // plate read as a grey selection band; the list kept one until 2026-12-23).
                                style: ({ pressed }) => ({ height: rowHeight, alignItems: "center", justifyContent: "center", borderRadius: tokens.radius[timePickerRecipe.radius], borderWidth: timePickerRecipe.selectionStroke, borderColor: !wheel && chosen === item.value ? colors.borderControl : "transparent", opacity: locked || item.disabled ? 0.4 : pressed ? opacityToken.pressed : 1 }), children: _jsx(Text, { fontRole: "ui", style: { color: chosen === item.value ? colors.text : colors.textBody, fontWeight: chosen === item.value ? "500" : "400", fontVariant: ["tabular-nums"] }, children: text(item.value) }) }, itemIndex)) }) })] })] });
}
//# sourceMappingURL=time-picker.js.map