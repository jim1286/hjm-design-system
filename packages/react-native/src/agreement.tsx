import {
  agreementRecipe,
  reconcileAgreementSelection,
  resolveAgreementState,
  toggleAgreementAll,
  toggleAgreementItem,
  validateAgreementDescriptor,
  type AgreementDescriptor,
  type AgreementState,
} from "@hjmds/design-contracts/components/agreement";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { selectionControlRecipe } from "@hjmds/design-contracts/recipes";
import { opacity as opacityToken, spacing } from "@hjmds/design-contracts/foundations";
import { useEffect, useMemo, useRef, useState, type ComponentRef } from "react";
import { Pressable, View } from "react-native";
import { mixedCheckboxState } from "./internal/state.js";
import { SelectionMark } from "./internal/selection-mark.js";
import { Text } from "./primitives.js";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import { useHjmNativeTheme } from "./provider.js";
import { useMeasureSlotBeforePaint } from "./internal/use-measure-before-paint.js";

/** What a text and a pressable host share. */
type MeasuredHost = Pick<ComponentRef<typeof View>, "measure">;

export type AgreementProps<Id extends string = string> = Readonly<{
  descriptor: AgreementDescriptor<Id>;
  checkedIds?: ReadonlySet<Id>;
  defaultCheckedIds?: ReadonlySet<Id>;
  onCheckedIdsChange?: (ids: ReadonlySet<Id>) => void;
  onStateChange?: (state: AgreementState<Id>) => void;
  /** Opens one item's full text. Native has no href, so this is the only path. */
  onDetail?: (id: Id) => void;
  /** Localized suffix marking a required row, supplied by the product. */
  requiredLabel: string;
  /** Localized suffix marking an optional row, supplied by the product. */
  optionalLabel: string;
  /** Canonical layout-only placement. Controlled visual keys are excluded. */
  layoutStyle?: HjmCompositionStyleProp;
}>;


