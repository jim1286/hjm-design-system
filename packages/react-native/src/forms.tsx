import { SheetScrollView } from "./internal/sheet-scroll-view.js";
import type { ComponentRef } from "react";
import { assertNoRemovedStyleProps } from "./internal/diagnostics.js";
import { fieldActionOverhang, fieldFramePress, FieldInsideColumn, FieldMessage, NativeFieldFrame, fieldCaretProps, singleLineEditorLineHeight, useFieldControlFrame, webEditorReset } from "./internal/field-frame.js";
import { focusAccessibleHost } from "./internal/accessible-focus.js";
import { fieldRecipe } from "@hjmds/design-contracts/recipes/base";
import {
  formRecipe,
  type FormSubmitStatus,
} from "@hjmds/design-contracts/components/form";
import {
  comboboxBehaviorDefaults,
  resolveControlAccessibleName,
  type ComboboxCommitReason,
  type ComboboxFiltering,
  type AsyncCollectionState,
  type SelectItemDescriptor,
} from "@hjmds/design-contracts/behaviors";
import {
  flattenCollectionItems,
  isComboboxResultCurrent,
  reconcileSelectSelection,
  resolveComboboxInputSync,
  resolveComboboxSelectedItem,
  resolveSelectSelectedItem,
  validateCollection,
  type ComboboxInputSync,
  type SelectCollectionSectionDescriptor,
  type SelectCollectionSource,
  type SelectOpenChangeReason,
} from "@hjmds/design-contracts/components/collection";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import {
  glyph,
  opacity as opacityToken,
  spacing,
} from "@hjmds/design-contracts/foundations";
import {
  comboboxRecipe,
  selectRecipe,
  type SelectDensity,
  type SelectSize,
} from "@hjmds/design-contracts/recipes";
import {
  useImperativeHandle,
  type Ref,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
  type ReactNode,
} from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  TextInput,
  View,
  type ModalProps,
} from "react-native";

import { Button } from "./actions.js";
import { useControllableState } from "./internal/state.js";
import { Sheet, type SheetProps } from "./overlays.js";
import {
  logicalTextAlign,
  minimumTargetStyle,
  resolveNativeFontStyle,
  resolveNativeTextScaleProps,
} from "./internal/styles.js";
import { Text } from "./primitives.js";
import { useHjmNativeTheme } from "./provider.js";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import X from "lucide-react-native/icons/x";
import { ChevronGlyph, LucideGlyph } from "./internal/lucide-glyph.js";
import { ChosenMark } from "./internal/chosen-mark.js";
import { FieldInvalidContext } from "./internal/slot-contexts.js";
import { resolveActiveRowStyle } from "./internal/selection-treatment.js";

type NativeCollectionLeadingRenderProps = Readonly<{
  placement: "trigger" | "option";
  selected: boolean;
  disabled: boolean;
  color: string;
  size: number;
}>;

type PendingDismissAction = null | (() => void | Promise<void>);
/** `left`: another screen is in front (Sheet `onDismissComplete`), so neither focus nor the next step belongs here. */
type QueuedDismissal = (left: boolean) => void | Promise<void>;

// Sheet owns native teardown. Commit locale/navigation changes only after its exit completes.
function useAfterSheetDismiss(visible: boolean) {
  const pendingRef = useRef<QueuedDismissal | null>(null);
  // Reopened while closing: as Menu's, the choice that was closing it must not run under the open sheet or its next exit.
  useLayoutEffect(() => { if (visible) pendingRef.current = null; }, [visible]);
  return {
    queue(action: QueuedDismissal) { pendingRef.current = action; },
    onDismiss({ left }: Readonly<{ left?: true }>) {
      const pending = pendingRef.current;
      pendingRef.current = null;
      if (pending) void pending(left === true);
    },
  } as const;
}

// Preserve the collection API's reasons while the shared Sheet owns dismissal gestures.
function collectionDismissReason(reason: Parameters<NonNullable<SheetProps["onOpenChange"]>>[1]["reason"]): SelectOpenChangeReason {
  return reason === "outside" ? "outside" : reason === "back" || reason === "escape" ? "escape" : "programmatic";
}

export type FieldControlProps = Readonly<{
  accessibilityLabel: string;
  accessibilityHint?: string;
  accessibilityState: Readonly<{ disabled: boolean }>;
}>;

export type FieldProps = Readonly<{
  label: string;
  children: ReactNode | ((props: FieldControlProps) => ReactNode);
  description?: string;
  error?: string;
  required?: boolean;
  disabled?: boolean;
  /** Canonical layout-only placement. Controlled visual keys are excluded. */
  layoutStyle?: HjmCompositionStyleProp;
}>;

/** A renderer-neutral field frame for custom Native controls. */
export function Field({
  label,
  children,
  description,
  error,
  required = false,
  disabled = false,
  layoutStyle,

}: FieldProps) {
  const visibleLabel = `${label}${required ? " *" : ""}`;
  const hint = error ?? description;
  const controlProps: FieldControlProps = {
    accessibilityLabel: visibleLabel,
    ...(hint === undefined ? {} : { accessibilityHint: hint }),
    accessibilityState: { disabled },
  };
  return (
    // fieldRecipe.disabledScope: the frame fades the label. The control is the consumer's and is a direct
    // child (no wrapper View, see field-frame.tsx), so it dims itself from accessibilityState.disabled.
    <NativeFieldFrame label={label} required={required} groupControl={false} style={layoutStyle}
      {...(disabled ? { disabledOpacity: fieldRecipe.disabledOpacity } : {})}
      {...(error === undefined ? {} : { error })}
      {...(description === undefined ? {} : { description })}>
      <FieldInvalidContext.Provider value={Boolean(error)}>
        {typeof children === "function" ? children(controlProps) : children}
      </FieldInvalidContext.Provider>
    </NativeFieldFrame>
  );
}

export type FormHandle = Readonly<{ submit(): Promise<void> }>;

export type FormProps<Values> = Readonly<{
  label: string;
  values: Values;
  onSubmit: (values: Values) => void | Promise<void>;
  children: ReactNode;
  submitLabel: string;
  /** Override the built-in action, including null for a host footer. Both routes use ref.submit(). */
  actions?: ReactNode;
  ref?: Ref<FormHandle>;
  status?: FormSubmitStatus;
  defaultStatus?: FormSubmitStatus;
  onStatusChange?: (status: FormSubmitStatus) => void;
  error?: string;
  /** Localized fallback used when a rejected submission has no usable message. */
  fallbackErrorMessage: string;
  disabled?: boolean;
  density?: keyof typeof formRecipe.density;
  /**
   * The product-selected first invalid input, or null when client validation passes.
   * Form uses it to focus the control and move screen-reader focus before submitting.
   */
  firstInvalidFieldRef?: RefObject<ComponentRef<typeof TextInput> | null>;
  /** Canonical layout-only placement. Controlled visual keys are excluded. */
  layoutStyle?: HjmCompositionStyleProp;
}>;

/**
 * A Native submit boundary. Products retain ownership of values and validation;
 * this renderer only owns submit re-entrancy, feedback, and field rhythm.
 */
