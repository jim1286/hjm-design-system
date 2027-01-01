"use client";

import { control } from "@hjmds/design-contracts/foundations";
import { fieldEndOverhang } from "./internal/field-end.js";
import {
  fieldRecipe,
  type FieldAlign,
  type FieldShape,
  type FieldVariant,
} from "@hjmds/design-contracts/recipes/base";
import {
  iconRecipe,
  searchFieldRecipe,
  type SearchFieldSize,
} from "@hjmds/design-contracts/recipes";
import {
  passwordFieldRecipe,
  resolvePasswordFieldDescriptor,
  type PasswordFieldAutofillHint,
  type PasswordFieldSize,
} from "@hjmds/design-contracts/components/password-field";
import {
  getOtpFieldSlotValues,
  otpFieldRecipe,
  resolveOtpFieldValue,
  type OtpFieldSize,
  type OtpFieldPresentation,
} from "@hjmds/design-contracts/components/otp-field";
import {
  resolveCharacterCount,
  resolveCharacterCountMaxLength,
  shouldAnnounceCharacterCount,
  type CharacterCountOptions,
  type CharacterCountState,
  type CharacterCountStatus,
} from "@hjmds/design-contracts/character-count";
import {
  forwardRef,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type FocusEvent,
  type HTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type TextareaHTMLAttributes,
} from "react";
import { FieldDisabledOpacityContext, FieldLabelPlacementContext } from "./internal/slot-contexts.js";
import { FieldInsideStack, fieldInsideClass, isVisibleFieldLabel, pressFieldFrame } from "./internal/field-inside.js";
import { composeRefs, classNames, isAriaInvalid, useControllableState } from "./internal.js";
import { useInitialFocusTarget } from "./internal/initial-focus.js";
import { Icon } from "./supplemental-display.js";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import { FieldError } from "./internal/field-error.js";
import { X } from "lucide";
import { LucideGlyph } from "./internal/lucide-glyph.js";

type FieldCopyProps = Readonly<{
  label?: ReactNode;
  description?: ReactNode;
  error?: ReactNode;
  required?: boolean;
}>;

type FieldFrameProps = HTMLAttributes<HTMLDivElement> &
  FieldCopyProps &
  Readonly<{
    controlId: string;
    descriptionId?: string;
    errorId?: string;
    disabled?: boolean;
    focused?: boolean;
    invalid?: boolean;
    variant?: FieldVariant;
    shape?: FieldShape;
    align?: FieldAlign;
    /** Component recipe override of fieldRecipe.disabledOpacity (OtpField). */
    disabledOpacity?: number;
    /** The control draws the label inside its own frame (fieldRecipe.inside), so this frame does not draw it above. */
    labelInside?: boolean;
    children: ReactNode;
    /** Canonical layout-only placement on the field frame (`.hjm-field`), not the input. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
  }>;

function FieldFrame({
  controlId,
  label,
  description,
  error,
  descriptionId,
  errorId,
  required = false,
  disabled = false,
  focused = false,
  invalid = false,
  variant = fieldRecipe.defaults.variant,
  shape = fieldRecipe.defaults.shape,
  align = fieldRecipe.defaults.align,
  disabledOpacity,
  labelInside = false,
  className,
  children,
  layoutStyle,
  style,
  ...props
}: FieldFrameProps) {
  // A grouped field may reference one external error; aria-invalid must still
  // use the invalid recipe even when no inline error copy is repeated.
  const state = disabled ? "disabled" : error || invalid ? "invalid" : focused ? "focused" : "idle";
  const inheritedOpacity = useContext(FieldDisabledOpacityContext);
  const recipeOpacity = disabledOpacity ?? inheritedOpacity;
  const placement = useContext(FieldLabelPlacementContext);
  return (
    <div
      {...props}
      // The stylesheet fades the label and control with --hjm-field-disabled-opacity
      // (theme value: fieldRecipe.disabledOpacity); a component recipe value is set
      // here, only while disabled, so enabled roots keep their old inline style.
      style={{
        ...style,
        ...layoutStyle,
        ...(disabled && recipeOpacity !== undefined
          ? ({ "--hjm-field-disabled-opacity": recipeOpacity } as CSSProperties)
          : {}),
      }}
      className={classNames("hjm-field", className)}
      data-state={state}
      data-invalid={Boolean(error || invalid) || undefined}
      data-variant={variant}
      data-shape={shape}
      data-align={align}
    >
      {label !== undefined && label !== null && !labelInside && placement !== "inside" ? (
        <label className="hjm-field__label" htmlFor={controlId}>
          {label}
          {required ? <span aria-hidden="true"> *</span> : null}
        </label>
      ) : null}
      {children}
      {/*
        Support text stays visible under an error instead of being replaced by
        it: the guidance (a length or format hint) is what tells the user how to clear the
        error, and hiding it is why a product copied that sentence into its own
        error string. Both are also referenced by aria-describedby.
      */}
      {description ? (
        <div id={descriptionId} className="hjm-field__description">
          {description}
        </div>
      ) : null}
      <FieldError id={errorId} error={error} />
    </div>
  );
}

