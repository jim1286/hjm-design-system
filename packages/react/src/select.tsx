"use client";

import { fieldGlyphSize } from "./internal/field-end.js";
import { exitingProps, useOverlayMotion } from "./internal/overlay-origin-motion.js";
import { useOptionalHjmTheme } from "./provider.js";
import { layer } from "@hjmds/design-contracts/foundations";
import {
  getCollectionNavigationIntent,
  getCollectionNavigationTarget,
  getCollectionTypeaheadMatch,
  reconcileSelectSelection,
  resolveCollectionItem,
  resolveSelectSelectedItem,
  validateCollection,
  type SelectCollectionSectionDescriptor,
  type SelectCollectionSource,
  type SelectOpenChangeReason,
} from "@hjmds/design-contracts/components/collection";
import {
  resolveControlAccessibleName,
  selectBehaviorDefaults,
  type AsyncCollectionState,
  type SelectItemDescriptor,
  type WebKeyboardKey,
} from "@hjmds/design-contracts/behaviors";
import {
  iconRecipe,
  selectRecipe,
  type SelectDensity,
  type SelectSize,
  menuRecipe,
} from "@hjmds/design-contracts/recipes";
import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type FocusEvent,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
} from "react";
import { classNames, useControllableState } from "./internal.js";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import {
  AnchoredPortal,
  useAnchoredPopup,
  type AnchoredPopupAlign,
} from "./portal.js";
import { FieldError } from "./internal/field-error.js";
import { ChevronDown } from "lucide";
import { LucideGlyph } from "./internal/lucide-glyph.js";
import { ChosenMark } from "./internal/chosen-mark.js";

export type SelectItem<Key extends string = string> = SelectItemDescriptor<Key>;
export type SelectSection<
  Key extends string = string,
  SectionKey extends string = string,
> = SelectCollectionSectionDescriptor<Key, SectionKey>;

export type SelectLeadingRenderProps = Readonly<{
  color: "currentColor";
  size: number;
}>;

export type SelectOptionLeadingRenderProps = SelectLeadingRenderProps & Readonly<{
  selected: boolean;
  highlighted: boolean;
  disabled: boolean;
}>;

const emptySelectionKey = Symbol("hjm-select-empty-selection");
type SelectHighlightKey<Key extends string> = Key | typeof emptySelectionKey;

type SelectSourceProps<Key extends string, SectionKey extends string> =
  SelectCollectionSource<Key, SectionKey>;

type SelectSelectionProps<Key extends string> =
  | Readonly<{
      selectedKey: Key | null;
      defaultSelectedKey?: never;
      onSelectionChange(key: Key | null): void;
    }>
  | Readonly<{
      selectedKey?: never;
      defaultSelectedKey?: Key | null;
      onSelectionChange?: (key: Key | null) => void;
    }>;

type SelectOpenProps =
  | Readonly<{
      open: boolean;
      defaultOpen?: never;
      onOpenChange(open: boolean, reason: SelectOpenChangeReason): void;
    }>
  | Readonly<{
      open?: never;
      defaultOpen?: boolean;
      onOpenChange?: (open: boolean, reason: SelectOpenChangeReason) => void;
    }>;

type SelectLabelProps =
  | Readonly<{ label: string; accessibilityLabel?: string }>
  | Readonly<{ label?: never; accessibilityLabel: string }>;

type SelectBaseProps<Key extends string> = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  | "aria-label"
  | "children"
  | "defaultValue"
  | "onChange"
  | "role"
  | "value"
