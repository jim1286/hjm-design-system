import { SheetScrollView } from "./internal/sheet-scroll-view.js";
import type { ComponentRef } from "react";
import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import Clock from "lucide-react-native/icons/clock";
import { Pressable, ScrollView, View, type NativeSyntheticEvent, type NativeScrollEvent } from "react-native";
import { timePickerDraft, timePickerItems, resolveTimePickerValue, resolveTimePickerWheelIndex, moveTimePickerWheelIndex, resolveTimePickerRestIndex, resolveTimePickerStart, validateTimePicker, timePickerRecipe, type TimePickerDraft, type TimePickerOptions, type TimePickerPart } from "@hjmds/design-contracts/components/time-picker";
import { fieldRecipe } from "@hjmds/design-contracts/recipes/base";
import { datePickerRecipe } from "@hjmds/design-contracts/components/date-picker";
import { glyph, opacity as opacityToken, spacing } from "@hjmds/design-contracts/foundations";
import { FieldLabel, FieldMessage, useFieldControlFrame } from "./internal/field-frame.js";
import { Button } from "./actions.js";
import { Sheet, type SheetProps } from "./overlays.js";
import { Text } from "./primitives.js";
import { useHjmNativeTheme } from "./provider.js";
import { LucideGlyph } from "./internal/lucide-glyph.js";
import { isWebRenderer } from "./internal/web-a11y.js";
import type { HjmCompositionStyleProp } from "./composition-style.js";

export type TimePickerProps = TimePickerOptions & Readonly<{ layoutStyle?: HjmCompositionStyleProp; safeAreaInsets?: SheetProps["safeAreaInsets"] }>;

/** Holds a turning wheel on its chosen row. */
type WheelHandle = Readonly<{ stop(): void }>;