export function Form<Values>({
  label,
  values,
  onSubmit,
  children,
  submitLabel,
  actions,
  ref,
  status,
  defaultStatus = "idle",
  onStatusChange,
  error,
  fallbackErrorMessage,
  disabled = false,
  density = "comfortable",
  firstInvalidFieldRef,
  layoutStyle,
}: FormProps<Values>) {

  const [submitStatus, setSubmitStatus] = useControllableState({
    ...(status === undefined ? {} : { value: status }),
    defaultValue: defaultStatus,
    ...(onStatusChange === undefined ? {} : { onChange: onStatusChange }),
  });
  const [internalError, setInternalError] = useState<string | undefined>();
  const submittingRef = useRef(false);
  const mountedRef = useRef(true);
  const busy = submitStatus === "submitting";

  useEffect(() => {
    mountedRef.current = true;
  return () => {
      mountedRef.current = false;
    };
  }, []);

  const submit = async () => {
    if (disabled || busy || submittingRef.current) return;
    const invalidField = firstInvalidFieldRef?.current;
    if (invalidField) {
      // Field order and validity belong to the product; the renderer only executes the
      // selected target. Focusing the TextInput also opens the native keyboard, while
      // setAccessibilityFocus moves VoiceOver/TalkBack to that same field.
      invalidField.focus();
      focusAccessibleHost(invalidField);
      return;
    }
    submittingRef.current = true;
    setInternalError(undefined);
    setSubmitStatus("submitting");
    try {
      await onSubmit(values);
      if (mountedRef.current) setSubmitStatus("succeeded");
    } catch (caught) {
      if (mountedRef.current) {
        setInternalError(
          caught instanceof Error && caught.message.trim().length > 0
            ? caught.message
            : fallbackErrorMessage,
        );
        setSubmitStatus("failed");
      }
    } finally {
      submittingRef.current = false;
    }
  };

  // Keyboard return and a sheet footer share validation/reentrancy instead of reimplementing submission.
  useImperativeHandle(ref, () => ({ submit }));

  return (
    <View
      accessibilityLabel={label}
      accessibilityState={{ busy, disabled }}
      style={[{ gap: formRecipe.density[density].fieldGap }, layoutStyle]}
    >
      {children}
      {error ?? internalError ? (
        <View accessibilityLiveRegion="assertive" accessibilityRole="alert">
          <Text tone="danger">{error ?? internalError}</Text>
        </View>
      ) : null}
      {actions !== undefined ? actions : <Button
        disabled={disabled}
        loading={busy}
        onPress={() => void submit()}
      >
        {submitLabel}
      </Button>}
    </View>
  );
}

export type SelectSection<
  Value extends string = string,
  SectionKey extends string = string,
> = SelectCollectionSectionDescriptor<Value, SectionKey>;

export type SelectLeadingRenderProps = NativeCollectionLeadingRenderProps;

export type SelectSelectionMode = "single" | "multiple";

export type SelectProps<
  Value extends string = string,
  SectionKey extends string = string,
> = Omit<
  ModalProps,
  | "style"
  | "animationType"
  | "children"
  | "onDismiss"
  | "onRequestClose"
  | "onShow"
  | "transparent"
  | "visible"
