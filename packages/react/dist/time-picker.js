"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { isBrowserChord } from "./internal/key-chord.js";
import { Clock } from "lucide";
import { datePickerRecipe } from "@hjmds/design-contracts/components/date-picker";
import { iconRecipe } from "@hjmds/design-contracts/recipes";
import { LucideGlyph } from "./internal/lucide-glyph.js";
import { useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from "react";
import { timePickerDraft, timePickerItems, timePickerParts, timePickerRowText, timePickerText, resolveTimePickerPart, selectTimePickerPart, resolveTimePickerValue, resolveTimePickerWheelIndex, resolveTimePickerRestIndex, resolveTimePickerStart, readTimePickerValue, validateTimePicker, createTimePickerMotion, isTimePickerRow, timePickerRecipe } from "@hjmds/design-contracts/components/time-picker";
import { Button } from "./actions.js";
import { Icon } from "./supplemental-display.js";
import { Popover } from "./popover.js";
import { useHjmTheme } from "./provider.js";
const clockTime = () => { const now = new Date(); return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`; };
/** One draft and one confirmation for every column. Inline mode delegates confirmation to its form. */
export function TimePicker({ ref, ...given }) {
    const props = { ...given, value: readTimePickerValue(given.value) };
    validateTimePicker(props);
    const { value, onValueChange, labels, disabled, readOnly, required = false, description, error, presentation = "field", layoutStyle, className } = props;
    const [open, setOpen] = useState(false), [draft, setDraft] = useState(() => timePickerDraft(value));
    const locked = !!(disabled || readOnly);
    const firstRef = useRef(null);
    /** The draft as of the last scroll event, which a confirmation can read before that event's render. */
    const latest = useRef(draft);
    const update = (next) => { latest.current = next; setDraft(next); };
    const [motion] = useState(createTimePickerMotion);
    // A confirmation answered after a wait uses the handlers and rules of that moment, not of the press.
    const live = useRef(props);
    live.current = props;
    // Closing or removing the picker drops a confirmation that is still waiting.
    useEffect(() => () => motion.cancel(), [open, motion]);
    const columns = { period: useRef(null), hour: useRef(null), minute: useRef(null) };
    const parts = timePickerParts(props);
    function place() {
        for (const part of parts)
            columns[part].current?.place();
    }
    /** The time the columns stand on, once they do; null when there is nothing to confirm. */
    const whenSettled = (done) => motion.settle(settled => {
        const time = settled ? resolveTimePickerValue(latest.current, live.current) : null;
        // Chromium also reports scrollend between two events of one turn, whenever a step lands on a row. The confirmation is
        // answered there, and the rest of that turn must not move the time it was given (2026-12-23: 14:42 saved, 14:51 shown).
        if (time !== null)
            place();
        done(time);
    });
    useImperativeHandle(ref, () => ({ settle: () => new Promise(whenSettled) }));
    // Every value sent and not yet echoed: a fast wheel sends several before the first echo returns, and remembering only
    // the last one took the earlier echoes for outside changes (2026-12-22 Unairplane wheel QA).
    const emitted = useRef([]);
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
        const start = value === null && open && presentation === "field" && props.selectionStyle === "wheel" ? resolveTimePickerStart(readTimePickerValue(props.openAt) ?? clockTime(), props) : value;
        update(timePickerDraft(start));
        place();
    }, [value, open, presentation]);
    useEffect(() => { if (locked)
        setOpen(false); }, [locked]);
    const resolved = resolveTimePickerValue(draft, props);
    function select(part, next) {
        if (locked)
            return;
        const updated = selectTimePickerPart(latest.current, part, next, props);
        // A turning hour can report the row it stands on again under the other half. Sending that would wait for an echo that never comes.
        if (updated === latest.current && props.selectionStyle === "wheel")
            return;
        update(updated);
        const result = resolveTimePickerValue(updated, props);
        if (presentation === "inline") {
            emitted.current.push(result);
            onValueChange(result);
        }
    }
    function commit() {
        if (locked || !open)
            return;
        whenSettled(time => { if (time !== null) {
            live.current.onValueChange(time);
            setOpen(false);
        } });
    }
    const shown = value === null ? labels.placeholder : timePickerText(timePickerDraft(value), props);
    const panel = _jsxs("div", { style: { "--hjm-time-row": `${timePickerRecipe.rowHeight}px`, "--hjm-time-height": `${timePickerRecipe.rowHeight * timePickerRecipe.visibleRows}px`, "--hjm-time-summary": `${timePickerRecipe.readoutSize}px`, "--hjm-time-summary-line-height": `${timePickerRecipe.readoutLineHeight}px`, maxWidth: timePickerRecipe.panelWidth }, className: "hjm-time-picker__panel", role: "group", "aria-label": labels.label, children: [_jsxs("div", { className: "hjm-time-picker__readout", "aria-live": "polite", "aria-atomic": "true", children: [timePickerText(draft, props).split(":")[0], _jsx("span", { children: ":" }), draft.minute ?? "--"] }), _jsx("div", { className: "hjm-time-picker__columns", children: parts.map(part => _jsx(TimeColumn, { ref: columns[part], motion: motion, part: part, draft: draft, latest: latest, options: props, locked: locked, firstRef: part === parts[0] ? firstRef : undefined, onSelect: next => select(part, next) }, part)) }), presentation === "field" ? _jsx(Button, { disabled: locked || resolved === null, onClick: commit, children: labels.confirm }) : null] });
    return _jsxs("div", { className: `hjm-time-picker ${className ?? ""}`, style: layoutStyle, "data-disabled": disabled || undefined, children: [presentation === "inline" ? panel : _jsxs(_Fragment, { children: [_jsxs("span", { className: "hjm-time-picker__label", children: [labels.label, required ? _jsx("span", { "aria-hidden": "true", children: " *" }) : null] }), _jsx(Popover, { title: labels.label, closeLabel: labels.cancel, closeIcon: _jsx(Icon, { name: "close" }), open: open, onOpenChange: setOpen, initialFocusRef: firstRef, trigger: _jsxs("button", { type: "button", className: "hjm-time-picker__trigger", disabled: locked, "aria-label": `${labels.label}, ${shown}`, "aria-invalid": !!error, children: [_jsx(LucideGlyph, { node: Clock, size: iconRecipe.sizes[datePickerRecipe.sizes.medium.glyph] }), _jsx("span", { "data-placeholder": value === null || undefined, children: shown })] }), children: panel })] }), description ? _jsx("span", { className: "hjm-time-picker__description", children: description }) : null, error ? _jsx("span", { role: "alert", className: "hjm-time-picker__error", children: error }) : null] });
}
/**
 * Wheel events closer together than this belong to one turn. An event carries no mark of a new gesture, and neither
 * scrollend nor :hover says the input has ended: trackpad inertia goes on after both. Inertia comes every frame, and its
 * longest pause is the 100ms Chromium allows between the fingers leaving and momentum beginning
 * (`max_time_between_phase_ended_and_momentum_phase_began_`, mouse_wheel_phase_handler.h). A loaded machine stretched one
 * stream to 193ms (2026-12-23), and a turn begun 300ms after a preset must count, so the line is between the two.
 * Compare `timeStamp`, which is the input's own time, not when a busy page got to it. Events merged while the page is
 * blocked carry the last one's time, so only a block this long can split a turn.
 */
const WHEEL_TURN_GAP = 250;
function TimeColumn({ ref, motion, part, draft, latest, options, locked, firstRef, onSelect }) {
    const { environment } = useHjmTheme();
    const wheel = options.selectionStyle === "wheel";
    const listRef = useRef(null);
    const interacting = useRef(false);
    /**
     * The time was set from outside or confirmed. Until a new turn begins (a press, a key or a wheel event after `WHEEL_TURN_GAP`),
     * what is left of the old one, trackpad inertia included, chooses nothing and the wheel stays on that time.
     */
    const taken = useRef(false);
    const lastWheel = useRef(-Infinity);
    const holding = useRef(undefined);
    const items = timePickerItems(part, draft, options);
    const chosen = resolveTimePickerPart(draft, part);
    const active = items.find(item => item.value === chosen && !item.disabled)?.value ?? items.find(item => !item.disabled)?.value;
    const index = items.findIndex(item => item.value === chosen);
    const rowHeight = timePickerRecipe.rowHeight;
    const text = (value) => timePickerRowText(part, value, options);
    const label = part === "period" ? options.dayPeriod.label : options.labels[part];
    // Reads `latest`: a time set from outside is placed before the render that shows it, and its hours can be the other half's.
    const reveal = () => {
        const value = resolveTimePickerPart(latest.current, part), items = timePickerItems(part, latest.current, options);
        const list = listRef.current;
        if (!list)
            return;
        list.scrollTop = (wheel ? resolveTimePickerRestIndex(items, value) : Math.max(0, items.findIndex(item => item.value === value) - 2)) * rowHeight;
    };
    function release() {
        clearTimeout(holding.current);
        listRef.current?.style.removeProperty("overflow-y");
    }
    /**
     * Keeps the old turn from drawing. Chromium lets no wheel event after a turn's first be cancelled, and putting the row
     * back on each scroll event still showed every other frame off it. The hold ends with `WHEEL_TURN_GAP`, before any
     * event that could be a new turn, so that one scrolls by itself. It only stops the movement; `onWheel` decides.
     */
    function hold() {
        const left = lastWheel.current + WHEEL_TURN_GAP - performance.now();
        release();
        if (left <= 0)
            return;
        listRef.current?.style.setProperty("overflow-y", "hidden");
        holding.current = setTimeout(release, left);
    }
    useEffect(() => release, []);
    /** The user's own turn or choice takes over. */
    function yieldToUser() {
        taken.current = false;
        release();
    }
    function place() {
        taken.current = true;
        interacting.current = false;
        if (wheel)
            hold();
        reveal();
        motion.rest(part);
    }
    useImperativeHandle(ref, () => ({ place }));
    useLayoutEffect(place, [wheel, options.minuteStep]);
    // A list keeps its chosen row in view. A wheel is already on the row it chose, and moving it would stop the glide.
    useLayoutEffect(() => { if (!wheel)
        reveal(); }, [chosen]);
    useLayoutEffect(() => {
        if (locked)
            reveal();
        // Locking or removing a turning wheel leaves no stop to wait for.
        return () => { interacting.current = false; motion.cancel(); motion.rest(part); };
    }, [locked, wheel, motion]);
    function emit(index) {
        const item = items[index];
        if (!item || item.disabled || locked || (wheel && item.value === resolveTimePickerPart(latest.current, part)))
            return;
        onSelect(item.value);
    }
    function focusRow(index) {
        const list = listRef.current;
        if (list?.contains(document.activeElement))
            list.querySelectorAll("button")[index]?.focus({ preventScroll: true });
    }
    function choose(index) {
        interacting.current = false;
        yieldToUser();
        emit(index);
        if (wheel) {
            focusRow(index);
            listRef.current?.scrollTo({ top: index * rowHeight, behavior: environment.reducedMotion ? "instant" : "smooth" });
        }
        motion.rest(part);
    }
    useEffect(() => {
        const list = listRef.current;
        if (!wheel || !list)
            return;
        // scrollend includes CSS snapping and waits for touch/trackpad release; no timeout guesses.
        // https://developer.mozilla.org/en-US/docs/Web/API/Element/scrollend_event
        const finish = () => {
            if (!motion.isTurning(part)) {
                // The browser snaps an interrupted turn by the distance it had left, off the row the new time was put on, and
                // reports that after our own move (2026-12-23 Chromium: 660, then 662). So every end that is not a turn's puts
                // the wheel back, except under a turn that has just begun.
                if (!interacting.current)
                    reveal();
                return;
            }
            const target = resolveTimePickerWheelIndex(items, list.scrollTop);
            // CSS snaps to an unavailable row too. The wheel goes on to the nearest available one and that scroll ends again.
            if (target !== null && !isTimePickerRow(list.scrollTop, target)) {
                list.scrollTo({ top: target * rowHeight, behavior: environment.reducedMotion ? "instant" : "smooth" });
                return;
            }
            interacting.current = false;
            if (target !== null) {
                emit(target);
                focusRow(target);
            }
            motion.rest(part);
        };
        list.addEventListener("scrollend", finish);
        return () => list.removeEventListener("scrollend", finish);
    });
    return _jsxs("div", { className: "hjm-time-picker__column", children: [_jsx("div", { className: "hjm-time-picker__caption", children: label }), _jsxs("div", { className: "hjm-time-picker__viewport", "data-wheel": wheel || undefined, children: [wheel && index >= 0 && _jsx("div", { "aria-hidden": "true", className: "hjm-time-picker__center" }), _jsx("div", { ref: listRef, role: "listbox", "aria-label": label, "aria-disabled": locked, className: "hjm-time-picker__list", "data-wheel": wheel || undefined, onWheel: e => {
                            const goesOn = e.timeStamp - lastWheel.current < WHEEL_TURN_GAP;
                            lastWheel.current = e.timeStamp;
                            if (!wheel || locked)
                                return;
                            if (taken.current && goesOn) {
                                hold();
                                return;
                            }
                            yieldToUser();
                            interacting.current = true;
                        }, 
                        // Touching a wheel again takes back a confirmation that was waiting for it to stop.
                        onPointerDown: () => { motion.cancel(); yieldToUser(); if (wheel && !locked)
                            interacting.current = true; }, onScroll: e => {
                            if (!wheel || locked)
                                return;
                            // What `hold` does not stop: a touch fling, and the movement already under way.
                            if (taken.current) {
                                reveal();
                                return;
                            }
                            if (!interacting.current)
                                return;
                            // A browser without scrollend never reports the stop, so a confirmation there takes the row last passed.
                            if ("onscrollend" in window)
                                motion.turn(part);
                            const target = resolveTimePickerWheelIndex(items, e.currentTarget.scrollTop);
                            if (target !== null)
                                emit(target);
                        }, children: items.map((item, itemIndex) => _jsx("button", { ref: item.value === active ? firstRef : undefined, type: "button", role: "option", "aria-selected": chosen === item.value, "aria-label": part === "period" ? text(item.value) : `${text(item.value)} ${label}`, disabled: locked || item.disabled, tabIndex: item.value === active ? 0 : -1, onClick: () => choose(itemIndex), onFocus: e => {
                                if (wheel)
                                    return;
                                const list = e.currentTarget.parentElement;
                                const row = e.currentTarget;
                                if (row.offsetTop < list.scrollTop)
                                    list.scrollTop = row.offsetTop;
                                else if (row.offsetTop + row.offsetHeight > list.scrollTop + list.clientHeight)
                                    list.scrollTop = row.offsetTop + row.offsetHeight - list.clientHeight;
                            }, onKeyDown: e => {
                                // The browser's own page scroll would move the wheel's rows under the frame without choosing one.
                                const page = wheel && (e.key === "PageDown" || e.key === "PageUp");
                                if (isBrowserChord(e) || !page && !["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key))
                                    return;
                                e.preventDefault();
                                const enabled = items.map((entry, index) => ({ ...entry, index })).filter(entry => !entry.disabled);
                                const position = enabled.findIndex(entry => entry.value === item.value);
                                const target = page ? (e.key === "PageDown"
                                    ? enabled.find(entry => entry.index >= itemIndex + timePickerRecipe.visibleRows) ?? enabled.at(-1)
                                    : enabled.filter(entry => entry.index <= itemIndex - timePickerRecipe.visibleRows).at(-1) ?? enabled[0])
                                    : e.key === "Home" ? enabled[0] : e.key === "End" ? enabled.at(-1) : enabled[position + (e.key === "ArrowDown" ? 1 : -1)];
                                if (target) {
                                    listRef.current?.querySelectorAll("button")[target.index]?.focus({ preventScroll: wheel });
                                    choose(target.index);
                                }
                            }, children: text(item.value) }, itemIndex)) })] })] });
}
//# sourceMappingURL=time-picker.js.map