> &
  Readonly<{
    description?: ReactNode;
    error?: ReactNode;
    /** Localized text shown when no item is selected. */
    placeholder: string;
    /** Localized label for the nullable empty-selection option. */
    emptySelectionLabel: string;
    asyncState?: AsyncCollectionState;
    selectedItem?: SelectItemDescriptor<Key>;
    disallowEmptySelection?: boolean;
    loop?: boolean;
    /** Locks interaction without removing the trigger from the focus order. */
    busy?: boolean;
    readOnly?: boolean;
    required?: boolean;
    size?: SelectSize;
    density?: SelectDensity;
    /** Logical listbox alignment against the trigger; automatically mirrors in RTL. */
    align?: AnchoredPopupAlign;
    fieldClassName?: string;
    /**
     * Canonical layout-only placement on the field frame. `style` keeps going to
     * the trigger button, where it always went, so existing callers do not move.
     */
    layoutStyle?: HjmCompositionStyleProp;
    portalContainer?: HTMLElement;
    locale?: string | readonly string[];
    renderLeading?: (
      item: SelectItemDescriptor<Key> | null,
      appearance: SelectLeadingRenderProps,
    ) => ReactNode;
    renderOptionLeading?: (
      item: SelectItemDescriptor<Key>,
      appearance: SelectOptionLeadingRenderProps,
    ) => ReactNode;
    /**
     * `multiple` keeps the listbox open and toggles each committed option; the trigger lists every chosen label.
     * Same contract as Native (2026-11-04, a baseball app's metric charts pick any number of stats in one field).
     */
    selectionMode?: SelectSelectionMode;
    selectedKeys?: ReadonlySet<Key>;
    defaultSelectedKeys?: ReadonlySet<Key>;
    onSelectedKeysChange?: (keys: ReadonlySet<Key>) => void;
    /** Trigger text for several chosen items; defaults to their labels joined with ", ". */
    formatSelectedLabels?: (items: readonly SelectItemDescriptor<Key>[]) => string;
  }>;

export type SelectSelectionMode = "single" | "multiple";

export type SelectProps<
  Key extends string = string,
  SectionKey extends string = string,
> = SelectBaseProps<Key> &
  SelectSourceProps<Key, SectionKey> &
  SelectSelectionProps<Key> &
  SelectOpenProps &
  SelectLabelProps;

