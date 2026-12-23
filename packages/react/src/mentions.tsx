"use client";

import { isTextChord } from "./internal/key-chord.js";
import { useActiveRowInView } from "./internal/reveal-in-scroller.js";
import { exitingProps, useOverlayMotion, useRetained } from "./internal/overlay-origin-motion.js";
import { useOptionalHjmTheme } from "./provider.js";
import { layer } from "@hjmds/design-contracts/foundations";
import { comboboxRecipe } from "@hjmds/design-contracts/recipes";
import {
  findActiveMentionTrigger,
  resolveMentionInsertion,
  type MentionMatch,
  type MentionTriggerConfig,
} from "@hjmds/design-contracts/components/mentions";
import {
  forwardRef,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
  useCallback,
} from "react";
import { TextArea, type TextAreaProps } from "./forms.js";
import { classNames, composeRefs } from "./internal.js";
import { AnchoredPortal, useAnchoredPopup } from "./portal.js";

export type MentionCandidate = Readonly<{
  id: string;
  label: string;
  /** Text inserted after the trigger character; defaults to `label`. */
  insertText?: string;
  description?: string;
}>;

export type MentionsProps<TriggerId extends string = string> =
  Omit<TextAreaProps, "value" | "defaultValue" | "onChange" | "children"> &
  Readonly<{
    value: string;
    onValueChange: (value: string) => void;
    triggers: readonly MentionTriggerConfig<TriggerId>[];
    /** Candidates for the active query; the product owns filtering and loading. */
    candidates: readonly MentionCandidate[];
    /** Fires whenever the active trigger match changes, including to null. */
    onMentionQueryChange?: (match: MentionMatch<TriggerId> | null) => void;
    /** Localized message shown when the popup is open with no candidates. */
    emptyMessage: string;
    /** Localized accessible name for the candidate list. */
    listLabel: string;
    renderCandidate?: (candidate: MentionCandidate) => ReactNode;
  }>;