> &
  Readonly<{
    label?: string;
    accessibilityLabel?: string;
    source?: SelectCollectionSource<Value, SectionKey>;
    items?: readonly SelectItemDescriptor<Value>[];
    sections?: readonly SelectSection<Value, SectionKey>[];
    selectedKey?: Value | null;
    defaultSelectedKey?: Value | null;
    onSelectionChange?: (value: Value | null) => void;
    selectedItem?: SelectItemDescriptor<Value>;
    disallowEmptySelection?: boolean;
    /**
     * `multiple` keeps the list open and toggles each pressed option; the trigger lists every chosen label.
     * Added 2026-11-04 for 오늘야구 metric charts, where one field picks any number of stats (no count limit).
     */
    selectionMode?: SelectSelectionMode;
    selectedKeys?: ReadonlySet<Value>;
    defaultSelectedKeys?: ReadonlySet<Value>;
    onSelectedKeysChange?: (keys: ReadonlySet<Value>) => void;
    /** Trigger text for several chosen items; defaults to their labels joined with ", ". */
    formatSelectedLabels?: (items: readonly SelectItemDescriptor<Value>[]) => string;
    open?: boolean;
    defaultOpen?: boolean;
    onOpenChange?: (open: boolean, reason: SelectOpenChangeReason) => void;
    /** Localized text shown when no option is selected. */
    placeholder: string;
    description?: string;
    error?: string;
    required?: boolean;
    disabled?: boolean;
    readOnly?: boolean;
    busy?: boolean;
    size?: SelectSize;
    density?: SelectDensity;
    asyncState?: AsyncCollectionState;
    onRetry?: () => void;
    retryLabel?: string;
    readOnlyLabel?: string;
    openHint?: string;
    renderLeading?: (
      item: SelectItemDescriptor<Value> | null,
      props: SelectLeadingRenderProps,
    ) => ReactNode;
    renderOptionLeading?: (
      item: SelectItemDescriptor<Value>,
      props: SelectLeadingRenderProps,
    ) => ReactNode;
    onSelectionAfterDismiss?: (value: Value) => void | Promise<void>;
    onDismiss?: (reason: SelectOpenChangeReason) => void;
    /** Localized accessible name for dismissing the option list. */
    dismissLabel: string;
    /** Optional localized name for the option-list region; defaults neutrally to label. */
    optionsAccessibilityLabel?: string;
    /** Canonical layout-only placement. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
  }>;

/** Native adaptive Select with shared sections, async states, and teardown-safe commits. */

// UI control labels keep the ui font even when their metric variant is body; content still uses reading.
export function Select<
  Value extends string = string,
  SectionKey extends string = string,
>({
  label,
  accessibilityLabel,
  source: sourceProp,
  items,
  sections,
  selectedKey,
  defaultSelectedKey,
  onSelectionChange,
  selectedItem,
  disallowEmptySelection = false,
  selectionMode = "single",
  selectedKeys,
  defaultSelectedKeys,
  onSelectedKeysChange,
  formatSelectedLabels,
  open,
  defaultOpen = false,
  onOpenChange,
  placeholder,
  description,
  error,
  required = false,
  disabled = false,
  readOnly = false,
  busy = false,
  size = selectRecipe.defaults.size,
  density = selectRecipe.defaults.density,
  asyncState = { status: "idle" },
  onRetry,
  retryLabel,
  readOnlyLabel,
  openHint,
  renderLeading,
  renderOptionLeading,
  onSelectionAfterDismiss,
  onDismiss,
  dismissLabel,
  optionsAccessibilityLabel,
  layoutStyle,
  ...modalProps
}: SelectProps<Value, SectionKey>) {
  assertNoRemovedStyleProps("Select", modalProps, ["style"]);

  const providedSources = [sourceProp, items, sections].filter(
    (candidate) => candidate !== undefined,
  ).length;
  if (providedSources !== 1) {
    throw new TypeError("Select requires exactly one of source, items, or sections");
  }
  const source = useMemo<SelectCollectionSource<Value, SectionKey>>(() => {
    if (sourceProp) return sourceProp;
    if (sections) return { sections };
    if (items) return { items };
    return { items: items! };
  }, [items, sections, sourceProp]);
  validateCollection(source);
  const collectionItems = flattenCollectionItems(source) as readonly SelectItemDescriptor<Value>[];
  if (collectionItems.length === 0 && asyncState.status === "idle") {
    throw new Error("Select requires an option or a non-idle asyncState");
  }
  const accessibleName = resolveControlAccessibleName(label, accessibilityLabel, "Select");
  const theme = useHjmNativeTheme();
  const { environment, tokens } = theme;
  const requestedControlled = selectedKey;
  const requestedDefault = defaultSelectedKey ?? null;
  const [selected, setSelected] = useControllableState<Value | null>({
    ...(requestedControlled === undefined ? {} : { value: requestedControlled }),
    defaultValue: requestedDefault,
    onChange: (next) => {
      onSelectionChange?.(next);
    },
  });
  // A key the items no longer hold is drawn as no selection and reported through onSelectionChange, controlled or not,
  // as Web's Select does. It threw a RangeError until 2026-12-19: Utilverse QA round 30 (a book club rota, v1463) picked a member
  // from a list that left out those already in the order, saved, and the screen drew once more on the new record before
  // it went back; the picked member left the items with the controlled key still on it, and the whole screen died.
  const reconciledSelected = reconcileSelectSelection(source, selected, {
    disallowEmptySelection,
    asyncState,
    ...(selectedItem === undefined ? {} : { selectedItem }),
  });
  const reconciliationRequest = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (reconciledSelected === selected) {
      reconciliationRequest.current = undefined;
      return;
    }
    // Once per stale key: a parent that keeps passing it is not told again on every render.
    const token = `${String(selected)}->${String(reconciledSelected)}`;
    if (reconciliationRequest.current === token) return;
    reconciliationRequest.current = token;
    if (requestedControlled !== undefined && process.env.NODE_ENV !== "production") {
      console.warn(`Select: selectedKey ${String(selected)} is not among the items; drawn as ${reconciledSelected === null ? "no selection" : String(reconciledSelected)}`);
    }
    setSelected(reconciledSelected);
  }, [reconciledSelected, requestedControlled, selected, setSelected]);
  const resolvedSelectedItem = resolveSelectSelectedItem(
    source,
    reconciledSelected,
    selectedItem,
  );
  const multiple = selectionMode === "multiple";
  if (multiple && (selectedKey !== undefined || defaultSelectedKey !== undefined)) {
    throw new TypeError("Select selectionMode=\"multiple\" uses selectedKeys, not selectedKey");
  }
  const [chosenKeys, setChosenKeys] = useControllableState<ReadonlySet<Value>>({
    ...(selectedKeys === undefined ? {} : { value: selectedKeys }),
    defaultValue: defaultSelectedKeys ?? new Set<Value>(),
    onChange: (next) => {
      onSelectedKeysChange?.(next);
    },
  });
  // Collection order, not press order, so the trigger text stays stable as options toggle.
  const chosenItems = multiple ? collectionItems.filter((item) => chosenKeys.has(item.id)) : [];
  const triggerText = multiple
    ? chosenItems.length === 0
      ? null
      : formatSelectedLabels?.(chosenItems) ?? chosenItems.map((item) => item.selectedLabel ?? item.label).join(", ")
    : resolvedSelectedItem?.selectedLabel ?? resolvedSelectedItem?.label ?? null;
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);
  const visible = open ?? uncontrolledOpen;
  const requestOpen = useCallback((next: boolean, reason: SelectOpenChangeReason) => {
    if (next === visible) return;
    if (open === undefined) setUncontrolledOpen(next);
    onOpenChange?.(next, reason);
  }, [onOpenChange, open, visible]);
  const triggerRef = useRef<ComponentRef<typeof View>>(null);
  const optionRefs = useRef(new Map<Value, ComponentRef<typeof View>>());
  const optionsScroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const optionsContent = useRef<ComponentRef<typeof View>>(null);
  const optionViewport = useRef({ height: 0, contentHeight: 0, presented: false, positioned: false, measuring: false, epoch: 0 });
  useLayoutEffect(() => {
    const viewport = optionViewport.current;
    viewport.epoch += 1;
    viewport.presented = false;
    viewport.positioned = false;
    viewport.measuring = false;
  }, [visible]);
  const modalDismiss = useAfterSheetDismiss(visible);
  const sizeContract = selectRecipe.sizes[size];
  const densityContract = selectRecipe.density[density];
  const close = useCallback((reason: SelectOpenChangeReason, after?: PendingDismissAction) => {
    modalDismiss.queue(async (left) => {
      if (!left) focusAccessibleHost(triggerRef.current);
      onDismiss?.(reason);
      if (!left) await after?.();
    });
    requestOpen(false, reason);
  }, [modalDismiss, onDismiss, requestOpen]);
  useEffect(() => {
    if (visible && (disabled || readOnly)) close("programmatic");
  }, [close, disabled, readOnly, visible]);

  const focusInitialOption = () => {
    const initialValue =
      (multiple ? chosenItems[0]?.id : reconciledSelected) ?? collectionItems.find((option) => !option.disabled)?.id;
    if (initialValue === undefined) return;
    const target = optionRefs.current.get(initialValue);
    focusAccessibleHost(target);
  };
  const revealInitialOption = () => {
    const viewport = optionViewport.current;
    const scroll = optionsScroll.current;
    const content = optionsContent.current;
    const key = (multiple ? chosenItems[0]?.id : reconciledSelected) ?? collectionItems.find(option => !option.disabled)?.id;
    const target = key === undefined ? undefined : optionRefs.current.get(key);
    if (!visible || !viewport.presented || viewport.positioned || viewport.measuring || !scroll || !content || !target || viewport.height <= 0 || viewport.contentHeight <= 0) return;
    // Accessibility focus does not scroll a native Select. Measure actual rows (including section headings and
    // wrapped descriptions) instead of estimating an index offset; late measurements must not move a reopened list.
    viewport.measuring = true;
    const epoch = viewport.epoch;
    target.measureLayout(content, (_left, top, _width, height) => {
      if (epoch !== viewport.epoch) return;
      viewport.measuring = false;
      viewport.positioned = true;
      scroll.scrollTo({ y: Math.max(0, Math.min(top - (viewport.height - height) / 2, viewport.contentHeight - viewport.height)), animated: false });
      focusInitialOption();
    });
  };
  const triggerFrame = useFieldControlFrame({ invalid: Boolean(error), minHeight: sizeContract.minHeight, paddingHorizontal: sizeContract.paddingHorizontal, inside: Boolean(label) });
  const leadingColor = resolveColorReference(selectRecipe.leading.color, theme.palette);
  const triggerLeading = renderLeading?.(resolvedSelectedItem, {
    placement: "trigger",
    selected: resolvedSelectedItem !== null,
    disabled: disabled || busy,
    color: leadingColor,
    size: glyph[sizeContract.glyph],
  });
  const renderOption = (option: SelectItemDescriptor<Value>) => {
    const checked = multiple ? chosenKeys.has(option.id) : option.id === reconciledSelected;
    const optionDisabled = option.disabled === true || disabled || readOnly || busy;
    const optionLeading = renderOptionLeading?.(option, {
      placement: "option",
      selected: checked,
      disabled: optionDisabled,
      color: resolveColorReference(selectRecipe.optionLeading.color, theme.palette),
      size: glyph[selectRecipe.optionLeading.glyph],
    });
    return (
      <Pressable
        key={option.id}
        ref={(node) => {
          if (node) optionRefs.current.set(option.id, node);
          else optionRefs.current.delete(option.id);
        }}
        accessibilityHint={option.description}
        accessibilityLabel={option.label}
        accessibilityRole={multiple ? "checkbox" : "radio"}
        accessibilityState={{ checked, disabled: optionDisabled }}
        disabled={optionDisabled}
        onPress={() => {
          if (multiple) {
            const next = new Set(chosenKeys);
            if (next.has(option.id)) next.delete(option.id);
            else next.add(option.id);
            setChosenKeys(next);
            return;
          }
          setSelected(option.id);
          close("selection", onSelectionAfterDismiss
            ? () => onSelectionAfterDismiss(option.id)
            : null);
        }}
        // Shared selection treatments (selectionTreatmentContract): the chosen option is the trailing check only, with no
        // fill or weight change (2026-12-08); a press shows the `active` canvas fill.
        style={({ pressed }) => [
          minimumTargetStyle,
          {
            alignItems: "center",
            ...resolveActiveRowStyle(theme.palette, pressed),
            borderRadius: tokens.radius[densityContract.radius],
            direction: environment.direction,
            flexDirection: "row",
            gap: densityContract.gap,
            minHeight: densityContract.minHeight,
            opacity: optionDisabled ? selectRecipe.states.disabledOpacity : 1,
            paddingHorizontal: densityContract.paddingHorizontal,
          },
        ]}
      >
        {optionLeading ? (
          <View accessibilityElementsHidden accessible={false} importantForAccessibility="no-hide-descendants">
            {optionLeading}
          </View>
        ) : null}
        <View style={{ flex: 1, gap: spacing.xxs, minWidth: 0 }}>
          <Text
              fontRole="ui"
            style={{
              color: resolveColorReference(densityContract.label.color, theme.palette),
              fontWeight: selectRecipe.optionLabel.fontWeight,
            }}
            variant={densityContract.label.textVariant}
          >
            {option.label}
          </Text>
          {option.description ? (
            <Text
              style={{ color: resolveColorReference(densityContract.description.color, theme.palette) }}
              variant={densityContract.description.textVariant}
            >
              {option.description}
            </Text>
          ) : null}
        </View>
        {/* Every option keeps the check's box so choosing never moves a label. */}
        <ChosenMark selected={checked} />
      </Pressable>
    );
  };
  const collection = source.sections ? source.sections.map((section) => (
    <View key={section.id} accessibilityLabel={section.accessibilityLabel ?? section.label}>
      {section.label ? (
        <Text
          style={{
            color: resolveColorReference(selectRecipe.sectionLabel.color, theme.palette),
            paddingHorizontal: selectRecipe.sectionLabel.paddingHorizontal,
            paddingVertical: selectRecipe.sectionLabel.paddingVertical,
          }}
          variant={selectRecipe.sectionLabel.textVariant}
        >
          {section.label}
        </Text>
      ) : null}
      {section.items.map(renderOption)}
    </View>
  )) : collectionItems.map(renderOption);
  const blockingState = asyncState.status === "loading" || asyncState.status === "error" || asyncState.status === "empty";
  const triggerValue = <Text fontRole="ui" numberOfLines={multiple ? 1 : undefined}
    style={{ ...(label ? {} : { flexGrow: 1, flexShrink: 1 }), ...(triggerText ? {} : { color: theme.colors.textSub }), opacity: busy ? 0 : 1 }}
    tone={triggerText ? "body" : "muted"} variant={label ? fieldRecipe.inside.textVariant : sizeContract.textVariant}>
    {triggerText ?? placeholder}
  </Text>;

  return (
    <View style={[{ gap: spacing.xs }, layoutStyle]}>
      {/* fieldRecipe.disabledScope: the trigger fades with the label in it, the support text does not. */}
      <Pressable
        ref={triggerRef}
        accessibilityLabel={accessibleName}
        accessibilityHint={readOnly ? readOnlyLabel : error ?? description ?? openHint}
        accessibilityRole="combobox"
        accessibilityState={{
          busy: busy || asyncState.status === "loading",
          disabled: disabled || readOnly || busy,
          expanded: visible,
        }}
        accessibilityValue={{ text: multiple ? triggerText ?? placeholder : resolvedSelectedItem?.label ?? placeholder }}
        disabled={disabled || readOnly || busy}
        onPress={() => {
          if (!readOnly) requestOpen(!visible, "trigger");
        }}
        style={({ pressed }) => [
          minimumTargetStyle,
          {
            ...triggerFrame.style,
            gap: selectRecipe.value.gap,
            opacity: disabled ? selectRecipe.states.disabledOpacity : pressed && !busy ? opacityToken.pressed : 1,
          },
        ]}
      >
        {triggerLeading ? (
          <View accessibilityElementsHidden accessible={false} importantForAccessibility="no-hide-descendants" style={{ opacity: busy ? 0 : 1 }}>
            {triggerLeading}
          </View>
        ) : null}
        {/* Grow and shrink from the content width, not a zero basis: with `flex: 1` an intrinsically sized trigger (a Select
            beside a value in an inline row) measured its value text as 0 wide and showed only the chevron (2026-11-06). */}
        {label ? <FieldInsideColumn label={label} color={triggerFrame.labelColor} required={required} intrinsic>{triggerValue}</FieldInsideColumn> : triggerValue}
        <View accessible={false} style={{ opacity: busy ? 0 : 1 }}><ChevronGlyph direction="down" size={glyph.sm} color={theme.colors.textMuted} /></View>
        {busy ? <View pointerEvents="none" style={{ alignItems: "center", bottom: 0, justifyContent: "center", left: 0, position: "absolute", right: 0, top: 0 }}><ActivityIndicator size={glyph[selectRecipe.busyIndicator.glyph]} /></View> : null}
        {triggerFrame.ring}
      </Pressable>
      <FieldMessage {...(error === undefined ? {} : { error })} {...(description === undefined ? {} : { supportText: description })} />

      <Sheet
        {...modalProps}
        open={visible}
        title={label ?? accessibleName}
        closeLabel={dismissLabel}
        onOpenChange={(next, detail) => { if (!next) close(collectionDismissReason(detail.reason)); }}
        onDismissComplete={modalDismiss.onDismiss}
        onShow={() => {
          optionViewport.current.presented = true;
          revealInitialOption();
          focusInitialOption();
        }}
      >
          <View accessibilityLabel={optionsAccessibilityLabel ?? accessibleName} accessibilityRole={multiple ? "list" : "radiogroup"} style={{ flexShrink: 1 }}>
            <SheetScrollView ref={optionsScroll}
              onLayout={event => { optionViewport.current.height = event.nativeEvent.layout.height; revealInitialOption(); }}
              onContentSizeChange={(_width, height) => { optionViewport.current.contentHeight = height; revealInitialOption(); }}>
              <View ref={optionsContent} collapsable={false}>
              {blockingState ? (
                <View accessibilityLabel={asyncState.status === "loading" ? asyncState.message : undefined} accessibilityRole={asyncState.status === "loading" ? "progressbar" : undefined} style={{ alignItems: "center", gap: spacing.sm, justifyContent: "center", minHeight: selectRecipe.stateMessage.minHeight }}>
                  {asyncState.status === "loading" ? <ActivityIndicator /> : null}
                  {asyncState.status !== "loading" ? <Text
                    accessibilityLiveRegion="polite"
                    accessibilityRole={asyncState.status === "error" ? "alert" : undefined}
                    tone={asyncState.status === "error" ? "danger" : "muted"}
                  >
                    {asyncState.message}
                  </Text> : null}
                  {asyncState.status === "error" && onRetry ? (
                    <Button onPress={onRetry} tone="secondary">{retryLabel ?? dismissLabel}</Button>
                  ) : null}
                </View>
              ) : collection}
              {asyncState.status === "loadingMore" ? (
                <View accessibilityLabel={asyncState.message} accessibilityRole="progressbar" accessibilityState={{ busy: true }} style={{ alignItems: "center", justifyContent: "center" }}>
                  <ActivityIndicator />
                </View>
              ) : null}
              </View>
            </SheetScrollView>
          </View>
      </Sheet>
    </View>
  );
}

