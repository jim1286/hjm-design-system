import { act, create, type ReactTestInstance, type ReactTestRenderer } from "react-test-renderer";
import { afterEach, expect, it, vi } from "vitest";
import { selectionControlRecipe } from "@hjmds/design-contracts/recipes";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import type { AgreementDescriptor } from "@hjmds/design-contracts/components/agreement";
import { control, glyph } from "@hjmds/design-contracts/foundations";
import { tagsInputRecipe } from "@hjmds/design-contracts/components/tags-input";
import { TextInput } from "react-native";

import Check from "lucide-react-native/icons/check";
import { Agreement } from "../src/agreement.js";
import { LucideGlyph } from "../src/internal/lucide-glyph.js";
import { DatePicker } from "../src/date-picker.js";
import { Combobox, Select } from "../src/forms.js";
import { NumberField } from "../src/number-field.js";
import { Sheet } from "../src/overlays.js";
import { HjmNativeProvider, useHjmNativeTheme } from "../src/provider.js";
import { TagsInput } from "../src/tags-input.js";
import { TransferList } from "../src/transfer-list.js";
import { UploadItem } from "../src/upload-item.js";

/**
 * Mock regressions for the 2026-09-30 installed iOS/Android audit
 * (docs/evidence/full-audit-2026-09-30). On-screen results are in native-fixes/FIXES.md.
 */