export type FieldControlProps = Readonly<{
  id: string;
  required: boolean;
  disabled: boolean;
  "aria-invalid"?: true;
  "aria-describedby"?: string;
}>;

export type FieldProps = Omit<
  FieldFrameProps,
  "children" | "descriptionId" | "errorId" | "disabledOpacity" | "labelInside"
> &
  Readonly<{
    label: ReactNode;
    children: ReactNode | ((props: FieldControlProps) => ReactNode);
  }>;

/** Generic frame for custom native controls; `controlId` keeps the label explicit. */
export function Field({
  controlId,
  description,
  error,
  required = false,
  disabled = false,
  children,
  ...props
}: FieldProps) {
  const descriptionId = `${controlId}-description`;
  const errorId = `${controlId}-error`;
  const controlProps: FieldControlProps = {
    id: controlId,
    required,
    disabled,
    ...(error ? { "aria-invalid": true as const } : {}),
    // Same merge as the built-in fields: support text stays referenced once an
    // error appears, so a custom control does not have to re-derive the ids.
    ...(description || error
      ? {
        "aria-describedby": [description ? descriptionId : undefined, error ? errorId : undefined]
          .filter(Boolean)
          .join(" "),
      }
      : {}),
  };
  return (
    <FieldFrame
      {...props}
      controlId={controlId}
      description={description}
      error={error}
      required={required}
      disabled={disabled}
      {...(description ? { descriptionId } : {})}
      {...(error ? { errorId } : {})}
    >
      {typeof children === "function" ? children(controlProps) : children}
    </FieldFrame>
  );
}

function useFieldIds(id: string | undefined) {
  const generatedId = useId();
  const controlId = id ?? `hjm-${generatedId.replaceAll(":", "")}`;
  return {
    controlId,
    descriptionId: `${controlId}-description`,
    errorId: `${controlId}-error`,
  } as const;
}

/*
  Support text and the error are both referenced when both exist, in DOM reading
  order, and the consumer's own `aria-describedby` is kept in front of them.
  Announcing only the error (the earlier behaviour) dropped the guidance that
  explains how to fix it — exactly the text a product then duplicated into the
  error string by hand.
*/
function describedBy(
  own: string | undefined,
  description: ReactNode | undefined,
  error: ReactNode | undefined,
  descriptionId: string,
  errorId: string,
): string | undefined {
  return [own, description ? descriptionId : undefined, error ? errorId : undefined]
    .filter(Boolean)
    .join(" ") || undefined;
}

function requireFieldAccessibleName(label: ReactNode | undefined, ariaLabel: string | undefined) {
  if ((label === undefined || label === null) && !ariaLabel?.trim()) {
    throw new TypeError("Field controls require either label or aria-label");
  }
}