function SelectInner<Key extends string, SectionKey extends string>(
  props: SelectProps<Key, SectionKey>,
  forwardedRef: React.ForwardedRef<HTMLButtonElement>,
) {
  const {
    items,
    sections,
    label,
    accessibilityLabel,
    description,
    error,
    placeholder,
    emptySelectionLabel,
    asyncState = { status: "idle" },
    selectedItem,
    disallowEmptySelection = selectBehaviorDefaults.disallowEmptySelection,
    loop = selectBehaviorDefaults.loop,
    busy = false,
    readOnly = false,
    size = selectRecipe.defaults.size,
    density = selectRecipe.defaults.density,
    align = "start",
    fieldClassName,
    layoutStyle,
    portalContainer,
    locale,
    renderLeading,
    renderOptionLeading,
    selectionMode = "single",
    selectedKeys,
    defaultSelectedKeys,
    onSelectedKeysChange,
    formatSelectedLabels,
    className,
    id: idProp,
    name,
    disabled = false,
    required = false,
    selectedKey: selectedKeyProp,
    defaultSelectedKey,
    onSelectionChange,
    open: openProp,
    defaultOpen = false,
    onOpenChange,
    onClick,
    onFocus,
    onBlur,
    onKeyDown,
    ...buttonProps
  } = props;
  const source: SelectCollectionSource<Key, SectionKey> = sections === undefined
    ? { items: items ?? [] }
    : { sections };
  validateCollection(source);
  const accessibleName = resolveControlAccessibleName(
    label,
    accessibilityLabel,
    "Select",
  );
  if (placeholder.trim().length === 0) throw new TypeError("Select placeholder must not be empty");
  if (emptySelectionLabel.trim().length === 0) {
    throw new TypeError("Select emptySelectionLabel must not be empty");
  }
  const flatItems = source.sections
    ? source.sections.flatMap((section) => section.items)
    : source.items;
  if (
    flatItems.length === 0 &&
    (asyncState.status === "idle" || asyncState.status === "loadingMore")
  ) {
    throw new TypeError("Select requires options unless its async state is transient or empty");
  }
  const initialSelectionRef = useRef<Readonly<{ value: Key | null }> | null>(null);
  if (initialSelectionRef.current === null) {
    initialSelectionRef.current = {
      value: reconcileSelectSelection(
        source,
        selectedKeyProp ?? defaultSelectedKey ?? null,
        {
        disallowEmptySelection,
        asyncState,
        ...(selectedItem === undefined ? {} : { selectedItem }),
        },
      ),
    };
  }
  const [storedSelectedKey, setSelectedKey] = useControllableState<Key | null>({
    ...(selectedKeyProp === undefined ? {} : { value: selectedKeyProp }),
    defaultValue: initialSelectionRef.current.value,
    ...(onSelectionChange === undefined ? {} : { onChange: onSelectionChange }),
  });
  const reconciledSelectedKey = reconcileSelectSelection(source, storedSelectedKey, {
    disallowEmptySelection,
    asyncState,
    ...(selectedItem === undefined ? {} : { selectedItem }),
  });
  const reconciliationRequestRef = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (storedSelectedKey === reconciledSelectedKey) {
      reconciliationRequestRef.current = undefined;
      return;
    }
    const token = `${storedSelectedKey ?? "<empty>"}->${reconciledSelectedKey ?? "<empty>"}`;
    if (reconciliationRequestRef.current === token) return;
    reconciliationRequestRef.current = token;
    setSelectedKey(reconciledSelectedKey);
  }, [reconciledSelectedKey, setSelectedKey, storedSelectedKey]);
  const resolvedSelectedItem = resolveSelectSelectedItem(
    source,
    reconciledSelectedKey,
    selectedItem !== undefined && selectedItem.id === reconciledSelectedKey
      ? selectedItem
      : undefined,
  );

  const multiple = selectionMode === "multiple";
  if (multiple && (selectedKeyProp !== undefined || defaultSelectedKey !== undefined)) {
    throw new TypeError("Select selectionMode=\"multiple\" uses selectedKeys, not selectedKey");
  }
  const [chosenKeys, setChosenKeys] = useControllableState<ReadonlySet<Key>>({
    ...(selectedKeys === undefined ? {} : { value: selectedKeys }),
    defaultValue: defaultSelectedKeys ?? new Set<Key>(),
    ...(onSelectedKeysChange === undefined ? {} : { onChange: onSelectedKeysChange }),
  });
  // Collection order, not press order, so the trigger text stays stable as options toggle.
  const chosenItems = multiple ? flatItems.filter((item) => chosenKeys.has(item.id)) : [];
  const triggerText = multiple
    ? chosenItems.length === 0
      ? null
      : formatSelectedLabels?.(chosenItems) ?? chosenItems.map((item) => item.selectedLabel ?? item.label).join(", ")
    : resolvedSelectedItem?.selectedLabel ?? resolvedSelectedItem?.label ?? null;

  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const openControlled = openProp !== undefined;
  const open = openControlled ? openProp : internalOpen;
  const pendingOpenRequestRef = useRef<boolean | undefined>(undefined);
  useEffect(() => {
    if (pendingOpenRequestRef.current === open) pendingOpenRequestRef.current = undefined;
  }, [open]);
  const changeOpen = useCallback(
    (nextOpen: boolean, reason: SelectOpenChangeReason) => {
      if (nextOpen === open || pendingOpenRequestRef.current === nextOpen) return;
      pendingOpenRequestRef.current = nextOpen;
      if (!openControlled) setInternalOpen(nextOpen);
      onOpenChange?.(nextOpen, reason);
      if (openControlled && nextOpen) {
        queueMicrotask(() => {
          if (pendingOpenRequestRef.current === true) {
            pendingOpenRequestRef.current = undefined;
          }
        });
      }
    },
    [onOpenChange, open, openControlled],
  );

  useEffect(() => {
    // A field locked while open must stop presenting an actionable option list.
    if (open && (disabled || readOnly)) changeOpen(false, "programmatic");
  }, [changeOpen, disabled, open, readOnly]);

  const generatedId = useId().replaceAll(":", "");
  const controlId = idProp ?? `hjm-select-${generatedId}`;
  const listboxId = `${controlId}-listbox`;
  const descriptionId = `${controlId}-description`;
  const errorId = `${controlId}-error`;
  const optionId = (key: Key) =>
    `${controlId}-option-${flatItems.findIndex((item) => item.id === key)}`;
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const listboxRef = useRef<HTMLDivElement | null>(null);
  const [listboxNode, setListboxNode] = useState<HTMLDivElement | null>(null);
  const optionRefs = useRef(new Map<SelectHighlightKey<Key>, HTMLDivElement>());
  const typeaheadRef = useRef({ value: "", time: 0 });
  const restoreFocusRef = useRef(false);
  const showOptions = asyncState.status === "idle" || asyncState.status === "loadingMore";
  // Multiple selection is empty when nothing is checked, so it has no separate empty entry.
  const emptySelectionAvailable = !multiple && !disallowEmptySelection && showOptions;
  const selectionItemInSource = resolveCollectionItem(source, reconciledSelectedKey);
  const initialHighlight = selectionItemInSource && !selectionItemInSource.disabled
    ? selectionItemInSource.id
    : reconciledSelectedKey === null && emptySelectionAvailable
      ? emptySelectionKey
      : getCollectionNavigationTarget(source, null, "first", loop) ?? null;
  const [highlightedKey, setHighlightedKey] = useState<SelectHighlightKey<Key> | null>(
    initialHighlight,
  );
  const highlightedItem = showOptions && highlightedKey !== emptySelectionKey
    ? resolveCollectionItem(source, highlightedKey)
    : null;
  const activeKey: SelectHighlightKey<Key> | null = highlightedItem && !highlightedItem.disabled
    ? highlightedItem.id
    : highlightedKey === emptySelectionKey && emptySelectionAvailable
      ? emptySelectionKey
      : null;
  const activeOptionId = activeKey === emptySelectionKey
    ? `${controlId}-option-empty`
    : activeKey === null
      ? undefined
      : optionId(activeKey);
  const popupPosition = useAnchoredPopup(triggerRef, listboxNode, {
    align,
    // Offset and edge padding come from selectRecipe.popover (2026-10-06 follow-up); the helper
    // default edge padding 16 disagreed with the recipe's collisionPadding 8.
    gap: selectRecipe.popover.sideOffset,
    viewportPadding: selectRecipe.popover.collisionPadding,
    matchAnchorWidth: true,
    zIndex: layer.dropdown,
  });
  const theme = useOptionalHjmTheme();
  const { visible, setNode: setMotionNode } = useOverlayMotion(open, {
    kind: "menu", reduced: theme?.environment.reducedMotion, ready: popupPosition.style.visibility === "visible",
  });
  const setListboxRef = useCallback((node: HTMLDivElement | null) => {
    listboxRef.current = node;
    setListboxNode(node);
    setMotionNode(node);
  }, [setMotionNode]);

  useEffect(() => {
    if (!open) {
      if (restoreFocusRef.current) {
        restoreFocusRef.current = false;
        queueMicrotask(() => triggerRef.current?.focus());
      }
      return;
    }
    if (activeKey === null && showOptions) setHighlightedKey(initialHighlight);
  }, [activeKey, initialHighlight, open, showOptions]);
  useEffect(() => {
    if (open && activeKey !== null) {
      optionRefs.current.get(activeKey)?.scrollIntoView({ block: "nearest" });
    }
  }, [activeKey, open]);
  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !rootRef.current?.contains(event.target) &&
        !listboxRef.current?.contains(event.target)
      ) {
        changeOpen(false, "outside");
      }
    };
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [changeOpen, open]);

  const openWithIntent = (intent: "first" | "last" = "first") => {
    if (disabled || busy || readOnly) return;
    const selectedInSource = resolveCollectionItem(source, reconciledSelectedKey);
    const target = selectedInSource && !selectedInSource.disabled
      ? selectedInSource.id
      : reconciledSelectedKey === null && emptySelectionAvailable
        ? emptySelectionKey
        // The empty-selection entry renders first in the listbox, so only the
        // "first" intent (Home/ArrowDown on a closed trigger) lands on it; "last"
        // (End/ArrowUp) must reach the last real option. The previous mapping sent
        // "last" to the empty entry, which contradicted DOM order. See issue #18.
        : intent === "first" && emptySelectionAvailable
          ? emptySelectionKey
          : getCollectionNavigationTarget(source, null, intent, loop) ?? null;
    setHighlightedKey(target);
    changeOpen(true, "keyboard");
  };
  const moveHighlight = (intent: "next" | "previous" | "first" | "last") => {
    const enabledKeys = flatItems
      .filter((item) => !item.disabled)
      .map((item) => item.id);
    const firstKey = enabledKeys[0];
    const lastKey = enabledKeys.at(-1);
    // Treat the empty-selection entry as the first row, matching DOM order. `loop`
    // only joins the two ends of the list: moving between the empty entry and the
    // first option is adjacency, not a wrap, so it stays loop-independent. The
    // previous code gated that "next" on `loop`, which trapped the arrow keys on the
    // empty entry for every Select using the defaults (disallowEmptySelection: false,
    // loop: false). See issue #18.
    if (emptySelectionAvailable) {
      if (intent === "first") {
        setHighlightedKey(emptySelectionKey);
        return;
      }
      if (activeKey === emptySelectionKey) {
        if (intent === "next") {
          if (firstKey !== undefined) setHighlightedKey(firstKey);
          return;
        }
        if (intent === "previous") {
          if (loop && lastKey !== undefined) setHighlightedKey(lastKey);
          return;
        }
        // intent === "last" falls through: the shared path picks the last option.
      } else {
        if (intent === "previous" && activeKey === firstKey) {
          setHighlightedKey(emptySelectionKey);
          return;
        }
        if (intent === "next" && activeKey === lastKey && loop) {
          setHighlightedKey(emptySelectionKey);
          return;
        }
      }
    }
    const target = getCollectionNavigationTarget(
      source,
      activeKey === emptySelectionKey ? null : activeKey,
      intent,
      loop,
    );
    if (target !== undefined) setHighlightedKey(target);
  };
  const commit = (key: SelectHighlightKey<Key>) => {
    if (key === emptySelectionKey) {
      if (disabled || busy || readOnly || !emptySelectionAvailable) return;
      setSelectedKey(null);
      restoreFocusRef.current = true;
      changeOpen(false, "selection");
      return;
    }
    const item = resolveCollectionItem(source, key);
    if (
      !item ||
      item.disabled ||
      disabled ||
      busy ||
      readOnly ||
      asyncState.status === "loading"
    ) return;
    if (multiple) {
      const next = new Set(chosenKeys);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      setChosenKeys(next);
      return;
    }
    setSelectedKey(key);
    restoreFocusRef.current = true;
    changeOpen(false, "selection");
  };
  const runTypeahead = (key: string) => {
    const now = Date.now();
    const previous = now - typeaheadRef.current.time < 500
      ? typeaheadRef.current.value
      : "";
    const combined = `${previous}${key}`;
    const query = new Set(combined.toLocaleLowerCase()).size === 1 ? key : combined;
    typeaheadRef.current = { value: combined, time: now };
    const match = getCollectionTypeaheadMatch(source, query, {
      startsAfterKey: activeKey === emptySelectionKey
        ? reconciledSelectedKey
        : activeKey ?? reconciledSelectedKey,
      ...(locale === undefined ? {} : { locale }),
    });
    if (match !== undefined) {
      setHighlightedKey(match);
      if (!open) changeOpen(true, "keyboard");
    }
  };
  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || disabled || busy || readOnly) return;
    const navigationIntent = getCollectionNavigationIntent(
      event.key as WebKeyboardKey,
    );
    if (navigationIntent !== undefined) {
      event.preventDefault();
      if (!open) {
        openWithIntent(
          navigationIntent === "previous" || navigationIntent === "last"
            ? "last"
            : "first",
        );
      }
      else moveHighlight(navigationIntent);
      return;
    }
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (!open) openWithIntent();
      else if (activeKey !== null) commit(activeKey);
    } else if (event.key === "Escape" && open) {
      event.preventDefault();
      restoreFocusRef.current = true;
      changeOpen(false, "escape");
    } else if (event.key === "Tab" && open) {
      changeOpen(false, "blur");
    } else if (
      event.key.length === 1 &&
      event.key !== " " &&
      !event.altKey &&
      !event.ctrlKey &&
      !event.metaKey
    ) {
      event.preventDefault();
      runTypeahead(event.key);
    }
  };
  const handleBlur = (event: FocusEvent<HTMLButtonElement>) => {
    onBlur?.(event);
    if (event.defaultPrevented) return;
    queueMicrotask(() => {
      if (
        open &&
        document.activeElement instanceof Node &&
        !rootRef.current?.contains(document.activeElement) &&
        !listboxRef.current?.contains(document.activeElement)
      ) changeOpen(false, "blur");
    });
  };
  const describedBy = [description ? descriptionId : undefined, error ? errorId : undefined].filter(Boolean).join(" ") || undefined;

  const renderOption = (item: SelectItemDescriptor<Key>) => {
    const selected = multiple ? chosenKeys.has(item.id) : item.id === reconciledSelectedKey;
    const active = item.id === activeKey;
    const leadingSize = iconRecipe.sizes[selectRecipe.optionLeading.glyph];
    const leading = renderOptionLeading?.(item, {
      selected,
      highlighted: active,
      disabled: item.disabled ?? false,
      color: "currentColor",
      size: leadingSize,
    });
    return (
      <div
        key={item.id}
        ref={(node) => {
          if (node) optionRefs.current.set(item.id, node);
          else optionRefs.current.delete(item.id);
        }}
        id={optionId(item.id)}
        role="option"
        // Shared selection treatments (selectionTreatmentContract): the chosen option is the trailing check only, and
        // `data-active` (keyboard candidate / pointer hover) draws the brand inset ring.
        className="hjm-select__option hjm-selection-row"
        aria-selected={selected}
        aria-disabled={item.disabled || undefined}
        data-state={item.disabled ? "disabled" : selected ? "selected" : "idle"}
        data-active={active || undefined}
        onMouseDown={(event) => event.preventDefault()}
        onMouseMove={() => {
          if (!item.disabled) setHighlightedKey(item.id);
        }}
        onClick={() => commit(item.id)}
      >
        {leading ? (
          <span className="hjm-select__option-leading" aria-hidden="true">
            {leading}
          </span>
        ) : null}
        <span className="hjm-select__option-copy">
          <span>{item.label}</span>
          {item.description ? (
            <span className="hjm-select__option-description">{item.description}</span>
          ) : null}
        </span>
        <ChosenMark selected={selected} className="hjm-select__check" />
      </div>
    );
  };

  const triggerLeadingSize = iconRecipe.sizes[selectRecipe.sizes[size].glyph];
  const triggerLeading = renderLeading?.(resolvedSelectedItem, {
    color: "currentColor",
    size: triggerLeadingSize,
  });

  return (
    <div
      ref={rootRef}
      className={classNames("hjm-field hjm-select", fieldClassName)}
      // fieldRecipe.disabledScope fades label and trigger; the amount is selectRecipe.states,
      // which Native already read (Web used the frame default 0.6 until 2026-10-06).
      style={disabled
        ? ({ ...layoutStyle, "--hjm-field-disabled-opacity": selectRecipe.states.disabledOpacity } as CSSProperties)
        : layoutStyle}
      data-state={disabled ? "disabled" : error ? "invalid" : open ? "focused" : "idle"}
      data-size={size}
      data-density={density}
      data-async-state={asyncState.status}
      data-busy={busy || undefined}
    >
      {label !== undefined ? (
        <label className="hjm-field__label" htmlFor={controlId}>
          {label}{required ? <span aria-hidden="true"> *</span> : null}
        </label>
      ) : null}
      <div className="hjm-select__anchor">
        <button
          {...buttonProps}
          ref={(node) => {
            triggerRef.current = node;
            if (typeof forwardedRef === "function") forwardedRef(node);
            else if (forwardedRef) forwardedRef.current = node;
          }}
          id={controlId}
          type="button"
          role="combobox"
          className={classNames("hjm-field__control hjm-select__trigger", className)}
          disabled={disabled}
          aria-disabled={busy || undefined}
          aria-label={accessibilityLabel ?? (label === undefined ? accessibleName : undefined)}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={open ? listboxId : undefined}
          aria-activedescendant={open ? activeOptionId : undefined}
          aria-busy={busy || asyncState.status === "loading" || asyncState.status === "loadingMore" || undefined}
          data-busy={busy || undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          aria-readonly={readOnly || undefined}
          aria-required={required || undefined}
          onFocus={onFocus}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
          onClick={(event) => {
            onClick?.(event);
            if (event.defaultPrevented || disabled || busy || readOnly) return;
            if (open) changeOpen(false, "trigger");
            else openWithIntent();
          }}
        >
          {triggerLeading ? (
            <span className="hjm-select__leading" aria-hidden="true">
              {triggerLeading}
            </span>
          ) : null}
          <span
            className="hjm-select__value"
            data-state={triggerText ? "selected" : "placeholder"}
          >
            {triggerText ?? placeholder}
          </span>
          {busy ? (
            <span className="hjm-select__busy-overlay" aria-hidden="true"><span className="hjm-select__busy-indicator" /></span>
          ) : (
            <span className="hjm-select__indicator" aria-hidden="true"><LucideGlyph node={ChevronDown} size={fieldGlyphSize} /></span>
          )}
        </button>
        {visible ? (
          <AnchoredPortal
            anchorRef={triggerRef}
            ssrFallback="inline"
            {...(portalContainer === undefined ? {} : { container: portalContainer })}
          >
            <div
              ref={setListboxRef}
              id={listboxId}
              role="listbox"
              {...exitingProps(open)}
              aria-label={accessibleName}
              aria-multiselectable={multiple || undefined}
              className="hjm-select__listbox"
              data-density={density}
              data-placement={popupPosition.placement}
              data-align={popupPosition.align}
              style={{ ...popupPosition.style, "--hjm-anchored-row-height": `${menuRecipe.presentations.anchored.rowHeight}px` } as CSSProperties}
            >
            {asyncState.status !== "idle" ? (
              <div
                className="hjm-select__message"
                role={asyncState.status === "error" ? "alert" : "status"}
              >
                {asyncState.status === "loading" || asyncState.status === "loadingMore" ? <span className="hjm-visually-hidden">{asyncState.message}</span> : asyncState.message}
              </div>
            ) : null}
            {/* Rendered before the options: with no selection the active descendant
                starts on this entry, and a trailing position made that starting point
                the bottom of the list, where ArrowDown has nowhere to go (issue #18).
                moveHighlight follows this DOM order. */}
            {emptySelectionAvailable ? (
              <div
                ref={(node) => {
                  if (node) optionRefs.current.set(emptySelectionKey, node);
                  else optionRefs.current.delete(emptySelectionKey);
                }}
                id={`${controlId}-option-empty`}
                role="option"
                className="hjm-select__option hjm-select__option--empty"
                aria-selected={reconciledSelectedKey === null}
                data-state={reconciledSelectedKey === null ? "selected" : "idle"}
                data-active={activeKey === emptySelectionKey || undefined}
                onMouseDown={(event) => event.preventDefault()}
                onMouseMove={() => setHighlightedKey(emptySelectionKey)}
                onClick={() => commit(emptySelectionKey)}
              >
                {emptySelectionLabel}
              </div>
            ) : null}
            {showOptions ? (
              source.sections ? source.sections.map((section) => {
                const sectionLabelId = `${controlId}-section-${section.id}`;
                return (
                  <div
                    key={section.id}
                    role="group"
                    aria-labelledby={section.label ? sectionLabelId : undefined}
                    aria-label={section.label ? undefined : section.accessibilityLabel}
                    className="hjm-select__section"
                  >
                    {section.label ? (
                      <div id={sectionLabelId} className="hjm-select__section-label">
                        {section.label}
                      </div>
                    ) : null}
                    {section.items.map(renderOption)}
                  </div>
                );
              }) : source.items.map(renderOption)
            ) : null}
            </div>
          </AnchoredPortal>
        ) : null}
      </div>
      {/* The hint stays beside an error, as Field does. */}
      {description ? (
        <div id={descriptionId} className="hjm-field__description">{description}</div>
      ) : null}
      <FieldError id={errorId} error={error} />
      {name ? multiple
        ? chosenItems.map((item) => <input key={item.id} type="hidden" name={name} value={item.id} />)
        : <input type="hidden" name={name} value={reconciledSelectedKey ?? ""} /> : null}
    </div>
  );
}

export const Select = forwardRef(SelectInner) as <
  Key extends string = string,
  SectionKey extends string = string,
>(
  props: SelectProps<Key, SectionKey> & RefAttributes<HTMLButtonElement>,
) => ReactElement | null;