(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let renderer: ReactTestRenderer | undefined;
afterEach(() => {
  act(() => renderer?.unmount());
  renderer = undefined;
});

function render(node: React.ReactNode, nodeMock: () => unknown = () => ({})) {
  act(() => {
    renderer = create(<HjmNativeProvider reducedMotion theme="light">{node}</HjmNativeProvider>, { createNodeMock: nodeMock });
  });
  return renderer!;
}
const flat = (style: unknown): Record<string, unknown> =>
  Array.isArray(style) ? Object.assign({}, ...style.map(flat)) : ((style ?? {}) as Record<string, unknown>);
const hosts = (predicate: (node: ReactTestInstance) => boolean) =>
  renderer!.root.findAll((node) => typeof node.type === "string" && predicate(node));

const agreement: AgreementDescriptor = {
  accessibilityLabel: "Sign-up terms",
  allLabel: "Agree to everything",
  items: [
    { id: "terms", label: "Terms of service", required: true },
    { id: "news", label: "News" },
  ],
};

it("Agreement: on-brand fixed check artwork, stable all-row name and a rebuildable mixed state", () => {
  let palette: ReturnType<typeof useHjmNativeTheme>["palette"] | undefined;
  function Probe() { palette = useHjmNativeTheme().palette; return null; }
  render(<><Probe /><Agreement descriptor={agreement} requiredLabel="(required)" optionalLabel="(optional)" /></>);
  const rows = () => hosts((node) => String(node.type) === "Pressable" && node.props.accessibilityRole === "checkbox");
  act(() => rows()[0]!.props.onPress());
  // The large-text fix replaced the font glyph with fixed artwork, now Lucide's Check (2026-11-05). Keep this audit's
  // original contrast and accessibility assertions on the visible mark, not removed text.
  const mark = renderer!.root.findAllByType(LucideGlyph).find((node) => node.props.icon === Check)!;
  expect(mark.props.color).toBe(resolveColorReference(selectionControlRecipe.states.indicator, palette!));
  // Since component review C the shared SelectionMark hides the whole mark from assistive tech on its frame;
  // the check found above is a child of that frame.
  let frame: typeof mark | null = mark; while (frame && frame.props.accessible === undefined) frame = frame.parent;
  expect(frame?.props.accessible).toBe(false);

  act(() => rows()[1]!.props.onPress());
  expect(rows()[0]!.props.accessibilityLabel).toBe("Agree to everything");
  expect(rows()[0]!.props.accessibilityState).toEqual({ checked: "mixed", busy: false, disabled: false });
  act(() => rows()[0]!.props.onPress());
  // busy:false forces RN Android to rebuild the description when mixed ends.
  expect(rows()[0]!.props.accessibilityState).toEqual({ checked: true, busy: false, disabled: false });
  expect(rows()[0]!.props.accessibilityLabel).toBe("Agree to everything");
  expect(rows()[1]!.props.accessibilityLabel).toBe("Terms of service (required)");
});

it("UploadItem: Cancel is its own accessible element, not swallowed by the row", () => {
  const onCancel = vi.fn();
  render(
    <UploadItem
      descriptor={{ id: "photo", name: "profile-photo.png", state: { status: "uploading", progress: 0.4, progressLabel: "Uploading 40%" } }}
      labels={{ pending: "Waiting", uploading: "Uploading", success: "Done", cancel: "Cancel", retry: "Retry" }}
      onCancel={onCancel}
    />,
  );
  const cancel = hosts((node) => node.props.accessibilityRole === "button" && node.props.accessibilityLabel === "Cancel")[0]!;
  let ancestor = cancel.parent;
  while (ancestor) {
    expect(ancestor.props.accessible).not.toBe(true);
    ancestor = ancestor.parent;
  }
  const info = hosts((node) => node.props.accessibilityLabel === "profile-photo.png")[0]!;
  expect(info.props.accessible).toBe(true);
  expect(info.props.accessibilityState).toEqual({ busy: true });
  expect(info.props.accessibilityValue).toEqual({ text: "Uploading 40%" });
  act(() => cancel.props.onPress());
  expect(onCancel).toHaveBeenCalledWith("photo");
});

it("NumberField: accessibilityValue carries the number as text, not a range percentage", () => {
  render(<NumberField decrementLabel="Less" incrementLabel="More" label="Quantity" min={0} max={10} defaultValue={2} />);
  const input = renderer!.root.findByType(TextInput);
  expect(input.props.accessibilityValue).toEqual({ min: 0, max: 10, now: 2, text: "2" });
  act(() => input.props.onChangeText("3"));
  expect(renderer!.root.findByType(TextInput).props.accessibilityValue.text).toBe("3");
});

it("Sheet, DatePicker, Select and Combobox apply the provider's bottom inset by default", () => {
  act(() => {
    renderer = create(
      <HjmNativeProvider reducedMotion safeAreaInsets={{ top: 47, bottom: 34 }}>
        <Sheet open title="Sheet" closeLabel="Close"><></></Sheet>
      </HjmNativeProvider>,
    );
  });
  // A sheet that ends with its scrolling body carries the inset at the end of the content, not under the viewport.
  const padded = () => hosts(() => true).flatMap((node) => [node.props.style, node.props.contentContainerStyle])
    .map((style) => flat(style).paddingBottom).filter((value): value is number => typeof value === "number");
  const sheetPadding = padded();
  expect(sheetPadding.some((value) => value >= 34)).toBe(true);
  act(() => renderer!.unmount());

  // A call-site value still wins over the provider.
  act(() => {
    renderer = create(
      <HjmNativeProvider reducedMotion safeAreaInsets={{ bottom: 34 }}>
        <DatePicker
          descriptor={{ grid: { cells: Array.from({ length: 7 }, (_, index) => ({ date: `2026-10-0${index + 1}` })), weekdayLabels: ["S", "M", "T", "W", "T", "F", "S"] as const, todayDate: "2026-10-01" }, label: "Visit", displayValue: null, placeholder: "Pick", open: true, onOpenChange: () => {}, selectedDate: null, onSelectionChange: () => {} }}
          monthLabel="October" clearLabel="Clear" closeLabel="Close" composeAccessibleName={({ date }) => date}
          safeAreaInsets={{ bottom: 63 }}
        />
      </HjmNativeProvider>,
      { createNodeMock: () => ({}) },
    );
  });
  const sheet = renderer!.root.findByType(Sheet);
  expect(sheet.props.safeAreaInsets).toEqual({ bottom: 63 });
  expect(padded().some((value) => value >= 63)).toBe(true);
  act(() => renderer!.unmount());

  act(() => {
    renderer = create(
      <HjmNativeProvider reducedMotion safeAreaInsets={{ bottom: 34 }}>
        <Select label="Language" placeholder="Choose" dismissLabel="Close" defaultOpen items={[{ id: "ko", label: "Korean", textValue: "Korean" }]} />
      </HjmNativeProvider>,
      { createNodeMock: () => ({}) },
    );
  });
  // The sheet's own content padding carries the inset; the option group inside adds none of its own.
  expect(hosts((node) => node.props.accessibilityRole === "radiogroup")).toHaveLength(1);
  expect(padded().some((value) => value >= 34)).toBe(true);
  renderer = undefined;
});

it("Combobox: choosing a result blurs the input so the keyboard does not cover the value", () => {
  const blur = vi.fn();
  render(
    <Combobox clearLabel="Clear" dismissLabel="Close" emptyMessage="None" loadingMessage="Loading" label="City"
      items={[{ id: "busan", label: "Busan", textValue: "Busan" }]} />,
    () => ({ blur }),
  );
  act(() => renderer!.root.findByType(TextInput).props.onChangeText("Bu"));
  const option = hosts((node) => String(node.type) === "Pressable" && node.props.accessibilityRole === "radio")[0]!;
  act(() => option.props.onPress());
  expect(blur).toHaveBeenCalled();
  expect(renderer!.root.findByType(TextInput).props.value).toBe("Busan");
});

it("TagsInput: Return adds a tag without dismissing the keyboard", () => {
  render(<TagsInput label="Interests" composeRemoveLabel={(tag) => `Remove ${tag}`} />);
  const input = renderer!.root.findByType(TextInput);
  expect(input.props.submitBehavior).toBe("submit");
  act(() => input.props.onChangeText("42"));
  act(() => renderer!.root.findByType(TextInput).props.onSubmitEditing());
  expect(hosts((node) => node.props.accessibilityLabel === "Remove 42")).not.toHaveLength(0);
});

it("TagsInput: a duplicate clears the draft, a limit keeps it", () => {
  const rejected: (string | undefined)[] = [];
  render(<TagsInput label="Tags" defaultTags={["Soup"]} policy={{ maxTags: 1 }} onReject={(result) => rejected.push(result.reason)} composeRemoveLabel={(tag) => `Remove ${tag}`} />);
  const submit = (value: string) => {
    act(() => renderer!.root.findByType(TextInput).props.onChangeText(value));
    act(() => renderer!.root.findByType(TextInput).props.onSubmitEditing());
    return renderer!.root.findByType(TextInput).props.value as string;
  };
  expect(submit("Soup")).toBe("");
  expect(submit("Rice")).toBe("Rice");
  expect(rejected).toEqual(["duplicate", "limit"]);
});

it("TagsInput: the remove target is 44 and grows only into the gaps around the chip", () => {
  render(<TagsInput label="Tags" defaultTags={["Soup"]} composeRemoveLabel={(tag) => `Remove ${tag}`} />);
  const remove = hosts((node) => String(node.type) === "Pressable" && node.props.accessibilityLabel === "Remove Soup")[0]!;
  const { hitSlop } = remove.props as { hitSlop: Record<"top" | "bottom" | "left" | "right", number> };
  const style = flat(remove.props.style) as { paddingStart: number; paddingEnd: number };
  const chipInner = tagsInputRecipe.tag.minHeight - 2 * tagsInputRecipe.tag.borderWidth;
  expect(chipInner + hitSlop.top + hitSlop.bottom).toBe(control.minTouchTarget);
  expect(style.paddingStart + glyph.xs + style.paddingEnd + hitSlop.left + hitSlop.right).toBeGreaterThanOrEqual(control.minTouchTarget);
  expect(hitSlop.left).toBeLessThanOrEqual(tagsInputRecipe.tag.gap);
  expect(hitSlop.right).toBeLessThanOrEqual(tagsInputRecipe.frame.gap + tagsInputRecipe.tag.borderWidth);
});

it("TransferList: select-all leaves mixed with a state Android rebuilds", () => {
  render(
    <TransferList
      items={[{ id: "walk", label: "Walk", textValue: "Walk" }, { id: "meal", label: "Meal", textValue: "Meal" }]}
      labels={{ source: "Available", target: "Chosen", toTarget: "Add", toSource: "Remove", selectAll: "Select all", empty: "Empty" }}
    />,
  );
  const selectAll = () => hosts((node) => node.props.accessibilityLabel === "Available, Select all")[0]!;
  const row = (label: string) => hosts((node) => String(node.type) === "Pressable" && node.props.accessibilityLabel === label)[0]!;
  act(() => row("Walk").props.onPress());
  expect(selectAll().props.accessibilityState).toEqual({ checked: "mixed", busy: false, disabled: false });
  act(() => row("Meal").props.onPress());
  expect(selectAll().props.accessibilityState).toEqual({ checked: true, busy: false, disabled: false });
  act(() => row("Walk").props.onPress());
  act(() => row("Meal").props.onPress());
  expect(selectAll().props.accessibilityState).toEqual({ checked: false, busy: false, disabled: false });
});
