"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { isTextChord } from "./internal/key-chord.js";
import { useActiveRowInView } from "./internal/reveal-in-scroller.js";
import { exitingProps, useOverlayMotion, useRetained } from "./internal/overlay-origin-motion.js";
import { useOptionalHjmTheme } from "./provider.js";
import { clearsTagsInputDraft, removeTagAt, resolveTagsInputActiveSuggestion, resolveTagsInputCommit, tagsInputBehaviorDefaults, tagsInputRecipe, } from "@hjmds/design-contracts/components/tags-input";
import { forwardRef, useId, useRef, useState, } from "react";
import { classNames, composeRefs, useControllableState } from "./internal.js";
import { X } from "lucide";
import { LucideGlyph } from "./internal/lucide-glyph.js";
export const TagsInput = forwardRef(function TagsInput({ label, tags: controlledTags, defaultTags, onTagsChange, onReject, onDraftChange, policy, commitKeys = tagsInputRecipe.defaults.commitKeys, suggestions, suggestionsLabel, composeRemoveLabel, placeholder, description, disabled = false, className, layoutStyle, }, forwardedRef) {
    const [tags, setTags] = useControllableState({
        ...(controlledTags === undefined ? {} : { value: controlledTags }),
        defaultValue: defaultTags ?? [],
        ...(onTagsChange === undefined ? {} : { onChange: onTagsChange }),
    });
    const [draft, setDraft] = useState("");
    // Backspace on an empty field selects the last tag first; a second press
    // removes it. Removing on the first press loses work with no warning.
    const [armedIndex, setArmedIndex] = useState(null);
    const [activeSuggestionId, setActiveSuggestionId] = useState(null);
    // Closed with Escape: stays closed for this draft. Left by Tab or blur: the list comes back with the focus.
    const [suggestionsDismissed, setSuggestionsDismissed] = useState(false);
    const [left, setLeft] = useState(false);
    const hasSuggestions = (suggestions?.length ?? 0) > 0 && draft.trim().length > 0;
    const openSuggestions = hasSuggestions && !suggestionsDismissed && !left;
    const theme = useOptionalHjmTheme();
    const { visible: suggestionsVisible, setNode: setSuggestionsNode } = useOverlayMotion(openSuggestions, { kind: "menu", reduced: theme?.environment.reducedMotion });
    const shownSuggestions = useRetained(openSuggestions, suggestions ?? []);
    const activeSuggestion = suggestions?.find((item) => item.id === activeSuggestionId && !item.disabled) ?? null;
    const inputRef = useRef(null);
    const id = `hjm-tags-${useId().replaceAll(":", "")}`;
    const { pointedAt, followKey } = useActiveRowInView(openSuggestions && activeSuggestion ? `${id}-suggestion-${activeSuggestion.id}` : undefined, suggestionsVisible, activeSuggestion ? suggestions?.indexOf(activeSuggestion) : -1);
    const showSuggestions = () => {
        setSuggestionsDismissed(false);
        setLeft(false);
    };
    const changeDraft = (next) => {
        setDraft(next);
        showSuggestions();
        onDraftChange?.(next);
    };
    const leaveSuggestions = () => {
        setLeft(true);
        setActiveSuggestionId(null);
    };
    const commit = (value) => {
        if (disabled)
            return;
        const result = resolveTagsInputCommit(tags, value, policy ?? {});
        if (result.accepted)
            setTags([...tags, result.value]);
        else
            onReject?.(result);
        if (!clearsTagsInputDraft(result))
            return;
        setDraft("");
        onDraftChange?.("");
        setArmedIndex(null);
        setActiveSuggestionId(null);
    };
    const remove = (index) => {
        setTags(removeTagAt(tags, index));
        setArmedIndex(null);
        inputRef.current?.focus();
    };
    const onKeyDown = (event) => {
        // IME confirmation keys belong to the composition, not tag submission.
        if (disabled || event.nativeEvent.isComposing || event.keyCode === 229)
            return;
        const key = event.key;
        if (hasSuggestions && (key === "ArrowDown" || key === "ArrowUp") && !isTextChord(event)) {
            event.preventDefault();
            showSuggestions();
            setActiveSuggestionId(resolveTagsInputActiveSuggestion(suggestions ?? [], activeSuggestionId, key === "ArrowDown" ? "next" : "previous"));
            followKey();
            return;
        }
        if (key === "Escape" && openSuggestions) {
            // Dismissing the candidate list must not clear what the user typed.
            event.preventDefault();
            setSuggestionsDismissed(true);
            setActiveSuggestionId(null);
            return;
        }
        // Before the browser takes the step: a list that scrolls is a Tab stop of its own in Chromium.
        if (key === "Tab")
            leaveSuggestions();
        const isCommitKey = (key === "Enter" && commitKeys.includes("Enter")) ||
            (key === "," && commitKeys.includes("Comma")) ||
            (key === " " && commitKeys.includes("Space"));
        if (isCommitKey) {
            event.preventDefault();
            // A highlighted candidate wins over the raw text; otherwise the typed
            // value commits, which is what makes this different from a Select.
            commit(activeSuggestion ? activeSuggestion.value ?? activeSuggestion.label : draft);
            return;
        }
        if (key !== "Backspace" || draft.length > 0 || tags.length === 0) {
            if (key !== "Backspace")
                setArmedIndex(null);
            return;
        }
        event.preventDefault();
        const last = tags.length - 1;
        if (armedIndex === last || tagsInputBehaviorDefaults.backspaceRemovesLastTag)
            remove(last);
        else
            setArmedIndex(last);
    };
    return (_jsxs("div", { style: layoutStyle, className: classNames("hjm-tags-input", className), "data-disabled": disabled || undefined, children: [_jsx("label", { className: "hjm-tags-input__label", htmlFor: id, children: label }), _jsxs("div", { className: "hjm-tags-input__frame", style: {
                    "--hjm-tags-min-height": `${tagsInputRecipe.frame.minHeight}px`,
                    "--hjm-tags-gap": `${tagsInputRecipe.frame.gap}px`,
                    "--hjm-tags-tag-min-height": `${tagsInputRecipe.tag.minHeight}px`,
                    "--hjm-tags-padding-block": `${tagsInputRecipe.frame.paddingVertical}px`,
                    "--hjm-tags-padding-inline": `${tagsInputRecipe.frame.paddingHorizontal}px`,
                    "--hjm-tags-remove-padding": `${tagsInputRecipe.remove.paddingStart}px`,
                    "--hjm-tags-remove-padding-end": `${tagsInputRecipe.remove.paddingEnd}px`,
                    "--hjm-tags-remove-outset-block": `${-tagsInputRecipe.remove.outset.block}px`,
                    "--hjm-tags-remove-outset-start": `${-tagsInputRecipe.remove.outset.start}px`,
                    "--hjm-tags-remove-outset-end": `${-tagsInputRecipe.remove.outset.end}px`,
                }, 
                // The frame and the remove buttons hand the focus to the input; taking it away first would commit the draft or blink the list.
                onMouseDown: (event) => { if (event.target !== inputRef.current)
                    event.preventDefault(); }, onClick: () => inputRef.current?.focus(), children: [_jsx("ul", { className: "hjm-tags-input__list", children: tags.map((tag, index) => (_jsxs("li", { className: "hjm-tags-input__tag", "data-armed": armedIndex === index || undefined, children: [_jsx("span", { className: "hjm-tags-input__text", children: tag }), _jsx("button", { type: "button", "aria-label": composeRemoveLabel(tag), className: "hjm-tags-input__remove", disabled: disabled, onClick: () => remove(index), children: _jsx(LucideGlyph, { node: X }) })] }, `${tag}-${index}`))) }), _jsx("input", { ref: composeRefs(inputRef, forwardedRef), id: id, type: "text", className: "hjm-tags-input__input", value: draft, placeholder: placeholder, disabled: disabled, "aria-describedby": description ? `${id}-description` : undefined, role: suggestions ? "combobox" : undefined, "aria-expanded": suggestions ? openSuggestions : undefined, "aria-controls": suggestions && openSuggestions ? `${id}-suggestions` : undefined, "aria-activedescendant": openSuggestions && activeSuggestion ? `${id}-suggestion-${activeSuggestion.id}` : undefined, "aria-autocomplete": suggestions ? "list" : undefined, onChange: (event) => { changeDraft(event.target.value); setArmedIndex(null); setActiveSuggestionId(null); }, onKeyDown: onKeyDown, onBlur: () => { if (commitKeys.includes("Blur"))
                            commit(draft); setArmedIndex(null); leaveSuggestions(); }, onFocus: () => setLeft(false) })] }), suggestionsVisible ? (_jsx("ul", { ref: setSuggestionsNode, ...exitingProps(openSuggestions), id: `${id}-suggestions`, role: "listbox", "aria-label": suggestionsLabel, className: "hjm-tags-input__suggestions", 
                // A press on the list, its edge and scrollbar included, must not blur the input: the draft is committed or lost
                // there and the list closes.
                onMouseDown: (event) => event.preventDefault(), children: shownSuggestions.map((item) => (_jsx("li", { id: `${id}-suggestion-${item.id}`, role: "option", "aria-selected": item.id === activeSuggestionId, "aria-disabled": item.disabled || undefined, "data-active": item.id === activeSuggestionId || undefined, className: "hjm-tags-input__suggestion hjm-selection-row", onClick: () => { if (!disabled && !item.disabled)
                        commit(item.value ?? item.label); }, onMouseMove: (event) => { if (!item.disabled && pointedAt(event, `${id}-suggestion-${item.id}`))
                        setActiveSuggestionId(item.id); }, children: item.label }, item.id))) })) : null, description ? _jsx("p", { id: `${id}-description`, className: "hjm-tags-input__description", children: description }) : null] }));
});
//# sourceMappingURL=tags-input.js.map