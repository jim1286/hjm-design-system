"use client";
import { Clock } from "lucide";
import { datePickerRecipe } from "@hjmds/design-contracts/components/date-picker";
import { iconRecipe } from "@hjmds/design-contracts/recipes";
import { LucideGlyph } from "./internal/lucide-glyph.js";
import { useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type CSSProperties, type Ref, type RefObject } from "react";
import { timePickerDraft, timePickerItems, resolveTimePickerValue, resolveTimePickerWheelIndex, resolveTimePickerRestIndex, resolveTimePickerStart, validateTimePicker, createTimePickerMotion, isTimePickerRow, timePickerRecipe, type TimePickerDraft, type TimePickerHandle, type TimePickerMotion, type TimePickerOptions, type TimePickerPart } from "@hjmds/design-contracts/components/time-picker";
import { Button } from "./actions.js";
import { Icon } from "./supplemental-display.js";
import { Popover } from "./popover.js";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import { useHjmTheme } from "./provider.js";

export type { TimePickerHandle } from "@hjmds/design-contracts/components/time-picker";

export type TimePickerProps = TimePickerOptions & Readonly<{ ref?: Ref<TimePickerHandle>; layoutStyle?: HjmCompositionStyleProp; className?: string }>;

const clockTime = () => { const now = new Date(); return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`; };

/** One draft and one confirmation for both columns. Inline mode delegates confirmation to its form. */
export function TimePicker({ ref, ...props }: TimePickerProps) {
  validateTimePicker(props);
  const { value, onValueChange, labels, disabled, readOnly, description, error, presentation = "field", layoutStyle, className } = props;
  const [open, setOpen] = useState(false), [draft, setDraft] = useState(() => timePickerDraft(value));
  const locked = !!(disabled || readOnly);
  const firstRef = useRef<HTMLButtonElement>(null);
  /** The draft as of the last scroll event, which a confirmation can read before that event's render. */
  const latest = useRef(draft);
  const update = (next: TimePickerDraft) => { latest.current = next; setDraft(next); };
  const [motion] = useState(createTimePickerMotion);
  // A confirmation answered after a wait uses the handlers and rules of that moment, not of the press.
  const live = useRef(props);
  live.current = props;
  // Closing or removing the picker drops a confirmation that is still waiting.
  useEffect(() => () => motion.cancel(), [open, motion]);
  /** The time both columns stand on, once they do; null when there is nothing to confirm. */
  const whenSettled = (done: (time: string | null) => void) => motion.settle(settled => done(settled ? resolveTimePickerValue(latest.current, live.current) : null));
  useImperativeHandle(ref, () => ({ settle: () => new Promise<string | null>(whenSettled) }));
  // Every value sent and not yet echoed: a fast wheel sends several before the first echo returns, and remembering only
  // the last one took the earlier echoes for outside changes (2026-12-22 Unairplane wheel QA).
  const emitted = useRef<(string | null)[]>([]);
  const columns = { hour: useRef<ColumnHandle>(null), minute: useRef<ColumnHandle>(null) };
  useLayoutEffect(() => {
    // Preserve an incomplete inline draft when the parent echoes its null validity value.
    const echo = emitted.current.indexOf(value);
    if (presentation === "inline" && echo >= 0) { emitted.current.splice(0, echo + 1); return; }
    emitted.current = [];
    // A time set from outside is not the one a waiting confirmation was pressed for. It ends both turns here, before
    // another scroll event: left to a later render, a row still passing by joined the new time (2026-12-23 Choose Window:
    // a 19:08 preset became 19:45), and a column whose value happened to match was never stopped.
    motion.cancel();
    const start = value === null && open && presentation === "field" && props.selectionStyle === "wheel" ? resolveTimePickerStart(clockTime(), props) : value;
    update(timePickerDraft(start));
    columns.hour.current?.place();
    columns.minute.current?.place();
  }, [value, open, presentation]);
  useEffect(() => { if (locked) setOpen(false); }, [locked]);
  const resolved = resolveTimePickerValue(draft, props);
  function select(part: TimePickerPart, next: string) {
    if (locked) return;
    const updated = { ...latest.current, [part]: next }; update(updated);
    const result = resolveTimePickerValue(updated, props);
    if (presentation === "inline") { emitted.current.push(result); onValueChange(result); }
  }
  function commit() {
    if (locked || !open) return;
    whenSettled(time => { if (time !== null) { live.current.onValueChange(time); setOpen(false); } });
  }
  const panel = <div style={{ "--hjm-time-row": `${timePickerRecipe.rowHeight}px`, "--hjm-time-height": `${timePickerRecipe.rowHeight * timePickerRecipe.visibleRows}px`, "--hjm-time-summary": `${timePickerRecipe.readoutSize}px`, "--hjm-time-summary-line-height": `${timePickerRecipe.readoutLineHeight}px`, maxWidth: timePickerRecipe.panelWidth } as CSSProperties} className="hjm-time-picker__panel" role="group" aria-label={labels.label}>
    <div className="hjm-time-picker__readout" aria-live="polite" aria-atomic="true">{draft.hour ?? "--"}<span>:</span>{draft.minute ?? "--"}</div>
    <div className="hjm-time-picker__columns">
      {(["hour", "minute"] as const).map(part => <TimeColumn key={part} ref={columns[part]} motion={motion} part={part} draft={draft} latest={latest} options={props} locked={locked} firstRef={firstRef}
        onSelect={next => select(part, next)} />)}
    </div>
    {presentation === "field" ? <Button disabled={locked || resolved === null} onClick={commit}>{labels.confirm}</Button> : null}
  </div>;
  return <div className={`hjm-time-picker ${className ?? ""}`} style={layoutStyle} data-disabled={disabled || undefined}>
    {presentation === "inline" ? panel : <><span className="hjm-time-picker__label">{labels.label}</span><Popover title={labels.label} closeLabel={labels.cancel} closeIcon={<Icon name="close" />} open={open} onOpenChange={setOpen} initialFocusRef={firstRef}
      trigger={<button type="button" className="hjm-time-picker__trigger" disabled={locked} aria-label={`${labels.label}, ${value ?? labels.placeholder}`} aria-invalid={!!error}><LucideGlyph node={Clock} size={iconRecipe.sizes[datePickerRecipe.sizes.medium.glyph]} /><span>{value ?? labels.placeholder}</span></button>}>{panel}</Popover></>}
    {description ? <span className="hjm-time-picker__description">{description}</span> : null}
    {error ? <span role="alert" className="hjm-time-picker__error">{error}</span> : null}
  </div>;
}

/** Puts the column on the draft's time, ending any turn. */
type ColumnHandle = Readonly<{ place(): void }>;

function TimeColumn({ ref, motion, part, draft, latest, options, locked, firstRef, onSelect }: {
  ref: Ref<ColumnHandle>; motion: TimePickerMotion; part: TimePickerPart; draft: TimePickerDraft; latest: Readonly<{ current: TimePickerDraft }>; options: TimePickerOptions; locked: boolean;
  firstRef: RefObject<HTMLButtonElement | null>; onSelect(value: string): void;
}) {
  const { environment } = useHjmTheme();
  const wheel = options.selectionStyle === "wheel";
  const listRef = useRef<HTMLDivElement>(null);
  const interacting = useRef(false);
  /**
   * The time was set from outside during a turn. What is left of that turn, trackpad inertia included, chooses nothing
   * and ends on the new time. It lasts until the user comes back to the wheel. A wheel event has no mark of a new
   * gesture, but one that reaches the list with the pointer elsewhere (on the preset) can only belong to the old one.
   */
  const taken = useRef(false);
  /** `place` or `finish` moved the list: the next scrollend reports that move, not the end of the user's turn. */
  const placed = useRef(false);
  /** A wheel event came after that move, so the old turn is still going. */
  const wheeled = useRef(false);
  const items = timePickerItems(part, draft, options);
  const active = items.find(item => item.value === draft[part] && !item.disabled)?.value ?? items.find(item => !item.disabled)?.value;
  const index = items.findIndex(item => item.value === draft[part]);
  const rowHeight = timePickerRecipe.rowHeight;
  const label = options.labels[part];

  // Reads `latest`: a time set from outside is placed before the render that shows it.
  const reveal = () => {
    const value = latest.current[part];
    const list = listRef.current;
    if (!list) return;
    const from = list.scrollTop;
    list.scrollTop = (wheel ? resolveTimePickerRestIndex(items, value) : Math.max(0, items.findIndex(item => item.value === value) - 2)) * rowHeight;
    placed.current = list.scrollTop !== from;
  };
  function place() {
    // A second time from outside does not end what is left of the turn.
    taken.current = taken.current || motion.isTurning(part);
    interacting.current = false;
    wheeled.current = false;
    reveal();
    motion.rest(part);
  }
  useImperativeHandle(ref, () => ({ place }));
  useLayoutEffect(place, [wheel, options.minuteStep]);
  // A list keeps its chosen row in view. A wheel is already on the row it chose, and moving it would stop the glide.
  useLayoutEffect(() => { if (!wheel) reveal(); }, [draft[part]]);
  useLayoutEffect(() => {
    if (locked) reveal();
    // Locking or removing a turning wheel leaves no stop to wait for.
    return () => { interacting.current = false; motion.cancel(); motion.rest(part); };
  }, [locked, wheel, motion]);

  function emit(index: number) {
    const item = items[index];
    if (!item || item.disabled || locked || (wheel && item.value === latest.current[part])) return;
    onSelect(item.value);
  }
  function focusRow(index: number) {
    const list = listRef.current;
    if (list?.contains(document.activeElement)) list.querySelectorAll<HTMLButtonElement>("button")[index]?.focus({ preventScroll: true });
  }
  function choose(index: number) {
    interacting.current = false;
    taken.current = false;
    emit(index);
    if (wheel) {
      focusRow(index);
      listRef.current?.scrollTo({ top: index * rowHeight, behavior: environment.reducedMotion ? "instant" : "smooth" });
    }
    motion.rest(part);
  }
  useEffect(() => {
    const list = listRef.current;
    if (!wheel || !list) return;
    // scrollend includes CSS snapping and waits for touch/trackpad release; no timeout guesses.
    // https://developer.mozilla.org/en-US/docs/Web/API/Element/scrollend_event
    const finish = () => {
      const going = placed.current && wheeled.current;
      placed.current = false;
      wheeled.current = false;
      if (taken.current || !motion.isTurning(part)) {
        // The next wheel event over the list is a new turn, unless the old one was still sending them.
        if (!going && list.matches(":hover")) taken.current = false;
        // The browser snaps an interrupted turn by the distance it had left, off the row the new time was put on, and
        // reports that after our own move (2026-12-23 Chromium: 660, then 662). So every end that is not a turn's puts
        // the wheel back, except under a turn that has just begun.
        if (!interacting.current) reveal();
        return;
      }
      const target = resolveTimePickerWheelIndex(items, list.scrollTop);
      // CSS snaps to an unavailable row too. The wheel goes on to the nearest available one and that scroll ends again.
      if (target !== null && !isTimePickerRow(list.scrollTop, target)) {
        list.scrollTo({ top: target * rowHeight, behavior: environment.reducedMotion ? "instant" : "smooth" });
        return;
      }
      interacting.current = false;
      if (target !== null) { emit(target); focusRow(target); }
      motion.rest(part);
    };
    list.addEventListener("scrollend", finish);
    return () => list.removeEventListener("scrollend", finish);
  });

  return <div className="hjm-time-picker__column">
    <div className="hjm-time-picker__caption">{label}</div>
    <div className="hjm-time-picker__viewport" data-wheel={wheel || undefined}>
      {/* The frame says "this is the time", so it waits until the column has one (an empty or off-grid value has none). */}
      {wheel && index >= 0 && <div aria-hidden="true" className="hjm-time-picker__center" />}
      <div ref={listRef} role="listbox" aria-label={label} aria-disabled={locked} className="hjm-time-picker__list" data-wheel={wheel || undefined}
        onWheel={() => { if (!wheel || locked) return; if (taken.current) wheeled.current = true; else interacting.current = true; }}
        // Touching a wheel again takes back a confirmation that was waiting for it to stop.
        onPointerEnter={() => { taken.current = false; }}
        onPointerDown={() => { motion.cancel(); taken.current = false; if (wheel && !locked) interacting.current = true; }}
        onScroll={e => {
          if (!wheel || !interacting.current || locked) return;
          // A browser without scrollend never reports the stop, so a confirmation there takes the row last passed.
          if ("onscrollend" in window) motion.turn(part);
          const target = resolveTimePickerWheelIndex(items, e.currentTarget.scrollTop);
          if (target !== null) emit(target);
        }}>
        {items.map((item, itemIndex) => <button key={item.value} ref={part === "hour" && item.value === active ? firstRef : undefined} type="button" role="option"
          aria-selected={draft[part] === item.value} aria-label={`${item.value} ${label}`} disabled={locked || item.disabled} tabIndex={item.value === active ? 0 : -1}
          onClick={() => choose(itemIndex)} onFocus={e => {
            if (wheel) return;
            const list = e.currentTarget.parentElement!; const row = e.currentTarget;
            if (row.offsetTop < list.scrollTop) list.scrollTop = row.offsetTop;
            else if (row.offsetTop + row.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = row.offsetTop + row.offsetHeight - list.clientHeight;
          }} onKeyDown={e => {
            // The browser's own page scroll would move the wheel's rows under the frame without choosing one.
            const page = wheel && (e.key === "PageDown" || e.key === "PageUp");
            if (!page && !["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) return;
            e.preventDefault();
            const enabled = items.map((entry, index) => ({ ...entry, index })).filter(entry => !entry.disabled);
            const position = enabled.findIndex(entry => entry.value === item.value);
            const target = page ? (e.key === "PageDown"
              ? enabled.find(entry => entry.index >= itemIndex + timePickerRecipe.visibleRows) ?? enabled.at(-1)
              : enabled.filter(entry => entry.index <= itemIndex - timePickerRecipe.visibleRows).at(-1) ?? enabled[0])
              : e.key === "Home" ? enabled[0] : e.key === "End" ? enabled.at(-1) : enabled[position + (e.key === "ArrowDown" ? 1 : -1)];
            if (target) {
              listRef.current?.querySelectorAll<HTMLButtonElement>("button")[target.index]?.focus({ preventScroll: wheel });
              choose(target.index);
            }
          }}>{item.value}</button>)}
      </div>
    </div>
  </div>;
}
