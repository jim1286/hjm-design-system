import type { ComponentRef } from "react";
import {
  type CalendarMonthChangeReason,
  type ComposeCalendarAccessibleName,
  type ResolvedCalendarDateCell,
} from "@hjmds/design-contracts/components/calendar";
import {
  datePickerRecipe,
  readDatePickerDescriptor,
  isDatePickerMonthOwned,
  resolveDatePickerMonthActions,
  resolveDatePickerMonthPage,
  resolveDatePickerOpeningMonth,
  resolveDatePickerTriggerText,
  validateDatePickerDescriptor,
  type DatePickerDescriptor,
  type DatePickerMonthLabel,
  type DatePickerMonthNavigationLabels,
  type DatePickerOpenChangeReason,
  type DatePickerSize,
} from "@hjmds/design-contracts/components/date-picker";
import { fieldRecipe } from "@hjmds/design-contracts/recipes/base";
import { iconButtonRecipe } from "@hjmds/design-contracts/recipes";
import { visibleControlHeight } from "@hjmds/design-contracts/components/design-system-provider";
import { glyph, opacity as opacityToken, spacing } from "@hjmds/design-contracts/foundations";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { AccessibilityInfo, findNodeHandle, Pressable, View } from "react-native";

import { IconButton } from "./actions.js";
import { Calendar } from "./calendar.js";
import CalendarIcon from "lucide-react-native/icons/calendar";
import X from "lucide-react-native/icons/x";
import { warnUnreadValue } from "./internal/diagnostics.js";
import { fieldActionOverhang, FieldInsideColumn, FieldMessage, useFieldControlFrame } from "./internal/field-frame.js";
import { LucideGlyph } from "./internal/lucide-glyph.js";
import { Sheet, type SheetProps } from "./overlays.js";
import { Text } from "./primitives.js";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import { useHjmNativeTheme } from "./provider.js";

/**
 * The date as it is drawn: a number stays with the Korean unit after it, day or month, which iOS otherwise breaks between
 * in a narrow field, as it may between any digit and Hangul. Told by the script: the renderer spells no Korean of its own.
 * U+2060 is only drawn; what a reader says has none.
 */
const unbrokenDate = (text: string): string => text.replace(/(\d)(?=\p{Script=Hangul})/gu, "$1\u2060");

/**
 * The picker's sheet in DatePicker's own reasons, which Web uses too: its close button there also reports `trigger`.
 * A swipe has no Web counterpart and cancels like a press outside.
 */
function datePickerDismissReason(reason: Parameters<NonNullable<SheetProps["onOpenChange"]>>[1]["reason"]): DatePickerOpenChangeReason {
  switch (reason) {
    case "back":
    case "escape":
      return "escape";
    case "outside":
    case "swipe":
      return "outside";
    case "close-action":
    case "trigger":
      return "trigger";
    case "programmatic":
      return "programmatic";
  }
}

export type DatePickerMonthAction = Readonly<{ month: string; label: string }>;

export type DatePickerProps<Content = unknown> = Readonly<{
  descriptor: DatePickerDescriptor<Content>;
  /** The visible month's heading, or a function of the "YYYY-MM" month (required when the grid builds any month). */
  monthLabel: DatePickerMonthLabel;
  composeAccessibleName: ComposeCalendarAccessibleName<Content>;
  /** Paging of a controlled `focusedMonth` or a static page. A month-building grid pages itself and rejects these. */
  previousMonth?: DatePickerMonthAction;
  nextMonth?: DatePickerMonthAction;
  /** Names of the paging buttons when the picker pages itself; by default each is named by the month it opens. */
  monthNavigationLabels?: DatePickerMonthNavigationLabels;
  clearLabel: string;
  /** `false` leaves the ✕ out of a field that always holds a date (default `true`). Choosing another day still changes it. */
  clearable?: boolean;
  closeLabel: string;
  size?: DatePickerSize;
  /** Marks the visible label with *, as the other fields do. The product decides and checks what a form needs. */
  required?: boolean;
  description?: string;
  error?: string;
  renderCellContent?: (cell: ResolvedCalendarDateCell<Content>) => ReactNode;
  /**
   * Forwarded to the picker's Sheet. Without it the calendar's last row sat under
   * the Android navigation bar and the call site had no way to fix it
   * (2026-09-30 audit). Defaults to the HjmNativeProvider insets like Sheet.
   */
  safeAreaInsets?: SheetProps["safeAreaInsets"];
  /** Canonical layout-only placement. Controlled visual keys are excluded. */
  layoutStyle?: HjmCompositionStyleProp;
}>;

/** Native single-date trigger backed by the canonical Sheet overlay. */