/*
  Character count (characterCountRecipe, 2026-10-23 BurnTok ComposerCount/TextLengthHint). The row sits under the
  control and before the description, and `aria-describedby` references it, so the counter and sentence are read on
  focus. A separate polite live region announces only on entering near/short/over: announcing each keystroke
  would talk over the typed text.
*/
function useCharacterCount(
  options: CharacterCountOptions | undefined,
  value: string,
  ownMaxLength: number | undefined,
): Readonly<{ state?: CharacterCountState; announcement: string; maxLength?: number }> {
  if (options && ownMaxLength !== undefined) {
    throw new TypeError("Pass the limit through characterCount.max instead of maxLength");
  }
  const state = options ? resolveCharacterCount(value, options) : undefined;
  const previous = useRef<CharacterCountStatus | undefined>(undefined);
  const [announcement, setAnnouncement] = useState("");
  const status = state?.status;
  useEffect(() => {
    if (state && shouldAnnounceCharacterCount(previous.current, state)) setAnnouncement(state.message ?? "");
    previous.current = status;
    // Only a status change announces; the message inside one status changes with every keystroke.
  }, [status]);
  const maxLength = options ? resolveCharacterCountMaxLength(options) : ownMaxLength;
  return { ...(state ? { state } : {}), announcement, ...(maxLength === undefined ? {} : { maxLength }) };
}

function CharacterCountRow({ id, state, announcement }: Readonly<{ id: string; state: CharacterCountState; announcement: string }>) {
  return (
    <>
      <div id={id} className="hjm-field__count" data-status={state.status} data-invalid={state.invalid || undefined}>
        {state.message ? <span className="hjm-field__count-message">{state.message}</span> : null}
        <span className="hjm-field__counter">{state.counter}</span>
      </div>
      <span className="hjm-visually-hidden" aria-live="polite" data-hjm-field-count-announcement="">{announcement}</span>
    </>
  );
}

function useDraftValue(value: unknown, defaultValue: unknown): readonly [string, (next: string) => void] {
  const [draft, setDraft] = useState(() => (defaultValue === undefined || defaultValue === null ? "" : String(defaultValue)));
  return [value === undefined || value === null ? draft : String(value), setDraft] as const;
}

type SharedInputProps = FieldCopyProps &
  Readonly<{
    variant?: FieldVariant;
    shape?: FieldShape;
    /**
     * Text placement inside the control. `start` follows the resolved
     * direction; `center` suits a short, ceremonial single value such as a
     * nickname or a code. Replaces a `text-align` override.
     */
    align?: FieldAlign;
    leading?: ReactNode;
    trailing?: ReactNode;
    fieldClassName?: string;
    /**
     * Canonical layout-only placement on the field frame. `style` keeps going to
     * the input element, where it always went, so existing callers do not move.
     */
    layoutStyle?: HjmCompositionStyleProp;
    /**
     * Page-entry target: true prefers this field, false excludes it, omission uses tree order. Only chooses during
     * entry; revealing a field after interaction does not focus it. Bottom sheets disable automatic input focus.
     */
    initialFocusTarget?: boolean;
  }>;

/** TextField and TextArea only; SearchField, PasswordField and OtpField have no free-text limit to count. */
type CharacterCountProps = Readonly<{
  /**
   * Shows `length/max` and the product's sentence for the current status under the control
   * (`resolveCharacterCount`). `overflow: "block"` (default) also sets the platform `maxLength`; do not pass
   * `maxLength` together with it.
   */
  characterCount?: CharacterCountOptions;
}>;

export type TextFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, "size"> &
  SharedInputProps &
  CharacterCountProps &
  Readonly<{
    /**
     * Receives the next string value, the same callback name and shape as the
     * Native TextField. Web TextArea retains the DOM `onChange` callback. Before 1.5.0 Web TextField only had
     * the DOM `onChange`, so shared form code needed a platform branch. Both
     * fire; `onChange` stays for event access.
     */
    onValueChange?: (value: string) => void;
  }>;