export const Mentions = forwardRef(function Mentions<TriggerId extends string = string>(
  {
    value,
    onValueChange,
    triggers,
    candidates,
    onMentionQueryChange,
    emptyMessage,
    listLabel,
    renderCandidate,
    className,
    // Inherited from TextAreaProps; taken here so placement moves the whole
    // mentions block (field + candidate popup anchor), not only the inner field.
    layoutStyle,
    ...textAreaProps
  }: MentionsProps<TriggerId>,
  forwardedRef: React.Ref<HTMLTextAreaElement>,
) {
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const [match, setMatch] = useState<MentionMatch<TriggerId> | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [list, setList] = useState<HTMLDivElement | null>(null);
  const id = `${useId().replaceAll(":", "")}-mentions`;
  const unavailable = textAreaProps.disabled || textAreaProps.readOnly;
  const open = match !== null && !unavailable;
  const activeCandidate = candidates[Math.min(activeIndex, Math.max(candidates.length - 1, 0))];

  const notifyRef = useRef(onMentionQueryChange);
  notifyRef.current = onMentionQueryChange;
  useEffect(() => { notifyRef.current?.(match); }, [match]);

  // Where the trigger stands whose candidates Escape closed. They stay closed for that mention, whatever is typed in it.
  const dismissed = useRef<number | null>(null);
  // The owner may empty or replace the text (a sent message); a trigger typed there later is a new one.
  useEffect(() => {
    if (dismissed.current !== null && !triggers.some((config) => config.trigger === value[dismissed.current!])) dismissed.current = null;
  }, [value, triggers]);

  const syncMatch = (text: string, cursor: number) => {
    // The contract owns trigger detection, including "a space closes it" and
    // "the nearer trigger wins"; this component only reports the cursor.
    const found = unavailable ? null : findActiveMentionTrigger(text, cursor, triggers);
    if (found?.triggerStart !== dismissed.current) dismissed.current = null;
    const next = dismissed.current === null ? found : null;
    setMatch((previous) => (previous?.triggerStart === next?.triggerStart && previous?.query === next?.query ? previous : next));
    if (next === null || next.query !== match?.query) setActiveIndex(0);
  };
  const commit = (candidate: MentionCandidate) => {
    const input = inputRef.current;
    if (unavailable || !match || !input) return;
    const result = resolveMentionInsertion(value, match, input.selectionStart ?? value.length, candidate.insertText ?? candidate.label);
    onValueChange(result.text);
    setMatch(null);
    queueMicrotask(() => {
      input.focus();
      input.setSelectionRange(result.cursorPosition, result.cursorPosition);
    });
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (!open || event.defaultPrevented || event.nativeEvent.isComposing || event.keyCode === 229) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (candidates.length === 0 || isTextChord(event)) return;
      event.preventDefault();
      setActiveIndex((previous) => {
        const next = event.key === "ArrowDown" ? previous + 1 : previous - 1;
        return (next + candidates.length) % candidates.length;
      });
      followKey();
      return;
    }
    if (event.key === "Escape") {
      // Dismissing the popup must not touch the text the user already typed.
      event.preventDefault();
      event.stopPropagation();
      dismissed.current = match?.triggerStart ?? null;
      setMatch(null);
      return;
    }
    if (event.key === "Enter" && activeCandidate && candidates.length > 0) {
      event.preventDefault();
      commit(activeCandidate);
    }
  };

  const position = useAnchoredPopup(inputRef, list, {
    placement: "bottom", align: "start", matchAnchorWidth: true, zIndex: layer.dropdown,
    // The candidate list is Combobox's popover contract verbatim (mentions.ts), so its offset and edge padding are
    // comboboxRecipe.popover's 8/8. Until 2026-10-06 the helper defaults (8 and 16) applied, a Web-only 16 edge.
    gap: comboboxRecipe.popover.sideOffset,
    viewportPadding: comboboxRecipe.popover.collisionPadding,
  });

  const { pointedAt, followKey } = useActiveRowInView(open && activeCandidate ? `${id}-${activeCandidate.id}` : undefined, position.style.visibility === "visible", activeIndex);
  const theme = useOptionalHjmTheme();
  const { visible, setNode: setMotionNode } = useOverlayMotion(open, { kind: "menu", reduced: theme?.environment.reducedMotion, ready: position.style.visibility === "visible" });
  const listRef = useCallback((node: HTMLDivElement | null) => { setList(node); setMotionNode(node); }, [setMotionNode]);
  const shownCandidates = useRetained(open, candidates);

  return (
    <div className={classNames("hjm-mentions", className)} style={layoutStyle}>
      <TextArea
        {...textAreaProps}
        ref={composeRefs(inputRef, forwardedRef)}
        value={value}
        role="combobox"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-autocomplete="list"
        aria-activedescendant={open && activeCandidate ? `${id}-${activeCandidate.id}` : undefined}
        onChange={(event) => {
          onValueChange(event.target.value);
          syncMatch(event.target.value, event.target.selectionStart ?? event.target.value.length);
        }}
        onKeyUp={(event) => {
          // Caret moves without an edit (arrows, clicks) change which trigger is
          // active, so the match is re-read from the caret, not only from input.
          textAreaProps.onKeyUp?.(event);
          // Escape keyup must not reopen the token dismissed on keydown.
          if (event.defaultPrevented || event.key === "Escape" || event.nativeEvent.isComposing || event.keyCode === 229) return;
          if (open && (event.key === "ArrowDown" || event.key === "ArrowUp") && !isTextChord(event)) return;
          const input = event.currentTarget;
          syncMatch(input.value, input.selectionStart ?? input.value.length);
        }}
        onClick={(event) => {
          textAreaProps.onClick?.(event);
          if (event.defaultPrevented) return;
          const input = event.currentTarget;
          syncMatch(input.value, input.selectionStart ?? input.value.length);
        }}
        onBlur={(event) => { textAreaProps.onBlur?.(event); setMatch(null); dismissed.current = null; }}
        onKeyDown={(event) => { textAreaProps.onKeyDown?.(event); onKeyDown(event); }}
      />
      {visible ? (
        <AnchoredPortal anchorRef={inputRef}>
          <div
            ref={listRef}
            id={id}
            role="listbox"
            aria-label={listLabel}
            {...exitingProps(open)}
            data-placement={position.placement}
            data-align={position.align}
            className="hjm-mentions__list"
            style={position.style as CSSProperties}
          >
            {shownCandidates.length === 0 ? (
              <p className="hjm-mentions__empty" role="status">{emptyMessage}</p>
            ) : shownCandidates.map((candidate, index) => (
              <div
                key={candidate.id}
                id={`${id}-${candidate.id}`}
                role="option"
                aria-selected={candidate.id === activeCandidate?.id}
                data-active={candidate.id === activeCandidate?.id || undefined}
                className="hjm-mentions__option hjm-selection-row"
                // The press must not blur the textarea, or the caret position
                // the insertion depends on would already be gone at the click.
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => commit(candidate)}
                onMouseMove={(event) => { if (pointedAt(event, `${id}-${candidate.id}`)) setActiveIndex(index); }}
              >
                {renderCandidate?.(candidate) ?? (
                  <>
                    <span>{candidate.label}</span>
                    {candidate.description ? <span className="hjm-mentions__description">{candidate.description}</span> : null}
                  </>
                )}
              </div>
            ))}
          </div>
        </AnchoredPortal>
      ) : null}
    </div>
  );
}) as <TriggerId extends string = string>(
  props: MentionsProps<TriggerId> & { ref?: React.Ref<HTMLTextAreaElement> },
) => React.ReactElement | null;