// UI control labels keep the ui font even when their metric variant is body; content still uses reading.
export function DatePicker<Content>({
  descriptor: given,
  monthLabel,
  composeAccessibleName,
  previousMonth,
  nextMonth,
  monthNavigationLabels,
  clearLabel,
  clearable = true,
  closeLabel,
  size = "medium",
  required = false,
  description,
  error,
  renderCellContent,
  safeAreaInsets,
  layoutStyle,
}: DatePickerProps<Content>) {

  const descriptor = readDatePickerDescriptor(given);
  const givenDate = given.selectedDate ?? given.defaultSelectedDate;
  if (givenDate != null && (descriptor.selectedDate ?? descriptor.defaultSelectedDate) == null) warnUnreadValue("DatePicker", givenDate);
  validateDatePickerDescriptor(descriptor);
  const { colors, environment } = useHjmNativeTheme();
  const controlledOpen = descriptor.open !== undefined;
  const [internalOpen, setInternalOpen] = useState(descriptor.defaultOpen ?? false);
  const open = controlledOpen ? descriptor.open === true : internalOpen;
  const controlledSelection = descriptor.selectedDate !== undefined;
  const [internalSelection, setInternalSelection] = useState(descriptor.defaultSelectedDate ?? null);
  const selectedDate = controlledSelection ? descriptor.selectedDate ?? null : internalSelection;
  const returnFocusRef = useRef<ComponentRef<typeof View>>(null);
  // A month-building grid without a controlled month: the picker keeps the visible month and reopens at the committed
  // date's month (2026-12-13; before, only a caller holding the month could page, so the uncontrolled branch was dead).
  const ownsMonth = isDatePickerMonthOwned(descriptor);
  const openingMonth = resolveDatePickerOpeningMonth(descriptor, selectedDate);
  const [ownedMonth, setOwnedMonth] = useState(openingMonth);
  const [pagedOpen, setPagedOpen] = useState(open);
  if (pagedOpen !== open) {
    setPagedOpen(open);
    if (open && ownsMonth) setOwnedMonth(openingMonth);
  }
  const visibleMonth = ownsMonth ? ownedMonth : openingMonth;
  const page = resolveDatePickerMonthPage(descriptor, {
    monthLabel, month: visibleMonth, hasMonthActions: previousMonth !== undefined || nextMonth !== undefined,
  });
  const requestOpen = useCallback((next: boolean, reason: DatePickerOpenChangeReason) => {
    if (!controlledOpen) setInternalOpen(next);
    descriptor.onOpenChange?.(next, reason);
  }, [controlledOpen, descriptor.onOpenChange]);
  useEffect(() => {
    // Locking an open field must dismiss its now-unavailable calendar actions.
    if (open && (descriptor.disabled || descriptor.readOnly)) requestOpen(false, "programmatic");
  }, [descriptor.disabled, descriptor.readOnly, open, requestOpen]);
  const commit = (date: string | null, reason: "activate" | "clear") => {
    // A controlled open field can become read-only while its grid remains mounted.
    if (descriptor.disabled || descriptor.readOnly) return;
    if (!controlledSelection) setInternalSelection(date);
    descriptor.onSelectionChange?.(date, reason);
    requestOpen(false, reason === "activate" ? "selection" : "clear");
    // No Sheet dismissal occurs when the already-closed field loses its clear action.
    if (reason === "clear" && !open && returnFocusRef.current) {
      const handle = findNodeHandle(returnFocusRef.current);
      if (typeof handle === "number") AccessibilityInfo.setAccessibilityFocus(handle);
    }
  };
  // The outer field owns selection; the shared grid receives only its resolved controlled value.
  const { defaultSelectedDate: _defaultSelectedDate, ...calendarDescriptor } = descriptor;
  // Paging the picker itself: Calendar gets the kept month as a controlled one, and the paging buttons come from it.
  const {
    focusedMonth: _focusedMonth, defaultFocusedMonth: _defaultFocusedMonth, onFocusedMonthChange: _onFocusedMonthChange,
    ...unpagedDescriptor
  } = calendarDescriptor;
  const owned = ownsMonth && visibleMonth !== undefined && typeof monthLabel === "function"
    ? { month: visibleMonth, label: monthLabel }
    : null;
  const pagedDescriptor = owned
    ? {
        ...unpagedDescriptor,
        focusedMonth: owned.month,
        onFocusedMonthChange: (month: string, reason: CalendarMonthChangeReason) => {
          setOwnedMonth(month);
          descriptor.onFocusedMonthChange?.(month, reason);
        },
      }
    : calendarDescriptor;
  const monthActions = owned
    ? resolveDatePickerMonthActions(owned.month, owned.label, monthNavigationLabels)
    : { ...(previousMonth ? { previousMonth } : {}), ...(nextMonth ? { nextMonth } : {}) };
  const calendarGrid = descriptor.disabled || descriptor.readOnly
    ? { ...page.grid, cells: page.grid.cells.map((cell) => cell.date ? { ...cell, disabled: true } : cell) }
    : page.grid;
  const label = descriptor.label ?? descriptor.accessibilityLabel;
  const triggerText = resolveDatePickerTriggerText(descriptor);
  const frame = useFieldControlFrame({ invalid: Boolean(descriptor.invalid || error), minHeight: datePickerRecipe.sizes[size].minHeight, paddingHorizontal: datePickerRecipe.sizes[size].paddingHorizontal, inside: Boolean(descriptor.label) });
  const clearTarget = visibleControlHeight(iconButtonRecipe.sizes.medium.diameter, environment.minimumVisualTarget);
  /** From the inside of the frame's border to the clear button. */
  const clearEnd = frame.style.paddingHorizontal - fieldActionOverhang(clearTarget, glyph.sm);
  const triggerValue = <Text fontRole="ui" variant={descriptor.label ? fieldRecipe.inside.textVariant : datePickerRecipe.sizes[size].textVariant}
    style={{ ...(descriptor.label ? {} : { flex: 1, minWidth: 0 }), color: descriptor.displayValue === null ? colors.textMuted : colors.textBody }}>{unbrokenDate(triggerText)}</Text>;
  // Trigger height and inset use the shared datePickerRecipe instead of the old
  // divergent Web/Native dimensions (2026-10-06 alignment).
  return (
    <View style={[{ gap: fieldRecipe.label.gap }, layoutStyle]}>
      {/* fieldRecipe.disabledScope: the trigger row fades with the label in it, description and error keep full contrast.
          datePickerRecipe has no amount, so the field default applies; before 2026-10-06 nothing dimmed. */}
      <View style={{ alignItems: "center", direction: environment.direction, flexDirection: "row", opacity: descriptor.disabled ? fieldRecipe.disabledOpacity : 1 }}>
        <Pressable
          accessibilityLabel={descriptor.accessibilityLabel ?? `${label}, ${triggerText}`}
          accessibilityRole="button"
          accessibilityState={{ disabled: descriptor.disabled || descriptor.readOnly, expanded: open }}
          disabled={descriptor.disabled || descriptor.readOnly}
          onPress={() => !descriptor.readOnly && requestOpen(!open, "trigger")}
          ref={returnFocusRef}
          style={({ pressed }) => ({ ...frame.style, flex: 1, gap: spacing.xs, opacity: pressed ? opacityToken.pressed : 1,
            // The clear button sits inside the frame, as Web, so picking a date never changes the frame's width.
            ...(selectedDate === null || !clearable ? {} : { paddingEnd: clearEnd + clearTarget }) })}
        >
          <LucideGlyph icon={CalendarIcon} size={glyph[datePickerRecipe.sizes[size].glyph]} color={colors.textMuted} />
          {descriptor.label ? <FieldInsideColumn label={descriptor.label} color={frame.labelColor} required={required}>{triggerValue}</FieldInsideColumn> : triggerValue}
          {frame.ring}
        </Pressable>
        {selectedDate === null || !clearable ? null : (
          <View pointerEvents="box-none" style={{ bottom: 0, end: fieldRecipe.borderWidth + clearEnd, justifyContent: "center", position: "absolute", top: 0 }}>
          <IconButton label={clearLabel} tone="ghost" disabled={descriptor.disabled === true || descriptor.readOnly === true} onPress={() => commit(null, "clear")}>
            <LucideGlyph icon={X} size={glyph.sm} color={colors.textMuted} />
          </IconButton>
          </View>
        )}
      </View>
      <FieldMessage {...(error === undefined ? {} : { error })} {...(description === undefined ? {} : { supportText: description })} />
      <Sheet
        closeLabel={closeLabel}
        onOpenChange={(next, detail) => { if (!next) requestOpen(false, datePickerDismissReason(detail.reason)); }}
        open={open}
        returnFocusRef={returnFocusRef}
        {...(safeAreaInsets === undefined ? {} : { safeAreaInsets })}
        // A month is taller than a landscape phone's sheet; without this its last weeks were cut (2026-12-23 B-02).
        scrollable
        title={label}
      >
        <Calendar descriptor={{ ...pagedDescriptor, grid: calendarGrid, monthLabel: page.monthLabel, selectedDate, onSelectionChange: (date) => commit(date, "activate") }}
          composeAccessibleName={composeAccessibleName} size={size} {...monthActions}
          {...(renderCellContent ? { renderCellContent } : {})} />
      </Sheet>
    </View>
  );
}