export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(
  function TextField(
    {
      id,
      label,
      description,
      error,
      required,
      disabled,
      variant,
      shape,
      align,
      leading,
      trailing,
      fieldClassName,
      className,
      onFocus,
      onBlur,
      onChange,
      onValueChange,
      "aria-describedby": ariaDescribedBy,
      "aria-invalid": ariaInvalid,
      "aria-label": ariaLabel,
      layoutStyle,
      initialFocusTarget,
      characterCount,
      maxLength: ownMaxLength,
      ...props
    },
    ref,
  ) {
    const ids = useFieldIds(id);
    const [focused, setFocused] = useState(false);
    requireFieldAccessibleName(label, ariaLabel);
    const [countedValue, setDraft] = useDraftValue(props.value, props.defaultValue);
    const count = useCharacterCount(characterCount, countedValue, ownMaxLength);
    const countId = `${ids.controlId}-count`;
    const placement = useContext(FieldLabelPlacementContext);
    const labelInside = placement !== "above" && isVisibleFieldLabel(label);
    const control = useRef<HTMLInputElement>(null);
    useInitialFocusTarget(control, initialFocusTarget);
    const handleFocus = (event: FocusEvent<HTMLInputElement>) => {
      setFocused(true);
      onFocus?.(event);
    };
    const handleBlur = (event: FocusEvent<HTMLInputElement>) => {
      setFocused(false);
      onBlur?.(event);
    };
    const editor = (
      <input
        {...props}
        ref={composeRefs(control, ref)}
        id={ids.controlId}
        className={classNames("hjm-field__input", className)}
        required={required}
        disabled={disabled}
        {...(count.maxLength === undefined ? {} : { maxLength: count.maxLength })}
        aria-invalid={error || count.state?.status === "over" ? true : ariaInvalid}
        aria-label={ariaLabel}
        aria-describedby={describedBy(
          [ariaDescribedBy, count.state ? countId : undefined].filter(Boolean).join(" ") || undefined,
          description,
          error,
          ids.descriptionId,
          ids.errorId,
        )}
        onFocus={handleFocus}
        onBlur={handleBlur}
        onChange={(event) => {
          setDraft(event.currentTarget.value);
          onChange?.(event);
          onValueChange?.(event.currentTarget.value);
        }}
      />
    );
    return (
      <FieldFrame
        controlId={ids.controlId}
        label={label}
        labelInside={labelInside}
        description={description}
        error={error}
        required={required ?? false}
        disabled={disabled ?? false}
        focused={focused}
        invalid={isAriaInvalid(ariaInvalid) || count.state?.status === "over"}
        variant={variant ?? fieldRecipe.defaults.variant}
        shape={shape ?? fieldRecipe.defaults.shape}
        align={align ?? fieldRecipe.defaults.align}
        className={fieldClassName}
        {...(layoutStyle === undefined ? {} : { layoutStyle })}
        {...(description ? { descriptionId: ids.descriptionId } : {})}
        {...(error ? { errorId: ids.errorId } : {})}
      >
        <div className={classNames("hjm-field__control", labelInside && fieldInsideClass)} {...(labelInside ? { onMouseDown: pressFieldFrame } : {})}>
          {leading ? <span className="hjm-field__affix">{leading}</span> : null}
          {labelInside ? <FieldInsideStack label={label} required={required ?? false} htmlFor={ids.controlId}>{editor}</FieldInsideStack> : editor}
          {trailing ? <span className="hjm-field__affix">{trailing}</span> : null}
        </div>
        {count.state ? <CharacterCountRow id={countId} state={count.state} announcement={count.announcement} /> : null}
      </FieldFrame>
    );
  },
);

export type TextAreaProps = TextareaHTMLAttributes<HTMLTextAreaElement> &
  Omit<SharedInputProps, "leading"> &
  CharacterCountProps &
  Readonly<{
    /**
     * Action before the text inside the field frame (for example a composer's camera button),
     * vertically centred while the text grows. Mirrors `trailing`; `leading` stays omitted because
     * TextField's `leading` is a decorative affix with muted color, not an action slot.
     */
    leadingAction?: ReactNode;
    /**
     * Lower bound for a growing multiline field, in visible lines. Height is
     * recipe-owned, so this semantic axis replaces a `min-height` override.
     */
    minVisibleLines?: number;
    /** Upper bound for a growing multiline field, in visible lines. */
    maxVisibleLines?: number;
    /**
     * Face for the value the person writes, such as a handwriting font the product loaded (same axis as native).
     * Field chrome keeps the UI face; omitted while the face is still loading.
     */
    contentFontFamily?: string;
  }>;