// UI control labels keep the ui font even when their metric variant is body; content still uses reading.
export function Agreement<Id extends string = string>({
  descriptor,
  checkedIds: controlledChecked,
  defaultCheckedIds,
  onCheckedIdsChange,
  onStateChange,
  onDetail,
  requiredLabel,
  optionalLabel,
  layoutStyle,
}: AgreementProps<Id>) {
  validateAgreementDescriptor(descriptor);
  const theme = useHjmNativeTheme();
  const [internal, setInternal] = useState<ReadonlySet<Id>>(defaultCheckedIds ?? new Set<Id>());
  const raw = controlledChecked ?? internal;
  const checked = useMemo(
    () => reconcileAgreementSelection(descriptor, raw),
    [descriptor, raw],
  );
  const state = resolveAgreementState(descriptor, checked);
  // Persist removed consent IDs so reinserting a row cannot silently consent again.
  useEffect(() => {
    if (controlledChecked === undefined && checked !== raw) {
      setInternal(checked);
      onCheckedIdsChange?.(checked);
    }
  }, [checked, controlledChecked, raw, onCheckedIdsChange]);
  // Report accepted state, including external value/required-item changes. A rejected
  // controlled request must not enable the product's submit button optimistically.
  const reported = useRef<{ checked: ReadonlySet<Id>; state: AgreementState<Id> } | undefined>(undefined);
  useEffect(() => {
    const previous = reported.current;
    if (previous && previous.state.all === state.all && previous.state.satisfied === state.satisfied
      && previous.state.missingRequiredIds.length === state.missingRequiredIds.length
      && previous.state.missingRequiredIds.every((id, index) => id === state.missingRequiredIds[index])
      && previous.checked.size === checked.size && [...checked].every(id => previous.checked.has(id))) return;
    reported.current = { checked, state };
    onStateChange?.(state);
  });
  const commit = (next: ReadonlySet<Id>) => {
    if (descriptor.disabled) return;
    if (controlledChecked === undefined) setInternal(next);
    onCheckedIdsChange?.(next);
  };

  // Consent rows are multi-select: Checkbox's indicator (grey control border unchecked, brand fill checked), not a
  // 16pt brand-outlined box that read as a radio (2026-10-17 review).
  // The description starts under the label, past the mark and its gap.
  const descriptionInset = selectionControlRecipe.sizes.medium.control + agreementRecipe.item.gap;
  const mark = (value: boolean | "mixed") => <SelectionMark checked={value} />;

  // One placement for every link of the group: at the row's end while each label and link fit on one line, else all
  // under their labels. Rows used to wrap one by one against a reserved 70% label width, so a link that had room moved
  // down alone (2026-12-23 iOS captures).
  const [rowWidth, setRowWidth] = useState<number | null>(null);
  const [textWidths, setTextWidths] = useState<Readonly<Record<string, Readonly<{ label?: number; detail?: number }>>>>({});
  const measured = (id: Id, part: "label" | "detail", width: number) =>
    setTextWidths((current) => current[id]?.[part] === width ? current : { ...current, [id]: { ...current[id], [part]: width } });
  // The same widths before the first paint: from the events alone the links were drawn beside their labels and then moved
  // under them (2026-12-23). Lines are only reported by an event, so a wrapped label is told by its height.
  const rowRef = useRef<ComponentRef<typeof View>>(null);
  const textHosts = useRef(new Map<string, MeasuredHost>());
  const textHost = (key: string) => (host: MeasuredHost | null) => { if (host) textHosts.current.set(key, host); else textHosts.current.delete(key); };
  const labelLineHeight = theme.tokens.typography[agreementRecipe.item.label.textVariant].lineHeight * theme.textScaling.scale;
  const markRowLaidOut = useMeasureSlotBeforePaint(rowRef, descriptor.items.some((item) => item.detail !== undefined), (row) => {
    setRowWidth(row.width);
    for (const { id, detail } of descriptor.items) {
      if (!detail) continue;
      textHosts.current.get(`${id}:label`)?.measure((_x, _y, width, height) => measured(id, "label", height > labelLineHeight * 1.5 ? Infinity : Math.ceil(width) + 1));
      textHosts.current.get(`${id}:detail`)?.measure((_x, _y, width) => measured(id, "detail", width));
    }
  });
  const stacked = rowWidth !== null && descriptor.items.some((item) => {
    const { label, detail } = textWidths[item.id] ?? {};
    return item.detail !== undefined && label !== undefined && detail !== undefined
      && descriptionInset + label + spacing.xs + detail > rowWidth;
  });

  return (
    <View accessibilityLabel={descriptor.accessibilityLabel} accessibilityRole="none" style={[{ gap: agreementRecipe.gap }, layoutStyle]}>
      {/*
        An explicit label keeps the name stable: without it Android derived the
        content description from the mixed state and read "mixed" as the name
        even after the row became all or none (2026-09-30 audit). Mixed stays in
        accessibilityState, where TalkBack and VoiceOver announce it as state.
      */}
      {/* One item is its own "all": two boxes for one consent read as two consents (2027-01-01). */}
      {descriptor.items.length === 1 ? null : <Pressable
        accessibilityLabel={descriptor.allLabel}
        accessibilityRole="checkbox"
        accessibilityState={{ ...mixedCheckboxState(state.all), disabled: descriptor.disabled === true }}
        disabled={descriptor.disabled === true}
        onPress={() => commit(toggleAgreementAll(descriptor, checked))}
        style={({ pressed }) => ({
          alignItems: "center",
          opacity: descriptor.disabled ? agreementRecipe.states.disabledOpacity : pressed ? opacityToken.pressed : 1,
          backgroundColor: resolveColorReference(agreementRecipe.all.background, theme.palette),
          borderRadius: theme.tokens.radius.md,
          flexDirection: "row",
          gap: agreementRecipe.all.gap,
          minHeight: agreementRecipe.all.minHeight,
          paddingHorizontal: agreementRecipe.all.paddingHorizontal,
          paddingVertical: agreementRecipe.all.paddingVertical,
        })}
      >
        {mark(state.all)}
        <Text
              fontRole="ui" style={{ flex: 1 }} variant={agreementRecipe.all.textVariant}>{descriptor.allLabel}</Text>
      </Pressable>}
      {descriptor.items.map((item, index) => (
        <View key={item.id} style={{ gap: spacing.xxs, paddingHorizontal: agreementRecipe.itemLayout.paddingHorizontal }}>
          <View ref={index === 0 ? rowRef : undefined}
            onLayout={({ nativeEvent: { layout } }) => { if (layout.width <= 0) return; markRowLaidOut(); setRowWidth(layout.width); }}
            style={stacked ? { flexDirection: "column" } : { alignItems: "center", flexDirection: "row", gap: spacing.xs }}>
            <Pressable
              // Named explicitly so the check glyph never leaks into the name ("✓, Terms").
              accessibilityLabel={`${item.label} ${item.required === true ? requiredLabel : optionalLabel}`}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: checked.has(item.id), disabled: descriptor.disabled === true || item.disabled === true }}
              disabled={descriptor.disabled === true || item.disabled === true}
              onPress={() => { if (!item.disabled) commit(toggleAgreementItem(descriptor, checked, item.id)); }}
              style={({ pressed }) => ({
                alignItems: "center",
                ...(stacked ? { alignSelf: "stretch" as const } : { flex: 1, minWidth: 0 }),
                opacity: descriptor.disabled || item.disabled ? agreementRecipe.states.disabledOpacity : pressed ? opacityToken.pressed : 1,
                flexDirection: "row",
                gap: agreementRecipe.item.gap,
                minHeight: agreementRecipe.item.minHeight,
              })}
            >
              {mark(checked.has(item.id))}
              <Text
              // As wide as its own words up to the room, so its frame says what it needs beside the link.
              ref={textHost(`${item.id}:label`)}
              fontRole="ui" style={{ flexShrink: 1, minWidth: 0 }} variant={agreementRecipe.item.label.textVariant}
                // A wrapped label fits beside nothing. Rounded up, so a label that just fits does not wrap back.
                onTextLayout={({ nativeEvent: { lines } }) => measured(item.id, "label", lines.length > 1 ? Infinity : Math.ceil(lines[0]?.width ?? 0) + 1)}>
                {`${item.label} ${item.required === true ? requiredLabel : optionalLabel}`}
              </Text>
            </Pressable>
            {/*
              A separate pressable, never nested inside the checkbox: reading the
              text and agreeing to it are different acts, and a nested press
              target would let one become the other.
            */}
            {item.detail ? (
              <Pressable
                ref={textHost(`${item.id}:detail`)}
                accessibilityRole="button"
                onPress={() => onDetail?.(item.id)}
                onLayout={(event) => measured(item.id, "detail", event.nativeEvent.layout.width)}
                style={({ pressed }) => ({
                  // Below, the link's text starts where the label's does; its own padding stays outside that line.
                  ...(stacked ? { alignSelf: "flex-start" as const, marginStart: descriptionInset - spacing.xs } : { flexShrink: 0, maxWidth: "100%" as const }),
                  justifyContent: "center", minHeight: agreementRecipe.detail.minHeight, opacity: pressed ? opacityToken.pressed : 1, paddingHorizontal: spacing.xs })}
              >
                <Text
                  style={{ color: resolveColorReference(agreementRecipe.detail.color, theme.palette), textDecorationLine: "underline" }}
                  variant={agreementRecipe.detail.textVariant}
                >
                  {item.detail.label}
                </Text>
              </Pressable>
            ) : null}
          </View>
          {item.description ? (
            <Text
              style={{ color: resolveColorReference(agreementRecipe.item.description.color, theme.palette), paddingStart: descriptionInset }}
              variant={agreementRecipe.item.description.textVariant}
            >
              {item.description}
            </Text>
          ) : null}
        </View>
      ))}
    </View>
  );
}
