import { fieldFrameContract, focusIndicatorContract } from "./component-contracts.js";
import { control, spacing, stroke } from "./foundations.js";
import { semanticColors } from "./semantic-colors.js";
/**
 * 활성 후보를 방향키로 옮긴 결과. 목록 끝에서 순환한다 — 후보가 보통 짧아서 끝에
 * 막히면 반대 끝까지 다시 내려가야 한다.
 */
export function resolveTagsInputActiveSuggestion(suggestions, currentId, direction) {
    const enabled = suggestions.filter((item) => item.disabled !== true);
    if (enabled.length === 0)
        return null;
    const index = enabled.findIndex((item) => item.id === currentId);
    if (index === -1)
        return direction === "next" ? enabled[0].id : enabled.at(-1).id;
    const next = direction === "next" ? index + 1 : index - 1;
    return enabled[(next + enabled.length) % enabled.length].id;
}
export const tagsInputBehaviorDefaults = {
    /**
     * Enter만 기본이다. 쉼표·공백은 언어에 따라 값의 일부다(한국어 태그에 공백이 흔하다).
     * 제품이 자기 도메인을 알 때 켠다.
     */
    commitKeys: ["Enter"],
    /** 빈 입력에서 Backspace는 마지막 태그를 **선택**만 한다. 한 번 더 눌러야 지운다. */
    backspaceRemovesLastTag: false,
};
/**
 * 태그 하나를 확정할 수 있는지 판정한다. 값을 바꾸지 않고 결과만 돌려준다 —
 * 실제 상태 갱신은 renderer가, 사용자에게 보여 줄 문장은 제품이 만든다.
 */
export function resolveTagsInputCommit(current, rawValue, policy = {}) {
    const value = rawValue.trim();
    if (value.length === 0)
        return { accepted: false, value, reason: "empty" };
    if (policy.allowDuplicates !== true && current.includes(value)) {
        return { accepted: false, value, reason: "duplicate" };
    }
    if (policy.maxTags !== undefined && current.length >= policy.maxTags) {
        return { accepted: false, value, reason: "limit" };
    }
    if (policy.isValid !== undefined && !policy.isValid(value)) {
        return { accepted: false, value, reason: "invalid" };
    }
    return { accepted: true, value };
}
/** 태그 하나를 뺀 목록. 같은 값이 여러 개면 해당 위치 하나만 지운다. */
export function removeTagAt(current, index) {
    if (!Number.isInteger(index) || index < 0 || index >= current.length) {
        throw new RangeError(`TagsInput index out of range: ${String(index)}`);
    }
    return [...current.slice(0, index), ...current.slice(index + 1)];
}
const tagMinHeight = 28;
/**
 * 거절된 초안을 입력칸에 남길지 정한다. 중복은 원하던 태그가 이미 붙어 있으므로 비운다. 남겨 두면
 * 다음에 적는 글자가 뒤에 붙는다(2026-12-22 기기 확인). 개수·규칙 거절은 고쳐 쓰거나 다른 태그를
 * 뗀 뒤 다시 넣을 수 있게 남긴다.
 */
export function clearsTagsInputDraft(result) {
    return result.accepted || result.reason === "duplicate";
}
const tagBorderWidth = 0;
export const tagsInputRecipe = {
    slots: ["root", "frame", "tag", "remove", "input"],
    defaults: { commitKeys: tagsInputBehaviorDefaults.commitKeys },
    frame: {
        minHeight: fieldFrameContract.minHeight,
        paddingHorizontal: fieldFrameContract.paddingHorizontal,
        /** 태그가 없을 때와 한 줄일 때 틀 높이가 같게 하는 값이다. */
        paddingVertical: (fieldFrameContract.minHeight - tagMinHeight) / 2 - stroke.default,
        gap: spacing.xs,
        border: fieldFrameContract.border,
        background: fieldFrameContract.background,
    },
    tag: {
        minHeight: tagMinHeight,
        paddingHorizontal: spacing.xs,
        gap: spacing.xxs,
        // 틀 안에 테두리를 또 그리지 않는다(2026-12-23). 구분은 옅은 브랜드 면이 맡는다.
        background: semanticColors.surface.brand,
        color: semanticColors.content.body,
        border: semanticColors.border.control,
        borderWidth: tagBorderWidth,
    },
    /**
     * 삭제 버튼은 칩의 끝을 채우고, 타깃은 이웃과의 빈틈까지만 넓힌다. 사방으로 같은 값을 넓히면 태그
     * 글자와 옆 태그까지 덮어 글자를 눌러도 지워진다(2026-12-22 기기 확인).
     */
    remove: {
        minTouchTarget: control.minTouchTarget,
        paddingStart: spacing.xs,
        paddingEnd: spacing.sm,
        /** 칩 안쪽(테두리가 있으면 그 안)에서 잰, 타깃이 버튼 밖으로 나가는 길이. */
        outset: {
            block: (control.minTouchTarget - tagMinHeight) / 2 + tagBorderWidth,
            start: spacing.xxs,
            end: spacing.xs + tagBorderWidth,
        },
        color: semanticColors.content.secondary,
    },
    input: { placeholder: semanticColors.content.secondary },
    selectedTagOutline: semanticColors.border.focus,
    states: { focus: focusIndicatorContract },
};
export const tagsInputBehavior = {
    controlled: ["tags", "defaultTags", "onTagsChange"],
    inputs: ["policy", "commitKeys", "label", "removeLabel"],
    /**
     * `onDraftChange`가 없으면 제품이 후보를 거를 수 없다 — 무엇을 입력 중인지 모르기
     * 때문이다. 후보 목록을 계약에 넣는 순간 이 이벤트도 함께 필요하다.
     */
    events: ["onReject", "onDraftChange"],
    defaults: { backspaceRemovesLastTag: tagsInputBehaviorDefaults.backspaceRemovesLastTag },
    stateAxes: {
        availability: ["enabled", "disabled"],
        value: ["empty", "filled"],
        validation: ["valid", "invalid"],
    },
    web: {
        roles: ["combobox", "listbox", "option", "button", "list", "listitem"],
        keyboard: ["Enter", "Backspace", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Escape", "Tab"],
        focus: "native",
    },
    native: { roles: ["button"], states: ["disabled"], actions: ["commit", "remove"] },
    scenarios: [
        "enter-commits-the-trimmed-value-and-clears-the-input",
        "an-empty-or-whitespace-only-value-is-never-committed",
        "a-duplicate-clears-the-draft-because-the-tag-is-already-there",
        "pressing-the-tag-text-never-removes-it",
        "duplicates-are-rejected-by-default-and-the-reason-is-reported-not-swallowed",
        "backspace-in-an-empty-input-selects-the-last-tag-before-a-second-press-removes-it",
        "every-tag-carries-its-own-remove-control-with-a-localized-name",
        "the-policy-judges-and-the-product-writes-the-sentence-the-user-reads",
        "a-candidate-list-lives-in-this-field-because-the-value-shape-is-this-fields-not-comboboxs",
        "enter-commits-the-active-candidate-when-one-is-highlighted-and-the-typed-text-otherwise",
        "candidate-filtering-belongs-to-the-product-the-contract-only-commits-the-choice",
    ],
};
//# sourceMappingURL=tags-input.js.map