export const TextArea = forwardRef<HTMLTextAreaElement, TextAreaProps>(
  function TextArea(
    {
      id,
      label,
      description,
      error,
      required,
      disabled,
      variant,
      shape,
      trailing,
      leadingAction,
      align,
      fieldClassName,
      className,
      onFocus,
      onBlur,
      "aria-describedby": ariaDescribedBy,
      "aria-invalid": ariaInvalid,
      "aria-label": ariaLabel,
      minVisibleLines,
      maxVisibleLines,
      contentFontFamily,
      style,
      layoutStyle,
      initialFocusTarget,
      characterCount,
      maxLength: ownMaxLength,
      onChange,
      ...props
    },
    ref,
  ) {
    const ids = useFieldIds(id);
    const [focused, setFocused] = useState(false);
    requireFieldAccessibleName(label, ariaLabel);
    const [countedValue, setDraft] = useDraftValue(props.value, props.defaultValue);
    const count = useCharacterCount(characterCount, countedValue, ownMaxLength);
    const countId = `${ids.controlId}-count`;
    const placement = useContext(FieldLabelPlacementContext);
    const labelInside = placement !== "above" && isVisibleFieldLabel(label);
    const control = useRef<HTMLTextAreaElement>(null);
    useInitialFocusTarget(control, initialFocusTarget);
    // Bounds are expressed in lines so the recipe keeps line height and padding.
    const lineBounds = {
      ...(minVisibleLines === undefined
        ? {}
        : { "--hjm-field-min-visible-lines": minVisibleLines }),
      ...(maxVisibleLines === undefined
        ? {}
        : { "--hjm-field-max-visible-lines": maxVisibleLines }),
    } as CSSProperties;
    const editor = (
      <textarea
        {...props}
        ref={composeRefs(control, ref)}
        id={ids.controlId}
        className={classNames("hjm-field__input", className)}
        style={{ ...style, ...lineBounds, ...(contentFontFamily ? { fontFamily: contentFontFamily } : {}) }}
        required={required}
        disabled={disabled}
        {...(count.maxLength === undefined ? {} : { maxLength: count.maxLength })}
        aria-invalid={error || count.state?.status === "over" ? true : ariaInvalid}
        aria-label={ariaLabel}
        aria-describedby={describedBy(
          [ariaDescribedBy, count.state ? countId : undefined].filter(Boolean).join(" ") || undefined,
          description,
          error,
          ids.descriptionId,
          ids.errorId,
        )}
        onChange={(event) => {
          setDraft(event.currentTarget.value);
          onChange?.(event);
        }}
        onFocus={(event) => {
          setFocused(true);
          onFocus?.(event);
        }}
        onBlur={(event) => {
          setFocused(false);
          onBlur?.(event);
        }}
      />
    );
    return (
      <FieldFrame
        controlId={ids.controlId}
        label={label}
        labelInside={labelInside}
        description={description}
        error={error}
        required={required ?? false}
        disabled={disabled ?? false}
        focused={focused}
        invalid={isAriaInvalid(ariaInvalid) || count.state?.status === "over"}
        variant={variant ?? fieldRecipe.defaults.variant}
        shape={shape ?? fieldRecipe.defaults.shape}
        align={align ?? fieldRecipe.defaults.align}
        className={fieldClassName}
        {...(layoutStyle === undefined ? {} : { layoutStyle })}
        {...(description ? { descriptionId: ids.descriptionId } : {})}
        {...(error ? { errorId: ids.errorId } : {})}
      >
        <div className={classNames("hjm-field__control hjm-field__control--multiline", labelInside && fieldInsideClass)} {...(labelInside ? { onMouseDown: pressFieldFrame } : {})}>
          {leadingAction ? <span className="hjm-field__leading">{leadingAction}</span> : null}
          {labelInside ? <FieldInsideStack label={label} required={required ?? false} htmlFor={ids.controlId}>{editor}</FieldInsideStack> : editor}
          {trailing ? <span className="hjm-field__trailing">{trailing}</span> : null}
        </div>
        {count.state ? <CharacterCountRow id={countId} state={count.state} announcement={count.announcement} /> : null}
      </FieldFrame>
    );
  },
);

