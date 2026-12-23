"use client";
import { Clock } from "lucide";
import { datePickerRecipe } from "@hjmds/design-contracts/components/date-picker";
import { iconRecipe } from "@hjmds/design-contracts/recipes";
import { LucideGlyph } from "./internal/lucide-glyph.js";
import { useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type CSSProperties, type Ref, type RefObject } from "react";
import { timePickerDraft, timePickerItems, resolveTimePickerValue, resolveTimePickerWheelIndex, resolveTimePickerRestIndex, resolveTimePickerStart, validateTimePicker, timePickerRecipe, type TimePickerDraft, type TimePickerOptions, type TimePickerPart } from "@hjmds/design-contracts/components/time-picker";
import { Button } from "./actions.js";
import { Icon } from "./supplemental-display.js";
import { Popover } from "./popover.js";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import { useHjmTheme } from "./provider.js";

export type TimePickerProps = TimePickerOptions & Readonly<{ layoutStyle?: HjmCompositionStyleProp; className?: string }>;

/** Holds a turning wheel on its chosen row. */
type WheelHandle = Readonly<{ stop(): void }>;

const clockTime = () => { const now = new Date(); return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`; };

/** One draft and one confirmation for both columns. Inline mode delegates confirmation to its form. */
export function TimePicker(props: TimePickerProps) {
  validateTimePicker(props);
  const { value, onValueChange, labels, disabled, readOnly, description, error, presentation = "field", layoutStyle, className } = props;
  const [open, setOpen] = useState(false), [draft, setDraft] = useState(() => timePickerDraft(value));
  const locked = !!(disabled || readOnly);
  const firstRef = useRef<HTMLButtonElement>(null);
  /** The draft as of the last scroll event. A press can be handled before that event's render, and must not take an older row. */
  const latest = useRef(draft);
  const update = (next: TimePickerDraft) => { latest.current = next; setDraft(next); };
  const columnsRef = useRef<HTMLDivElement>(null);
  const hourWheel = useRef<WheelHandle>(null), minuteWheel = useRef<WheelHandle>(null);
  const stopWheels = () => { hourWheel.current?.stop(); minuteWheel.current?.stop(); };
  // Every value sent and not yet echoed: a fast wheel sends several before the first echo returns, and remembering only
  // the last one took the earlier echoes for outside changes (2026-12-22 Unairplane wheel QA).
  const emitted = useRef<(string | null)[]>([]);
  useEffect(() => {
    // Preserve an incomplete inline draft when the parent echoes its null validity value.
    const echo = emitted.current.indexOf(value);
    if (presentation === "inline" && echo >= 0) { emitted.current.splice(0, echo + 1); return; }
    emitted.current = [];
    const start = value === null && open && presentation === "field" && props.selectionStyle === "wheel" ? resolveTimePickerStart(clockTime(), props) : value;
    update(timePickerDraft(start));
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
    const current = resolveTimePickerValue(latest.current, props);
    if (locked || current === null) return;
    // The wheel stops on the time being sent, so it never rolls on to another row while the popover closes.
    stopWheels();
    onValueChange(current); setOpen(false);
  }
  useEffect(() => {
    if (props.selectionStyle !== "wheel") return;
    // An inline wheel's confirm button belongs to the enclosing form, so a turn stops on the chosen row as anything
    // outside the columns is pressed, and what the form then sends is the row left in the frame. Turning both columns at
    // once stays possible.
    const press = (event: PointerEvent) => { if (!columnsRef.current?.contains(event.target as Node)) stopWheels(); };
    document.addEventListener("pointerdown", press, true);
    return () => document.removeEventListener("pointerdown", press, true);
  }, [props.selectionStyle]);
  const panel = <div style={{ "--hjm-time-row": `${timePickerRecipe.rowHeight}px`, "--hjm-time-height": `${timePickerRecipe.rowHeight * timePickerRecipe.visibleRows}px`, "--hjm-time-summary": `${timePickerRecipe.readoutSize}px`, "--hjm-time-summary-line-height": `${timePickerRecipe.readoutLineHeight}px`, maxWidth: timePickerRecipe.panelWidth } as CSSProperties} className="hjm-time-picker__panel" role="group" aria-label={labels.label}>
    <div className="hjm-time-picker__readout" aria-live="polite" aria-atomic="true">{draft.hour ?? "--"}<span>:</span>{draft.minute ?? "--"}</div>
    <div ref={columnsRef} className="hjm-time-picker__columns">
      {(["hour", "minute"] as const).map(part => <TimeColumn key={part} ref={part === "hour" ? hourWheel : minuteWheel} part={part} draft={draft} latest={latest} options={props} locked={locked} firstRef={firstRef}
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

function TimeColumn({ ref, part, draft, latest, options, locked, firstRef, onSelect }: {
  ref: Ref<WheelHandle>; part: TimePickerPart; draft: TimePickerDraft; latest: Readonly<{ current: TimePickerDraft }>; options: TimePickerOptions; locked: boolean;
  firstRef: RefObject<HTMLButtonElement | null>; onSelect(value: string): void;
}) {
  const { environment } = useHjmTheme();
  const wheel = options.selectionStyle === "wheel";
  const listRef = useRef<HTMLDivElement>(null);
  const interacting = useRef(false);
  const emitted = useRef<string[]>([]);
  const items = timePickerItems(part, draft, options);
  const active = items.find(item => item.value === draft[part] && !item.disabled)?.value ?? items.find(item => !item.disabled)?.value;
  const index = items.findIndex(item => item.value === draft[part]);
  const rowHeight = timePickerRecipe.rowHeight;
  const label = options.labels[part];

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    // Our own scroll edits must not interrupt momentum when a controlled parent echoes the draft.
    const echo = draft[part] === null ? -1 : emitted.current.indexOf(draft[part]);
    if (wheel && echo >= 0) { emitted.current.splice(0, echo + 1); return; }
    emitted.current = [];
    interacting.current = false;
    list.scrollTop = wheel ? resolveTimePickerRestIndex(items, draft[part]) * rowHeight : Math.max(0, (index - 2) * rowHeight);
  }, [draft[part], wheel, locked, options.minuteStep]);

  function emit(index: number) {
    const item = items[index];
    if (!item || item.disabled || locked || (wheel && item.value === latest.current[part])) return;
    if (wheel) emitted.current.push(item.value);
    onSelect(item.value);
  }
  function choose(index: number) {
    interacting.current = false;
    emit(index);
    if (wheel) {
      const list = listRef.current;
      if (list?.contains(document.activeElement)) list.querySelectorAll<HTMLButtonElement>("button")[index]?.focus({ preventScroll: true });
      list?.scrollTo({ top: index * rowHeight, behavior: environment.reducedMotion ? "instant" : "smooth" });
    }
  }
  useImperativeHandle(ref, () => ({
    stop() {
      if (!wheel || !interacting.current) return;
      // Scroll events still on their way from the turn must not choose again.
      interacting.current = false;
      listRef.current?.scrollTo({ top: resolveTimePickerRestIndex(items, latest.current[part]) * rowHeight, behavior: "instant" });
    },
  }));
  useEffect(() => {
    const list = listRef.current;
    if (!wheel || !list) return;
    // scrollend includes CSS snapping and waits for touch/trackpad release; no timeout guesses.
    // https://developer.mozilla.org/en-US/docs/Web/API/Element/scrollend_event
    const finish = () => {
      if (!interacting.current || locked) return;
      interacting.current = false;
      const target = resolveTimePickerWheelIndex(items, list.scrollTop);
      if (target !== null) choose(target);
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
        onWheel={() => { if (wheel && !locked) interacting.current = true; }}
        onPointerDown={() => { if (wheel && !locked) interacting.current = true; }}
        onScroll={e => {
          if (!wheel || !interacting.current || locked) return;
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
            if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) return;
            e.preventDefault();
            const enabled = items.map((entry, index) => ({ ...entry, index })).filter(entry => !entry.disabled);
            const position = enabled.findIndex(entry => entry.value === item.value);
            const target = e.key === "Home" ? enabled[0] : e.key === "End" ? enabled.at(-1) : enabled[position + (e.key === "ArrowDown" ? 1 : -1)];
            if (target) {
              listRef.current?.querySelectorAll<HTMLButtonElement>("button")[target.index]?.focus({ preventScroll: wheel });
              choose(target.index);
            }
          }}>{item.value}</button>)}
      </div>
    </div>
  </div>;
}
