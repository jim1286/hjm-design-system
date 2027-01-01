"use client";

import {
  reconcileAgreementSelection,
  resolveAgreementState,
  toggleAgreementAll,
  toggleAgreementItem,
  validateAgreementDescriptor,
  type AgreementDescriptor,
  type AgreementState,
} from "@hjmds/design-contracts/components/agreement";
import { forwardRef, useEffect, useId, useMemo, useRef, type CSSProperties } from "react";
import { classNames, useControllableState } from "./internal.js";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import { CheckGlyph } from "./internal/lucide-glyph.js";
import { estimateTextAdvance } from "./internal/text-advance.js";

export type AgreementProps<Id extends string = string> = Readonly<{
  descriptor: AgreementDescriptor<Id>;
  checkedIds?: ReadonlySet<Id>;
  defaultCheckedIds?: ReadonlySet<Id>;
  onCheckedIdsChange?: (ids: ReadonlySet<Id>) => void;
  /** Fires the derived state on every change, for a submit button to read. */
  onStateChange?: (state: AgreementState<Id>) => void;
  /** Called when an item's full text is requested and it carries no href. */
  onDetail?: (id: Id) => void;
  /** Localized suffix marking a required row, supplied by the product. */
  requiredLabel: string;
  /** Localized suffix marking an optional row, supplied by the product. */
  optionalLabel: string;
  className?: string;
  /** Canonical layout-only placement on the root element. Controlled visual keys are excluded. */
  layoutStyle?: HjmCompositionStyleProp;
}>;

// Consent rows are multi-select, so they draw Checkbox's indicator; a 16px box with radius sm read as a radio dot.
function Mark({ state }: { state: boolean | "mixed" }) {
  return <span aria-hidden="true" className="hjm-choice__indicator" data-kind="checkbox" data-state={state === "mixed" ? "mixed" : state ? "checked" : "unchecked"}><CheckGlyph state={state} /></span>;
}

/**
 * Width at which every full-text link of the group fits beside its label. The stylesheet compares the list with it and
 * puts all links at the row's end or all under their labels, so the server's markup already has the final placement;
 * measuring in the browser moved them after hydration. Where the estimate falls short, the label wraps in its own place.
 */
function besideWidth<Id extends string>(descriptor: AgreementDescriptor<Id>, requiredLabel: string, optionalLabel: string): string {
  const rows = descriptor.items.flatMap((item) => item.detail === undefined ? [] : [
    `${estimateTextAdvance(item.label).toFixed(2)} * var(--hjm-type-body-size) + ${estimateTextAdvance((item.required ? requiredLabel : optionalLabel) + item.detail.label).toFixed(2)} * var(--hjm-type-label-size)`,
  ]);
  return rows.length === 0 ? "0px" : `max(${rows.join(", ")})`;
}

export const Agreement = forwardRef(function Agreement<Id extends string = string>(
  {
    descriptor,
    checkedIds: controlledChecked,
    defaultCheckedIds,
    onCheckedIdsChange,
    onStateChange,
    onDetail,
    requiredLabel,
    optionalLabel,
    className,
    layoutStyle,
  }: AgreementProps<Id>,
  forwardedRef: React.Ref<HTMLDivElement>,
) {
  validateAgreementDescriptor(descriptor);
  const [rawChecked, setChecked] = useControllableState<ReadonlySet<Id>>({
    ...(controlledChecked === undefined ? {} : { value: controlledChecked }),
    defaultValue: defaultCheckedIds ?? new Set<Id>(),
    ...(onCheckedIdsChange === undefined ? {} : { onChange: onCheckedIdsChange }),
  });
  // An item that left the list must not keep an orphan consent behind it.
  const checked = useMemo(
    () => reconcileAgreementSelection(descriptor, rawChecked),
    [descriptor, rawChecked],
  );
  const state = resolveAgreementState(descriptor, checked);
  const id = `${useId().replaceAll(":", "")}-agreement`;

  // Persist removed consent IDs so reinserting a row cannot silently consent again.
  useEffect(() => {
    if (controlledChecked === undefined && checked !== rawChecked) setChecked(checked);
  }, [checked, controlledChecked, rawChecked, setChecked]);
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
    setChecked(next);
  };

  return (
    <div
      ref={forwardedRef}
      role="group"
      aria-label={descriptor.accessibilityLabel}
      style={layoutStyle}
      className={classNames("hjm-agreement", className)}
    >
      {/* One item is its own "all": two boxes for one consent read as two consents (2027-01-01). */}
      {descriptor.items.length === 1 ? null : <button
        type="button"
        role="checkbox"
        aria-checked={state.all === "mixed" ? "mixed" : String(state.all === true) as "true" | "false"}
        // Keep an already focused consent control reachable while a request locks it.
        aria-disabled={descriptor.disabled || undefined}
        className="hjm-agreement__all"
        onClick={() => commit(toggleAgreementAll(descriptor, checked))}
      >
        <Mark state={state.all} />
        <span>{descriptor.allLabel}</span>
      </button>}
      <div className="hjm-agreement__list" style={{ "--hjm-agreement-beside": besideWidth(descriptor, requiredLabel, optionalLabel) } as CSSProperties}>
        {descriptor.items.map((item) => {
          const itemChecked = checked.has(item.id);
          return (
            <div key={item.id} className="hjm-agreement__item" data-disabled={item.disabled || undefined}>
              <button
                type="button"
                role="checkbox"
                id={`${id}-${item.id}`}
                aria-checked={itemChecked}
                aria-disabled={descriptor.disabled || item.disabled || undefined}
                aria-describedby={item.description ? `${id}-${item.id}-description` : undefined}
                className="hjm-agreement__toggle"
                onClick={() => { if (!descriptor.disabled && !item.disabled) commit(toggleAgreementItem(descriptor, checked, item.id)); }}
              >
                <Mark state={itemChecked} />
                <span className="hjm-agreement__copy">
                  {/*
                    Required/optional rides inside the control's own name: a
                    visual-only marker would leave a screen reader unable to
                    tell which rows block the submit button.
                  */}
                  <span>{item.label}</span>
                  <span className="hjm-agreement__required" data-required={item.required || undefined}>
                    {item.required ? requiredLabel : optionalLabel}
                  </span>
                </span>
              </button>
              {item.description ? (
                <p id={`${id}-${item.id}-description`} className="hjm-agreement__description">{item.description}</p>
              ) : null}
              {/*
                A separate tab stop that never toggles consent — opening the
                text and agreeing to it are different acts.
              */}
              {item.detail ? (
                item.detail.href ? (
                  <a className="hjm-agreement__detail" href={item.detail.href}>{item.detail.label}</a>
                ) : (
                  <button type="button" className="hjm-agreement__detail" onClick={() => onDetail?.(item.id)}>
                    {item.detail.label}
                  </button>
                )
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}) as <Id extends string = string>(
  props: AgreementProps<Id> & { ref?: React.Ref<HTMLDivElement> },
) => React.ReactElement | null;