export type SearchFieldProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type" | "size" | "value" | "defaultValue"
> &
  SharedInputProps &
  Readonly<{
    value?: string;
    defaultValue?: string;
    onValueChange?: (value: string) => void;
    size?: SearchFieldSize;
    /** Localized accessible name for the clear action. */
    clearLabel: string;
    onClear?: () => void;
    /** Keeps the input mounted and named while replacing trailing actions with progress. */
    loading?: boolean;
    /** Product icon adapter; the renderer owns size and inherited color. */
    renderSearchIcon?: (props: SearchFieldIconRenderProps) => ReactNode;
    /** Product icon adapter for the clear action. */
    renderClearIcon?: (props: SearchFieldIconRenderProps) => ReactNode;
    /** Optional progress adapter. The default is the canonical CSS spinner. */
    renderLoadingIndicator?: (props: SearchFieldIconRenderProps) => ReactNode;
  }>;

export type SearchFieldIconRenderProps = Readonly<{
  color: "currentColor";
  size: number;
}>;

export const SearchField = forwardRef<HTMLInputElement, SearchFieldProps>(
  function SearchField(
    {
      value: valueProp,
      defaultValue = "",
      onValueChange,
      onChange,
      size = searchFieldRecipe.defaults.size,
      clearLabel,
      onClear,
      loading = false,
      renderSearchIcon,
      renderClearIcon,
      renderLoadingIndicator,
      leading,
      trailing,
      fieldClassName,
      disabled,
      "aria-busy": ariaBusy,
      ...props
    },
    forwardedRef,
  ) {
    const [value, setValue] = useControllableState({
      ...(valueProp === undefined ? {} : { value: valueProp }),
      defaultValue,
      ...(onValueChange === undefined ? {} : { onChange: onValueChange }),
    });
    const inputRef = useRef<HTMLInputElement>(null);
    const iconAppearance: SearchFieldIconRenderProps = {
      color: "currentColor",
      size: iconRecipe.sizes[searchFieldRecipe.sizes[size].glyph],
    };
    const canClear = value.length > 0 && !disabled && !props.readOnly;
    return (
      <FieldDisabledOpacityContext.Provider value={searchFieldRecipe.states.disabledOpacity}>
      <FieldLabelPlacementContext.Provider value="above">
      <TextField
        {...props}
        ref={composeRefs(inputRef, forwardedRef)}
        type="search"
        value={value}
        data-size={size}
        data-loading={loading || undefined}
        disabled={disabled}
        aria-busy={loading || ariaBusy || undefined}
        fieldClassName={classNames("hjm-search-field", fieldClassName)!}
        leading={
          leading ?? (renderSearchIcon ? renderSearchIcon(iconAppearance) : undefined)
        }
        onChange={(event) => {
          setValue(event.currentTarget.value);
          onChange?.(event);
        }}
        trailing={
          loading ? (
            <span className="hjm-search-field__spinner" aria-hidden="true" style={{ inlineSize: iconAppearance.size, blockSize: iconAppearance.size }}>
              {renderLoadingIndicator?.(iconAppearance)}
            </span>
          ) : canClear ? (
            <button
              type="button"
              className="hjm-search-field__clear"
              style={fieldEndOverhang(searchFieldRecipe.sizes[size].clearDiameter, iconAppearance.size)}
              aria-label={clearLabel}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                setValue("");
                onClear?.();
                inputRef.current?.focus();
              }}
            >
              {renderClearIcon?.(iconAppearance) ?? <LucideGlyph node={X} size={iconAppearance.size} />}
            </button>
          ) : trailing
        }
      />
      </FieldLabelPlacementContext.Provider>
      </FieldDisabledOpacityContext.Provider>
    );
  },
);

export type PasswordFieldToggleRenderProps = Readonly<{
  name: "visibility" | "visibilityOff";
  color: "currentColor";
  size: number;
  revealed: boolean;
  disabled: boolean;
}>;

export type PasswordFieldProps = Omit<
  TextFieldProps,
  "autoComplete" | "characterCount" | "defaultValue" | "size" | "trailing" | "type" | "value"
> &
  Readonly<{
    value?: string;
    defaultValue?: string;
    onValueChange?: (value: string) => void;
    revealed?: boolean;
    defaultRevealed?: boolean;
    onRevealedChange?: (revealed: boolean) => void;
    autofillHint: PasswordFieldAutofillHint;
    revealLabel: string;
    concealLabel: string;
    size?: PasswordFieldSize;
    renderToggleIcon?: (props: PasswordFieldToggleRenderProps) => ReactNode;
  }>;