const clockTime = () => { const now = new Date(); return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`; };
// React Native Web reports no drag for a mouse, so a wheel there would turn without choosing.
const defaultSelectionStyle = isWebRenderer ? timePickerRecipe.defaults.selectionStyle : timePickerRecipe.defaults.nativeSelectionStyle;

export function TimePicker({ selectionStyle = defaultSelectionStyle, ...given }: TimePickerProps) {
  const props = { ...given, selectionStyle };
  validateTimePicker(props);
  const { value, onValueChange, labels, disabled, readOnly, description, error, presentation = "field", layoutStyle, safeAreaInsets } = props;
  const { colors, environment } = useHjmNativeTheme();
  const [open, setOpen] = useState(false), [draft, setDraft] = useState(() => timePickerDraft(value));
  /** The draft as of the last scroll event. A press can be handled before that event's render, and must not take an older row. */
  const latest = useRef(draft);
  const update = (next: TimePickerDraft) => { latest.current = next; setDraft(next); };
  const hourWheel = useRef<WheelHandle>(null), minuteWheel = useRef<WheelHandle>(null);
  const triggerRef = useRef<ComponentRef<typeof View>>(null);
  const locked = !!(disabled || readOnly);
  const frame = useFieldControlFrame({ invalid: Boolean(error) });
  // Every value sent and not yet echoed: a fast wheel sends several before the first echo returns, and remembering only
  // the last one took the earlier echoes for outside changes (2026-12-22 Unairplane wheel QA).
  const emitted = useRef<(string | null)[]>([]);
  useEffect(() => {
    // Preserve an incomplete inline draft when the parent echoes its null validity value.
    const echo = emitted.current.indexOf(value);
    if (presentation === "inline" && echo >= 0) { emitted.current.splice(0, echo + 1); return; }
    emitted.current = [];
    const start = value === null && open && presentation === "field" && selectionStyle === "wheel" ? resolveTimePickerStart(clockTime(), props) : value;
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
  const dimmed = { opacity: disabled ? fieldRecipe.disabledOpacity : 1 };
  function commit() {
    const current = resolveTimePickerValue(latest.current, props);
    if (locked || current === null) return;
    // Stop the glide on the time being sent instead of predicting its end: iOS reports the target before or after row
    // snapping depending on the native delegate order, so a prediction could send a row the wheel then rolls past.
    hourWheel.current?.stop(); minuteWheel.current?.stop();
    onValueChange(current); setOpen(false);
  }
  const confirm = <Button disabled={locked || resolved === null} onPress={commit}>{labels.confirm}</Button>;
  const panel = <View style={{ gap: timePickerRecipe.sectionGap, direction: environment.direction }}>
    <Text fontRole="ui" accessibilityLiveRegion="polite" accessibilityLabel={`${draft.hour ?? "--"}:${draft.minute ?? "--"}`} style={{ textAlign: "center", fontSize: timePickerRecipe.readoutSize, lineHeight: timePickerRecipe.readoutLineHeight, fontVariant: ["tabular-nums"], fontWeight: "500" }}>{draft.hour ?? "--"}:{draft.minute ?? "--"}</Text>
    <View style={{ flexDirection: "row", gap: timePickerRecipe.gap }}>
      {(["hour", "minute"] as const).map(part => <TimeColumn key={part} ref={part === "hour" ? hourWheel : minuteWheel} part={part} label={labels[part]} draft={draft} latest={latest} options={props} locked={locked} onSelect={next => select(part, next)} />)}
    </View>
  </View>;
  return <View style={[{ gap: fieldRecipe.label.gap }, layoutStyle]}>
    {/* fieldRecipe.disabledScope: label and control fade; the description says why it is locked, so it does not. */}
    {presentation === "inline" ? <View style={dimmed}>{panel}</View> : <>
      <FieldLabel {...(disabled ? { disabledOpacity: fieldRecipe.disabledOpacity } : {})}>{labels.label}</FieldLabel>
      <Pressable ref={triggerRef} accessibilityRole="button" accessibilityLabel={`${labels.label}, ${value ?? labels.placeholder}`} accessibilityState={{ disabled: locked, expanded: open }} disabled={locked} onPress={() => setOpen(true)}
        style={({ pressed }) => ({ ...frame.style, gap: spacing.xs, opacity: disabled ? fieldRecipe.disabledOpacity : pressed ? opacityToken.pressed : 1 })}>
        {/* Same place, size and ink as DatePicker's calendar: without it the closed field read as one to type in. */}
        <LucideGlyph icon={Clock} size={glyph[datePickerRecipe.sizes.medium.glyph]} color={colors.textMuted} />
        <Text fontRole="ui" style={{ flex: 1, minWidth: 0, color: value === null ? colors.textMuted : colors.textBody, fontVariant: ["tabular-nums"] }}>{value ?? labels.placeholder}</Text>
        {frame.ring}
      </Pressable>
      <Sheet open={open} onOpenChange={setOpen} title={labels.label} closeLabel={labels.cancel} scrollable returnFocusRef={triggerRef} footer={confirm} {...(safeAreaInsets ? { safeAreaInsets } : {})}>{panel}</Sheet>
    </>}
    <FieldMessage {...(error === undefined ? {} : { error })} {...(description === undefined ? {} : { supportText: description })} />
  </View>;
}

function TimeColumn({ ref, part, label, draft, latest, options, locked, onSelect }: {
  ref: Ref<WheelHandle>; part: TimePickerPart; label: string; draft: TimePickerDraft; latest: Readonly<{ current: TimePickerDraft }>; options: TimePickerOptions; locked: boolean; onSelect(value: string): void;
}) {
  const { colors, tokens, environment } = useHjmNativeTheme();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const interacting = useRef(false);
  const emitted = useRef<string[]>([]);
  const wheel = options.selectionStyle === "wheel";
  const items = timePickerItems(part, draft, options);
  const rowHeight = timePickerRecipe.rowHeight, height = rowHeight * timePickerRecipe.visibleRows;
  const index = items.findIndex(item => item.value === draft[part]);
  const reveal = () => { if (index >= 0 || wheel) scroll.current?.scrollTo({ y: (wheel ? resolveTimePickerRestIndex(items, draft[part]) : Math.max(0, index - 2)) * rowHeight, animated: false }); };
  useEffect(() => {
    // Parent echoes of scroll edits must not stop native deceleration.
    const echo = draft[part] === null ? -1 : emitted.current.indexOf(draft[part]);
    if (wheel && echo >= 0) { emitted.current.splice(0, echo + 1); return; }
    emitted.current = [];
    interacting.current = false;
    reveal();
  }, [index, wheel, locked, options.minuteStep]);
  function emit(target: number) {
    const item = items[target];
    if (locked || !item || item.disabled || (wheel && item.value === latest.current[part])) return;
    if (wheel) emitted.current.push(item.value);
    onSelect(item.value);
  }
  function choose(target: number) {
    interacting.current = false;
    emit(target);
    if (wheel) scroll.current?.scrollTo({ y: target * rowHeight, animated: !environment.reducedMotion });
  }
  function settle(offset: number) {
    if (!interacting.current || locked) return;
    const target = resolveTimePickerWheelIndex(items, offset);
    interacting.current = false;
    if (target !== null) choose(target);
  }
  useImperativeHandle(ref, () => ({
    stop() {
      if (!interacting.current) return;
      // Scroll events still on their way from the glide must not choose again.
      interacting.current = false;
      scroll.current?.scrollTo({ y: resolveTimePickerRestIndex(items, latest.current[part]) * rowHeight, animated: false });
    },
  }));
  return <View style={{ flex: 1, minWidth: 0, gap: tokens.spacing.xs }}>
    <Text variant="label" tone="muted" style={{ textAlign: "center" }}>{label}</Text>
    <View accessible={wheel} {...(wheel ? {
      accessibilityRole: "adjustable" as const,
      accessibilityLabel: label,
      accessibilityValue: { text: draft[part] === null ? options.labels.placeholder : `${draft[part]} ${label}` },
      accessibilityState: { disabled: locked || items.every(item => item.disabled) },
      accessibilityActions: [{ name: "increment" as const }, { name: "decrement" as const }],
      onAccessibilityAction: (event: { nativeEvent: { actionName: string } }) => {
        if (locked || !["increment", "decrement"].includes(event.nativeEvent.actionName)) return;
        const target = moveTimePickerWheelIndex(items, index, event.nativeEvent.actionName === "increment" ? 1 : -1);
        if (target !== null) choose(target);
      },
    } : {})} style={{ height }}>
    {/* The frame says "this is the time", so it waits until the column has one (an empty or off-grid value has none). */}
    {wheel && index >= 0 && <View pointerEvents="none" style={{ position: "absolute", top: (height - rowHeight) / 2, left: 0, right: 0, height: rowHeight, borderWidth: timePickerRecipe.selectionStroke, borderColor: colors.borderControl, borderRadius: tokens.radius[timePickerRecipe.radius], zIndex: 1 }} />}
    <SheetScrollView gestureRole="input" ref={scroll} onLayout={reveal} nestedScrollEnabled keyboardShouldPersistTaps="handled" style={{ height, flexGrow: 0 }}
      {...(wheel ? {
        contentContainerStyle: { paddingVertical: (height - rowHeight) / 2 },
        snapToOffsets: items.flatMap((item, index) => item.disabled ? [] : [index * rowHeight]),
        snapToStart: false, snapToEnd: false, bounces: false,
        decelerationRate: environment.reducedMotion ? 0 : "fast" as const,
        scrollEnabled: !locked && items.some(item => !item.disabled),
        showsVerticalScrollIndicator: false,
        accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants" as const,
        onScrollBeginDrag: () => { if (!locked) interacting.current = true; },
        // The time follows the row in the frame, during a glide too, so the readout never names one the wheel is not on.
        onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => {
          if (!interacting.current || locked) return;
          const target = resolveTimePickerWheelIndex(items, event.nativeEvent.contentOffset.y);
          if (target !== null) emit(target);
        },
        scrollEventThrottle: 16,
        // Zero velocity ends a drag without momentum. Otherwise native snapping owns the glide.
        // https://reactnative.dev/docs/scrollview#onscrollenddrag
        onScrollEndDrag: (event: NativeSyntheticEvent<NativeScrollEvent>) => {
          const { velocity, contentOffset } = event.nativeEvent;
          if (velocity?.y === 0) settle(contentOffset.y);
        },
        onMomentumScrollEnd: (event: NativeSyntheticEvent<NativeScrollEvent>) => settle(event.nativeEvent.contentOffset.y),
      } : {})}>
      {items.map((item, itemIndex) => <Pressable key={item.value} accessibilityRole="radio" accessibilityLabel={`${item.value} ${label}`} accessibilityState={{ checked: draft[part] === item.value, disabled: locked || item.disabled }} disabled={locked || item.disabled}
        onPress={() => { if (!locked && !item.disabled) choose(itemIndex); }}
        // One mark for the chosen time in both styles: an outline and the heavier value, no fill and no trailing check.
        // The wheel's centre frame is that outline, so its cells draw none (2026-12-10 Unairplane 이륙 시각 시트: a grey
        // plate read as a grey selection band; the list kept one until 2026-12-23).
        style={({ pressed }) => ({ height: rowHeight, alignItems: "center", justifyContent: "center", borderRadius: tokens.radius[timePickerRecipe.radius], borderWidth: timePickerRecipe.selectionStroke, borderColor: !wheel && draft[part] === item.value ? colors.borderControl : "transparent", opacity: locked || item.disabled ? 0.4 : pressed ? opacityToken.pressed : 1 })}>
        <Text fontRole="ui" style={{ color: draft[part] === item.value ? colors.text : colors.textBody, fontWeight: draft[part] === item.value ? "500" : "400", fontVariant: ["tabular-nums"] }}>{item.value}</Text>
      </Pressable>)}
    </SheetScrollView>
    </View>
  </View>;
}