export type ComboboxLeadingRenderProps = NativeCollectionLeadingRenderProps;

export type ComboboxProps<
  Key extends string = string,
  SectionKey extends string = string,
> = Omit<
  ModalProps,
  | "style"
  | "animationType"
  | "children"
  | "onDismiss"
  | "onRequestClose"
  | "onShow"
  | "transparent"
  | "visible"
> &
  Readonly<{
    label?: string;
    accessibilityLabel?: string;
    items?: readonly SelectItemDescriptor<Key>[];
    sections?: readonly SelectSection<Key, SectionKey>[];
    source?: SelectCollectionSource<Key, SectionKey>;
    selectedKey?: Key | null;
    defaultSelectedKey?: Key | null;
    selectedItem?: SelectItemDescriptor<Key>;
    onSelectionChange?: (key: Key | null) => void;
    inputValue?: string;
    defaultInputValue?: string;
    onInputValueChange?: (value: string) => void;
    open?: boolean;
    defaultOpen?: boolean;
    onOpenChange?: (open: boolean, reason: SelectOpenChangeReason) => void;
    onCommit?: (key: Key | null, reason: ComboboxCommitReason) => void;
    onCommitAfterDismiss?: (key: Key, reason: "selection") => void | Promise<void>;
    onDismiss?: (reason: SelectOpenChangeReason) => void;
    filtering?: ComboboxFiltering;
    queryValue?: string;
    resultQuery?: string;
    asyncState?: AsyncCollectionState;
    loading?: boolean;
    /** Localized text rendered when filtering returns no items. */
    emptyMessage: string;
    /** Localized text announced while results are loading. */
    loadingMessage: string;
    loadingMoreMessage?: string;
    errorMessage?: string;
    promptMessage?: string;
    minimumQueryLength?: number;
    onRetry?: () => void;
    retryLabel?: string;
    description?: string;
    error?: string;
    placeholder?: string;
    /** Optional localized hint explaining how the editable trigger opens results. */
    openHint?: string;
    /** Optional visible modal heading when it should differ from the field label. */
    sheetTitle?: string;
    required?: boolean;
    disabled?: boolean;
    readOnly?: boolean;
    busy?: boolean;
    openOnFocus?: boolean;
    size?: SelectSize;
    density?: SelectDensity;
    readOnlyLabel?: string;
    renderLeading?: (
      item: SelectItemDescriptor<Key>,
      props: ComboboxLeadingRenderProps,
    ) => ReactNode;
    /** Localized accessible name for clearing the committed selection/query. */
    clearLabel: string;
    /** Localized accessible name for dismissing the result list. */
    dismissLabel: string;
    /** Optional localized name for the result region; defaults neutrally to label. */
    resultsAccessibilityLabel?: string;
    /** Canonical layout-only placement. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
  }>;

/**
 * How long focus events are ignored after a result is chosen. It covers the
 * modal teardown in which iOS restores first responder; a real tap comes later.
 */
const comboboxRefocusGuardMs = 600;

/** Editable Native combobox with sectioned async results and teardown-safe commits. */
export function Combobox<
  Key extends string = string,
  SectionKey extends string = string,
>({
  label,
  accessibilityLabel,
  items,
  sections,
  source: sourceProp,
  selectedKey,
  defaultSelectedKey = null,
  selectedItem,
  onSelectionChange,
  inputValue,
  defaultInputValue,
  onInputValueChange,
  open,
  defaultOpen = false,
  onOpenChange,
  onCommit,
  onCommitAfterDismiss,
  onDismiss,
  filtering = comboboxBehaviorDefaults.filtering,
  queryValue,
  resultQuery,
  asyncState,
  loading = false,
  emptyMessage,
  loadingMessage,
  loadingMoreMessage,
  errorMessage,
  promptMessage,
  minimumQueryLength = 0,
  onRetry,
  retryLabel,
  description,
  error,
  placeholder,
  openHint,
  sheetTitle,
  required = false,
  disabled = false,
  readOnly = false,
  busy = false,
  openOnFocus = true,
  size = comboboxRecipe.defaults.size,
  density = comboboxRecipe.defaults.density,
  readOnlyLabel,
  renderLeading,
  clearLabel,
  dismissLabel,
  resultsAccessibilityLabel,
  layoutStyle,
  ...modalProps
}: ComboboxProps<Key, SectionKey>) {
  assertNoRemovedStyleProps("Combobox", modalProps, ["style"]);

  const providedSources = [sourceProp, items, sections].filter(
    (candidate) => candidate !== undefined,
  ).length;
  if (providedSources !== 1) {
    throw new TypeError("Combobox requires exactly one of source, items, or sections");
  }
  const source = useMemo<SelectCollectionSource<Key, SectionKey>>(() => {
    if (sourceProp) return sourceProp;
    if (sections) return { sections };
    return { items: items ?? [] };
  }, [items, sections, sourceProp]);
  validateCollection(source);
  const collectionItems = flattenCollectionItems(source) as readonly SelectItemDescriptor<Key>[];
  if (!emptyMessage.trim() || !loadingMessage.trim()) {
    throw new TypeError("Combobox state messages must not be empty");
  }
  if (openHint !== undefined && !openHint.trim()) {
    throw new TypeError("Combobox openHint must not be empty");
  }
  if (sheetTitle !== undefined && !sheetTitle.trim()) {
    throw new TypeError("Combobox sheetTitle must not be empty");
  }
  if (!Number.isInteger(minimumQueryLength) || minimumQueryLength < 0) {
    throw new RangeError("Combobox minimumQueryLength must be a non-negative integer");
  }

  const accessibleName = resolveControlAccessibleName(label, accessibilityLabel, "Combobox");
  const theme = useHjmNativeTheme();
  const { colors, environment, tokens } = theme;
  const [committedKey, setCommittedKey] = useControllableState<Key | null>({
    ...(selectedKey === undefined ? {} : { value: selectedKey }),
    defaultValue: defaultSelectedKey,
    ...(onSelectionChange === undefined ? {} : { onChange: onSelectionChange }),
  });
  // A refreshed list may drop the item that was chosen from an earlier one. The selection stands with the item it had.
  const lastCommittedItem = useRef<SelectItemDescriptor<Key> | null>(null);
  const isListed = committedKey !== null && collectionItems.some((item) => item.id === committedKey);
  // The choice itself, because the list may drop the item in the same update that commits its key.
  const [chosenItem, setChosenItem] = useState<SelectItemDescriptor<Key> | null>(null);
  const retainedItem = isListed || committedKey === null
    ? undefined
    : [lastCommittedItem.current, chosenItem].find((item) => item?.id === committedKey) ?? undefined;
  const snapshot = selectedItem ?? retainedItem;
  if (committedKey !== null && !isListed && snapshot?.id !== committedKey) {
    throw new RangeError(`Combobox selectedKey needs a matching item snapshot: ${committedKey}`);
  }
  const committedItem = resolveComboboxSelectedItem(source, committedKey, snapshot);
  useLayoutEffect(() => { lastCommittedItem.current = committedItem; });
  const inputControlled = inputValue !== undefined;
  const [inputControlledAtMount] = useState(inputControlled);
  if (inputControlled !== inputControlledAtMount) {
    throw new Error("HJM components cannot switch between controlled and uncontrolled state");
  }
  const [innerQuery, setInnerQuery] = useState(defaultInputValue ?? committedItem?.label ?? "");
  const query = inputValue ?? innerQuery;
  const setQuery = (next: string) => {
    setInnerQuery(next);
    onInputValueChange?.(next);
  };
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);
  const visible = open ?? uncontrolledOpen;
  const [inputFocused, setInputFocused] = useState(false);
  const [typed, setTyped] = useState(false);
  // React Native reports no composition events, so a search counts as an edit until its editor and sheet are left.
  const searching = typed && (visible || inputFocused);
  const [inputSync, setInputSync] = useState<ComboboxInputSync>(() => ({
    key: committedKey,
    label: committedItem?.label ?? null,
    pending: false,
  }));
  const synced = resolveComboboxInputSync(
    inputSync,
    { key: committedKey, label: committedItem?.label ?? null },
    // Typing here never drops the selection, so an emptied key is always the owner's and waits like any other.
    { value: query, typed: false, editing: searching },
  );
  if (synced.sync !== inputSync) {
    setInputSync(synced.sync);
    // The owner made this change, so it is not reported back as input; a controlled inputValue stays the owner's.
    if (synced.value !== query) setInnerQuery(synced.value);
  }
  if (typed && !searching) setTyped(false);
  const requestOpen = useCallback((next: boolean, reason: SelectOpenChangeReason) => {
    if (next === visible) return;
    openedByRef.current = next ? reason : null;
    if (open === undefined) setUncontrolledOpen(next);
    onOpenChange?.(next, reason);
  }, [onOpenChange, open, visible]);
  const [activeIndex, setActiveIndex] = useState(-1);
  // The results sheet covers the field, so the sheet carries the same query editor and typing goes on there.
  const sheetInputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const openedByRef = useRef<SelectOpenChangeReason | null>(null);
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const refocusGuardRef = useRef(false);
  const refocusGuardTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    // The guard goes with the timer that would have ended it: a hidden Activity comes back with the same refs.
    if (refocusGuardTimer.current !== null) { clearTimeout(refocusGuardTimer.current); refocusGuardRef.current = false; }
  }, []);
  const optionRefs = useRef(new Map<Key, ComponentRef<typeof View>>());
  const modalDismiss = useAfterSheetDismiss(visible);
  const normalizedQuery = query.trim().toLocaleLowerCase();
  const resultsAreCurrent = filtering !== "external" ||
    isComboboxResultCurrent(queryValue ?? query, resultQuery ?? query);
  const filteredItems = useMemo(
    () =>
      filtering === "external"
        ? collectionItems
        : collectionItems.filter((item) =>
            `${item.label} ${item.textValue}`.toLocaleLowerCase().includes(normalizedQuery),
          ),
    [collectionItems, filtering, normalizedQuery],
  );
  const resolvedAsyncState: AsyncCollectionState = asyncState ??
    (loading ? { status: "loading", message: loadingMessage } : { status: "idle" });
  const sizeContract = comboboxRecipe.sizes[size];
  const densityContract = comboboxRecipe.density[density];
  const inputTypography = theme.tokens.typography[sizeContract.textVariant];
  const inputTextScaleProps = resolveNativeTextScaleProps(theme.textScaling, {
    ...resolveNativeFontStyle(theme.tokens.fontFamily.ui),
    color: colors.text,
    flex: 1,
    fontSize: inputTypography.fontSize,
    fontWeight: inputTypography.fontWeight,
    ...singleLineEditorLineHeight(inputTypography.lineHeight),
    // The frame owns the height; the editor fills what its border leaves (a full minHeight here made the frame 46).
    minHeight: sizeContract.minHeight - 2 * fieldRecipe.borderWidth,
    // The frame owns the inset; Android adds its own to an editor that states none.
    paddingHorizontal: 0,
    textAlign: logicalTextAlign(environment.direction),
    ...webEditorReset,
  });
  // The query input is a text editor, so it takes the field focus treatment (useFieldControlFrame); Select and
  // DatePicker triggers on Native are touch targets and show none.
  const [sheetInputFocused, setSheetInputFocused] = useState(false);
  const sheetFrame = useFieldControlFrame({ focused: sheetInputFocused, minHeight: sizeContract.minHeight, paddingHorizontal: sizeContract.paddingHorizontal });
  const frame = useFieldControlFrame({ focused: inputFocused && !disabled, invalid: Boolean(error), minHeight: sizeContract.minHeight, paddingHorizontal: sizeContract.paddingHorizontal, inside: Boolean(label) });
  // Under its label the field's own editor is one line of the value. The sheet's editor has no label and keeps its size.
  const insideTypography = theme.tokens.typography[fieldRecipe.inside.textVariant];
  const frameTextScaleProps = label ? resolveNativeTextScaleProps(theme.textScaling, {
    ...resolveNativeFontStyle(theme.tokens.fontFamily.ui),
    color: colors.text,
    fontSize: insideTypography.fontSize,
    fontWeight: insideTypography.fontWeight,
    ...singleLineEditorLineHeight(insideTypography.lineHeight),
    minHeight: Math.ceil(insideTypography.lineHeight * theme.textScaling.scale),
    paddingHorizontal: 0,
    paddingVertical: 0,
    textAlign: logicalTextAlign(environment.direction),
    ...webEditorReset,
  }) : inputTextScaleProps;
  // The options stand under the sheet's own field, so their text starts where its text does: inside its stroke and inset.
  // Select has no field in its sheet and keeps the collection inset.
  const optionInset = sizeContract.paddingHorizontal + fieldRecipe.borderWidth;
  const close = useCallback((reason: SelectOpenChangeReason, after?: PendingDismissAction) => {
    // Closing ends the edit. iOS hands first responder back to the field when the modal dismisses, which reopened the
    // keyboard over the committed value (2026-09-30 audit) and, through onFocus, the sheet itself. Blur now and again
    // once the modal is gone; the field keeps accessibility focus, only the IME goes away, and the guard swallows focus
    // events until the dismissal has settled. Typing resumes on tap.
    refocusGuardRef.current = true;
    sheetInputRef.current?.blur?.();
    inputRef.current?.blur?.();
    modalDismiss.queue(async (left) => {
      inputRef.current?.blur?.();
      if (!left) focusAccessibleHost(inputRef.current);
      onDismiss?.(reason);
      if (!left) await after?.();
    });
    requestOpen(false, reason);
    setActiveIndex(-1);
  }, [modalDismiss, onDismiss, requestOpen]);
  // Every exit lets the guard go, also one that forgot its choice (useAfterSheetDismiss): released with the choice, a
  // sheet reopened while it closed and then closed by the product left the field unable to open it again.
  const onSheetGone: NonNullable<SheetProps["onDismissComplete"]> = (detail) => {
    if (refocusGuardRef.current) {
      if (refocusGuardTimer.current !== null) clearTimeout(refocusGuardTimer.current);
      refocusGuardTimer.current = setTimeout(() => {
        refocusGuardRef.current = false;
        refocusGuardTimer.current = null;
      }, comboboxRefocusGuardMs);
    }
    modalDismiss.onDismiss(detail);
  };
  useEffect(() => {
    if (visible && (disabled || readOnly)) close("programmatic");
  }, [close, disabled, readOnly, visible]);

  const firstEnabledIndex = () => filteredItems.findIndex((item) => !item.disabled);
  const lastEnabledIndex = () => {
    for (let index = filteredItems.length - 1; index >= 0; index -= 1) {
      if (!filteredItems[index]?.disabled) return index;
    }
    return -1;
  };
  const moveActive = (delta: 1 | -1) => {
    if (filteredItems.length === 0) return;
    let next = activeIndex;
    for (let offset = 0; offset < filteredItems.length; offset += 1) {
      next = (next + delta + filteredItems.length) % filteredItems.length;
      if (!filteredItems[next]?.disabled) {
        setActiveIndex(next);
        return;
      }
    }
  };
  const restoreCommittedQuery = () => {
    setQuery(committedItem?.label ?? "");
    setTyped(false);
  };
  const dismiss = (reason: SelectOpenChangeReason) => {
    restoreCommittedQuery();
    close(reason);
  };
  const commit = (item: SelectItemDescriptor<Key>) => {
    // Hidden async/prompt results cannot be selected by a hardware keyboard.
    if (item.disabled || disabled || readOnly || busy || !resultsAreCurrent
      || query.trim().length < minimumQueryLength
      || !["idle", "loadingMore"].includes(resolvedAsyncState.status)) return;
    setChosenItem(item);
    setCommittedKey(item.id);
    setQuery(item.label);
    setTyped(false);
    onCommit?.(item.id, "selection");
    close("selection", () => onCommitAfterDismiss?.(item.id, "selection"));
  };
  const clear = () => {
    setCommittedKey(null);
    setQuery("");
    setTyped(false);
    onCommit?.(null, "clear");
  };
  const focusOpenedSheet = () => {
    if (openedByRef.current === "trigger") { sheetInputRef.current?.focus?.(); return; }
    // Typing opened it: moving focus now would break a Hangul syllable being composed, so the editor stays where it is
    // and the sheet's copy shows the same text.
    if (openedByRef.current === "keyboard") return;
    const initial =
      (committedKey === null ? undefined : optionRefs.current.get(committedKey)) ??
      optionRefs.current.get(filteredItems.find((item) => !item.disabled)?.id as Key);
    focusAccessibleHost(initial);
  };
  const leading = committedItem && renderLeading ? renderLeading(committedItem, {
    placement: "trigger",
    selected: true,
    disabled: disabled || busy,
    color: resolveColorReference(comboboxRecipe.leading.color, theme.palette),
    size: glyph[sizeContract.glyph],
  }) : null;
  const queryTooShort = query.trim().length < minimumQueryLength;
  const viewStatus = queryTooShort
    ? "prompt"
    : !resultsAreCurrent || resolvedAsyncState.status === "loading"
      ? "loading"
      : resolvedAsyncState.status === "error"
        ? "error"
        : resolvedAsyncState.status === "empty" || filteredItems.length === 0
          ? "empty"
          : resolvedAsyncState.status === "loadingMore"
            ? "loadingMore"
            : "ready";
  const stateMessage = viewStatus === "prompt"
    ? promptMessage ?? emptyMessage
    : viewStatus === "loading"
      ? resolvedAsyncState.status === "loading" ? resolvedAsyncState.message : loadingMessage
      : viewStatus === "error"
        ? resolvedAsyncState.status === "error" ? resolvedAsyncState.message : errorMessage ?? emptyMessage
        : viewStatus === "empty"
          ? resolvedAsyncState.status === "empty" ? resolvedAsyncState.message : emptyMessage
          : viewStatus === "loadingMore"
            ? resolvedAsyncState.status === "loadingMore" ? resolvedAsyncState.message : loadingMoreMessage ?? loadingMessage
            : "";
  const filteredIds = new Set(filteredItems.map((item) => item.id));
  const renderOption = (item: SelectItemDescriptor<Key>, index: number) => {
    const checked = item.id === committedKey;
    const active = index === activeIndex;
    const itemDisabled = item.disabled === true || disabled || readOnly || busy || !resultsAreCurrent;
    const optionLeading = renderLeading?.(item, {
      placement: "option",
      selected: checked,
      disabled: itemDisabled,
      color: resolveColorReference(comboboxRecipe.optionLeading.color, theme.palette),
      size: glyph[comboboxRecipe.optionLeading.glyph],
    });
    return (
      <Pressable
        key={item.id}
        ref={(node) => {
          if (node) optionRefs.current.set(item.id, node);
          else optionRefs.current.delete(item.id);
        }}
        accessibilityHint={item.description}
        accessibilityLabel={item.label}
        accessibilityRole="radio"
        accessibilityState={{ checked, disabled: itemDisabled }}
        disabled={itemDisabled}
        onPress={() => commit(item)}
        // Shared selection treatments (selectionTreatmentContract): the committed option is the trailing check only, with
        // no fill or brand label (2026-12-08); the keyboard candidate or a press shows the `active` canvas fill.
        style={({ pressed }) => [
          minimumTargetStyle,
          {
            alignItems: "center",
            ...resolveActiveRowStyle(theme.palette, active || pressed),
            borderRadius: tokens.radius[densityContract.radius],
            direction: environment.direction,
            flexDirection: "row",
            gap: densityContract.gap,
            minHeight: densityContract.minHeight,
            opacity: itemDisabled ? comboboxRecipe.states.disabledOpacity : 1,
            paddingHorizontal: optionInset,
          },
        ]}
      >
        {optionLeading ? (
          <View accessibilityElementsHidden accessible={false} importantForAccessibility="no-hide-descendants">
            {optionLeading}
          </View>
        ) : null}
        <View style={{ flex: 1, gap: spacing.xxs, minWidth: 0 }}>
          <Text
              fontRole="ui" tone="body" variant={densityContract.label.textVariant}>{item.label}</Text>
          {item.description ? <Text tone="muted" variant={densityContract.description.textVariant}>{item.description}</Text> : null}
        </View>
        <ChosenMark selected={checked} />
      </Pressable>
    );
  };
  const handleKeyPress = (event: { nativeEvent: { key: string } }) => {
    if (disabled || readOnly || busy) return;
    const key = event.nativeEvent.key;
    if (key === "Escape") {
      dismiss("escape");
    } else if (key === "ArrowDown") {
      if (!visible) requestOpen(true, "keyboard");
      moveActive(1);
    } else if (key === "ArrowUp") {
      if (!visible) requestOpen(true, "keyboard");
      moveActive(-1);
    } else if (key === "Home") {
      setActiveIndex(firstEnabledIndex());
    } else if (key === "End") {
      setActiveIndex(lastEnabledIndex());
    } else if (key === "Enter" && visible && activeIndex >= 0) {
      const active = filteredItems[activeIndex];
      if (active) commit(active);
    }
  };
  // `affixMargin` of the frame it stands in: the 44 target lies over the border and the padding.
  const clearAction = (marginVertical: number) => query.length > 0 && !readOnly ? (
    <Pressable
      accessibilityLabel={clearLabel}
      accessibilityRole="button"
      disabled={disabled || busy || viewStatus === "loading"}
      onPress={clear}
      style={[minimumTargetStyle, { alignItems: "center", justifyContent: "center", marginVertical, marginEnd: -fieldActionOverhang(minimumTargetStyle.minWidth, glyph.sm) }]}
    >
      <LucideGlyph icon={X} size={glyph.sm} color={theme.colors.textMuted} />
    </Pressable>
  ) : null;
  let optionIndex = -1;
  const collection = source.sections ? source.sections.map((section) => {
    const visibleItems = section.items.filter((item) => filteredIds.has(item.id));
    if (visibleItems.length === 0) return null;
    return (
      <View key={section.id} accessibilityLabel={section.accessibilityLabel ?? section.label}>
        {section.label ? (
          <Text
            style={{
              color: resolveColorReference(comboboxRecipe.sectionLabel.color, theme.palette),
              paddingHorizontal: optionInset,
              paddingVertical: comboboxRecipe.sectionLabel.paddingVertical,
            }}
            variant={comboboxRecipe.sectionLabel.textVariant}
          >
            {section.label}
          </Text>
        ) : null}
        {visibleItems.map((item) => {
          optionIndex += 1;
          return renderOption(item, optionIndex);
        })}
      </View>
    );
  }) : filteredItems.map(renderOption);

  const editor = (
    <TextInput
      keyboardAppearance={theme.environment.theme}
      {...fieldCaretProps(colors)}
      {...frameTextScaleProps}
      ref={inputRef}
      accessibilityHint={readOnly
        ? readOnlyLabel
        : [error ?? description, openHint].filter(Boolean).join(". ") || undefined}
      accessibilityLabel={accessibleName}
      accessibilityRole="combobox"
      accessibilityState={{
        busy: busy || viewStatus === "loading" || viewStatus === "loadingMore",
        disabled: disabled || readOnly || busy,
        expanded: visible,
      }}
      editable={!disabled && !readOnly && !busy}
      onChangeText={(next) => {
        setQuery(next);
        setTyped(true);
        setActiveIndex(-1);
        if (!visible && !readOnly) requestOpen(true, "keyboard");
      }}
      onFocus={() => {
        if (refocusGuardRef.current) {
          inputRef.current?.blur?.();
          return;
        }
        setInputFocused(true);
        if (openOnFocus && !disabled && !readOnly && !busy) requestOpen(true, "trigger");
      }}
      onBlur={() => setInputFocused(false)}
      onKeyPress={handleKeyPress}
      placeholder={placeholder}
      placeholderTextColor={colors.textSub}
      value={query}
    />
  );
  return (
    <View style={[{ gap: spacing.xs }, layoutStyle]}>
      {/* fieldRecipe.disabledScope: the input frame fades with the label in it, the support text does not. comboboxRecipe
          has no amount, so the field default applies; before 2026-10-06 a disabled Native Combobox did not dim at all. */}
      <View
        {...fieldFramePress(Boolean(label) && !disabled && !readOnly && !busy, inputRef)}
        style={{
          ...frame.style,
          opacity: disabled ? fieldRecipe.disabledOpacity : 1,
        }}
      >
        {leading ? (
          <View accessibilityElementsHidden accessible={false} importantForAccessibility="no-hide-descendants">
            {leading}
          </View>
        ) : null}
        {label ? <FieldInsideColumn label={label} color={frame.labelColor} required={required}>{editor}</FieldInsideColumn> : editor}
        {clearAction(frame.affixMargin) ?? (
          // An empty field looked like one to type in, though touching it opens the sheet; the arrow says so, as on Select
          // and Web. The editor beside it already carries the name and the action.
          <Pressable accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
            disabled={disabled || readOnly || busy} onPress={() => requestOpen(true, "trigger")}
            style={[minimumTargetStyle, { alignItems: "center", justifyContent: "center", marginVertical: frame.affixMargin, marginEnd: -fieldActionOverhang(minimumTargetStyle.minWidth, glyph.sm) }]}>
            <ChevronGlyph direction="down" size={glyph.sm} color={theme.colors.textMuted} />
          </Pressable>
        )}
        {frame.ring}
      </View>
      <FieldMessage {...(error === undefined ? {} : { error })} {...(description === undefined ? {} : { supportText: description })} />

      <Sheet
        {...modalProps}
        open={visible}
        title={sheetTitle ?? label ?? accessibleName}
        closeLabel={dismissLabel}
        onOpenChange={(next, detail) => { if (!next) dismiss(collectionDismissReason(detail.reason)); }}
        onDismissComplete={onSheetGone}
        onShow={focusOpenedSheet}
      >
          <View style={{ ...sheetFrame.style, flexShrink: 0 }}>
            <TextInput
              keyboardAppearance={theme.environment.theme}
              {...fieldCaretProps(colors)}
              {...inputTextScaleProps}
              ref={sheetInputRef}
              accessibilityLabel={accessibleName}
              accessibilityRole="search"
              editable={!disabled && !readOnly && !busy}
              onChangeText={(next) => { setQuery(next); setTyped(true); setActiveIndex(-1); }}
              onFocus={() => setSheetInputFocused(true)}
              onBlur={() => setSheetInputFocused(false)}
              onKeyPress={handleKeyPress}
              placeholder={placeholder}
              placeholderTextColor={colors.textSub}
              value={query}
            />
            {clearAction(sheetFrame.affixMargin)}
            {sheetFrame.ring}
          </View>
          <View accessibilityLabel={resultsAccessibilityLabel ?? accessibleName} accessibilityRole="radiogroup" style={{ flexShrink: 1 }}>
            {viewStatus === "loading" || viewStatus === "prompt" || viewStatus === "error" || viewStatus === "empty" ? (
              <View accessibilityLabel={viewStatus === "loading" ? stateMessage : undefined} accessibilityRole={viewStatus === "loading" ? "progressbar" : undefined} style={{ alignItems: "center", gap: spacing.sm, justifyContent: "center", minHeight: comboboxRecipe.stateMessage.minHeight }}>
                {viewStatus === "loading" ? <ActivityIndicator /> : null}
                {viewStatus !== "loading" ? <Text
                  accessibilityLiveRegion={viewStatus === "error" ? "assertive" : "polite"}
                  accessibilityRole={viewStatus === "error" ? "alert" : undefined}
                  tone={viewStatus === "error" ? "danger" : "muted"}
                >
                  {stateMessage}
                </Text> : null}
                {viewStatus === "error" && onRetry ? (
                  <Button onPress={onRetry} tone="secondary">{retryLabel ?? dismissLabel}</Button>
                ) : null}
              </View>
            ) : (
              <SheetScrollView keyboardShouldPersistTaps="handled">
                {collection}
                {viewStatus === "loadingMore" ? (
                  <View accessibilityLabel={stateMessage || loadingMoreMessage || loadingMessage} accessibilityRole="progressbar" accessibilityState={{ busy: true }} style={{ alignItems: "center", justifyContent: "center" }}>
                    <ActivityIndicator />
                  </View>
                ) : null}
              </SheetScrollView>
            )}
          </View>
      </Sheet>
    </View>
  );
}