/** Password input with an independently controlled, selection-safe reveal action. */
export const PasswordField = forwardRef<HTMLInputElement, PasswordFieldProps>(
  function PasswordField(
    {
      value: valueProp,
      defaultValue = "",
      onValueChange,
      onChange,
      revealed: revealedProp,
      defaultRevealed = false,
      onRevealedChange,
      autofillHint,
      revealLabel,
      concealLabel,
      size = passwordFieldRecipe.defaults.size,
      renderToggleIcon,
      fieldClassName,
      className,
      disabled,
      readOnly,
      ...props
    },
    forwardedRef,
  ) {
    const [value, setValue] = useControllableState({
      ...(valueProp === undefined ? {} : { value: valueProp }),
      defaultValue,
      ...(onValueChange === undefined ? {} : { onChange: onValueChange }),
    });
    const [revealed, setRevealed] = useControllableState({
      ...(revealedProp === undefined ? {} : { value: revealedProp }),
      defaultValue: defaultRevealed,
      ...(onRevealedChange === undefined ? {} : { onChange: onRevealedChange }),
    });
    const resolved = resolvePasswordFieldDescriptor(
      { revealed, autofillHint },
      {
        composeToggleAccessibleName: ({ willReveal }) =>
          willReveal ? revealLabel : concealLabel,
      },
    );
    const inputRef = useRef<HTMLInputElement>(null);
    const selectionRef = useRef<Readonly<{ start: number; end: number }> | null>(null);

    useLayoutEffect(() => {
      const selection = selectionRef.current;
      if (!selection || !inputRef.current) return;
      inputRef.current.setSelectionRange(selection.start, selection.end);
      selectionRef.current = null;
    }, [revealed]);

    const toggleAppearance: PasswordFieldToggleRenderProps = {
      name: revealed
        ? passwordFieldRecipe.toggle.icons.revealed
        : passwordFieldRecipe.toggle.icons.concealed,
      color: "currentColor",
      size: iconRecipe.sizes.sm,
      revealed,
      disabled: disabled ?? false,
    };

    return (
      <FieldDisabledOpacityContext.Provider value={passwordFieldRecipe.states.disabledOpacity}>
      <TextField
        {...props}
        ref={composeRefs(inputRef, forwardedRef)}
        // Shown, it is a text input: a keyboard would capitalise or correct it, and a browser's spelling check may send it out.
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        autoComplete={autofillHint === "none" ? "off" : autofillHint === "current" ? "current-password" : "new-password"}
        className={classNames("hjm-password-field__input", className)}
        disabled={disabled}
        fieldClassName={classNames(
          "hjm-password-field",
          `hjm-password-field--${size}`,
          fieldClassName,
        )!}
        onChange={(event) => {
          setValue(event.currentTarget.value);
          onChange?.(event);
        }}
        readOnly={readOnly}
        trailing={(
          <button
            // No `aria-pressed`: the name already says the next action ("Show/Hide
            // password"), and a pressed state on top would read as "Hide password,
            // pressed" — two answers to one question (password-field.md, rationale 1).
            aria-label={resolved.toggleAccessibleName}
            className="hjm-password-field__toggle"
            style={fieldEndOverhang(control.minTouchTarget, toggleAppearance.size)}
            data-revealed={revealed || undefined}
            disabled={disabled}
            onClick={() => {
              const input = inputRef.current;
              if (input && input.selectionStart !== null && input.selectionEnd !== null) {
                selectionRef.current = {
                  start: input.selectionStart,
                  end: input.selectionEnd,
                };
              }
              setRevealed(!revealed);
            }}
            type="button"
          >
            {renderToggleIcon?.(toggleAppearance) ?? <Icon name={toggleAppearance.name} size="sm" />}
          </button>
        )}
        type={resolved.webInputType}
        value={value}
      />
      </FieldDisabledOpacityContext.Provider>
    );
  },
);

export type OtpFieldProps = Omit<
  TextFieldProps,
  | "autoComplete"
  | "characterCount"
  | "defaultValue"
  | "leading"
  | "maxLength"
  | "shape"
  | "size"
  | "trailing"
  | "type"
  | "value"
  | "variant"
> &
  Readonly<{
    length: number;
    value?: string;
    defaultValue?: string;
    onValueChange?: (value: string) => void;
    onComplete?: (value: string) => void;
    size?: OtpFieldSize;
    presentation?: OtpFieldPresentation;
    busy?: boolean;
  }>;

/** One accessible numeric input rendered as decorative OTP slots. */
export const OtpField = forwardRef<HTMLInputElement, OtpFieldProps>(
  function OtpField(
    {
      id,
      label,
      description,
      error,
      required,
      disabled,
      readOnly,
      busy = false,
      length,
      value: valueProp,
      defaultValue = "",
      onValueChange,
      onComplete,
      onChange,
      size = otpFieldRecipe.defaults.size,
    presentation = "boxes",
      fieldClassName,
      className,
      onFocus,
      onBlur,
      "aria-describedby": ariaDescribedBy,
      "aria-invalid": ariaInvalid,
      "aria-label": ariaLabel,
      layoutStyle,
      ...props
    },
    ref,
  ) {
    const ids = useFieldIds(id);
    const [focused, setFocused] = useState(false);
    requireFieldAccessibleName(label, ariaLabel);
    const [value, setValue] = useControllableState({
      ...(valueProp === undefined ? {} : { value: valueProp }),
      defaultValue: resolveOtpFieldValue(length, defaultValue),
      ...(onValueChange === undefined ? {} : { onChange: onValueChange }),
    });
    const slots = getOtpFieldSlotValues({ length, value });
    const complete = value.length === length;
    const wasCompleteRef = useRef(complete);
    useEffect(() => {
      if (complete && !wasCompleteRef.current) onComplete?.(value);
      wasCompleteRef.current = complete;
    }, [complete, onComplete, value]);
    const activeIndex = Math.min(value.length, length - 1);

    return (
      <FieldFrame
        className={classNames("hjm-otp-field", fieldClassName)}
        disabledOpacity={otpFieldRecipe.states.disabledOpacity}
        {...(layoutStyle === undefined ? {} : { layoutStyle })}
        controlId={ids.controlId}
        description={description}
        disabled={(disabled ?? false) || busy}
        error={error}
        focused={focused}
        label={label}
        required={required ?? false}
        {...(description ? { descriptionId: ids.descriptionId } : {})}
        {...(error ? { errorId: ids.errorId } : {})}
      >
        <div
          className="hjm-otp-field__control"
          data-presentation={presentation}
          data-complete={complete || undefined}
          data-size={size}
          style={{ "--hjm-otp-length": length } as CSSProperties}
        >
          <input
            {...props}
            ref={ref}
            aria-busy={busy || undefined}
            aria-describedby={describedBy(
              ariaDescribedBy,
              description,
              error,
              ids.descriptionId,
              ids.errorId,
            )}
            aria-invalid={error ? true : ariaInvalid}
            aria-label={ariaLabel}
            autoComplete="one-time-code"
            className={classNames("hjm-otp-field__input", className)}
            // busy stays focusable (read-only); see otp-field.md.
            disabled={disabled}
            id={ids.controlId}
            inputMode="numeric"
            maxLength={length}
            onBlur={(event) => {
              setFocused(false);
              onBlur?.(event);
            }}
            onChange={(event) => {
              setValue(resolveOtpFieldValue(length, event.currentTarget.value));
              onChange?.(event);
            }}
            onFocus={(event) => {
              setFocused(true);
              onFocus?.(event);
            }}
            pattern="[0-9]*"
            readOnly={readOnly || busy}
            required={required}
            type="text"
            value={value}
          />
          <div aria-hidden="true" className="hjm-otp-field__slots">
            {slots.map((digit, index) => (
              <span
                className="hjm-otp-field__slot"
                data-active={(focused && index === activeIndex) || undefined}
                data-state={error
                  ? "invalid"
                  : focused && index === activeIndex
                    ? "focused"
                    : digit
                      ? "filled"
                      : "idle"}
                key={index}
              >
                {digit}
              </span>
            ))}
          </div>
        </div>
      </FieldFrame>
    );
  },
);
