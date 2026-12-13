import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { expect, it, vi } from "vitest";
import { ChoiceRow } from "../src/choice-row.js";
import { List, ListRow } from "../src/data-display.js";
import { Sheet } from "../src/overlays.js";
import { Text } from "../src/primitives.js";
import { HjmNativeProvider } from "../src/provider.js";
import Check from "lucide-react-native/icons/check";

const items = [{ value: "system", label: "기기 설정" }, { value: "ko", label: "한국어" }, { value: "en", label: "English" }];
/** The sheet's choice rows: the selectable ListRows (`selected` stated; the settings row and item pictures do not). */
const choices = (tree: ReactTestRenderer) => tree.root.findAll((node) => node.type === ListRow && node.props.selected !== undefined);
const choice = (tree: ReactTestRenderer, label: string) => choices(tree).find((row) => row.props.title === label)!;
const errorText = (tree: ReactTestRenderer) => tree.root.findAll((node) => node.type === Text && node.props.accessibilityRole === "alert");

it("keeps the sheet open with the error and the confirmed value when the save fails, and closes on success", async () => {
  let reject!: () => void;
  let resolve!: () => void;
  const change = vi.fn()
    .mockImplementationOnce(() => new Promise<void>((_, fail) => { reject = () => fail(new Error("offline")); }))
    .mockImplementationOnce(() => new Promise<void>((done) => { resolve = done; }));
  let tree!: ReactTestRenderer;
  act(() => { tree = create(<HjmNativeProvider><ChoiceRow title="언어" items={items} value="ko" onValueChange={change} closeLabel="닫기" errorLabel="저장하지 못했어요" /></HjmNativeProvider>); });
  expect(tree.root.findByType(ListRow).props.description).toBe("한국어");
  act(() => tree.root.findByType(ListRow).props.onPress());
  expect(tree.root.findByType(Sheet).props.open).toBe(true);
  expect(tree.root.findAllByType(ListRow)[0]!.props.accessibilityState).toEqual({ expanded: true });

  act(() => choice(tree, "English").props.onPress());
  expect(change).toHaveBeenCalledWith("en");
  expect(tree.root.findByType(Sheet).props.busy).toBe(true);
  expect(choices(tree).every((row) => row.props.disabled)).toBe(true);
  await act(async () => { reject(); });
  expect(tree.root.findByType(Sheet).props.open).toBe(true);
  expect(errorText(tree).map((node) => node.props.children)).toEqual(["저장하지 못했어요"]);
  expect(choices(tree).filter((row) => row.props.selected).map((row) => row.props.title)).toEqual(["한국어"]);

  act(() => choice(tree, "English").props.onPress());
  expect(errorText(tree)).toEqual([]);
  await act(async () => { resolve(); });
  expect(tree.root.findByType(Sheet).props.open).toBe(false);
  act(() => tree.unmount());
});

it("closes at once for a synchronous save and passes the row density through", () => {
  const change = vi.fn();
  let tree!: ReactTestRenderer;
  act(() => { tree = create(<HjmNativeProvider><ChoiceRow title="언어" items={items} value="ko" onValueChange={change} closeLabel="닫기" density="compact" /></HjmNativeProvider>); });
  expect(tree.root.findByType(ListRow).props.density).toBe("compact");
  act(() => tree.root.findByType(ListRow).props.onPress());
  act(() => choice(tree, "English").props.onPress());
  expect(change).toHaveBeenCalledWith("en");
  expect(tree.root.findByType(Sheet).props.open).toBe(false);
  act(() => tree.unmount());
});

it("shows the question as the sheet's visible title and the choices as one filled card with a check on the chosen row", () => {
  const change = vi.fn();
  let tree!: ReactTestRenderer;
  act(() => { tree = create(<HjmNativeProvider><ChoiceRow title="언어" sheetTitle="앱 언어" items={items} value="ko" onValueChange={change} closeLabel="닫기" /></HjmNativeProvider>); });
  act(() => tree.root.findByType(ListRow).props.onPress());
  expect(tree.root.findByType(Sheet).props).toMatchObject({ title: "앱 언어", titleVisibility: "visible" });
  expect(tree.root.findByType(List).props).toMatchObject({ label: "앱 언어", appearance: "filled" });
  // The chosen row is a selectable ListRow, so ListRow draws the shared chosen check; ChoiceRow adds no trailing of its own.
  expect(choices(tree).map((row) => [row.props.title, row.props.selected, row.props.trailing])).toEqual([["기기 설정", false, undefined], ["한국어", true, undefined], ["English", false, undefined]]);
  // Every choice keeps the check's box (the empty one too) and only the chosen one draws the check.
  const marks = tree.root.findAll((node) => node.props.testID === "hjm-list-row-selection" && typeof node.type !== "string");
  expect(marks.map((mark) => mark.findAll((node) => node.type === Check).length)).toEqual([0, 1, 0]);
  // Re-picking the checked choice confirms it: the sheet closes without a save.
  act(() => choice(tree, "한국어").props.onPress());
  expect(change).not.toHaveBeenCalled();
  expect(tree.root.findByType(Sheet).props.open).toBe(false);
  act(() => tree.unmount());
});

it("shows the confirmed item's picture on the row and boxes every item's picture in the sheet", () => {
  const art = (name: string) => <ListRow title={name} />;
  const pictured = [{ value: "meadow", label: "들판", leading: art("meadow") }, { value: "night", label: "밤하늘", leading: art("night") }, { value: "plain", label: "기본" }];
  let tree!: ReactTestRenderer;
  act(() => { tree = create(<HjmNativeProvider><ChoiceRow title="셸 테마" items={pictured} value="night" onValueChange={() => {}} closeLabel="닫기" /></HjmNativeProvider>); });
  const row = tree.root.findAllByType(ListRow)[0]!;
  expect(row.props.leading.props.title).toBe("night");
  act(() => row.props.onPress());
  const sheetItems = choices(tree).map((choiceRow) => choiceRow.props) as unknown as readonly { leading: { props: { style: { width: number; height: number }; children: unknown } } }[];
  expect(sheetItems.map((item) => [item.leading.props.style.width, item.leading.props.style.height])).toEqual([[40, 40], [40, 40], [40, 40]]);
  expect(sheetItems.map((item) => (item.leading.props.children as { props?: { title: string } } | undefined)?.props?.title ?? null)).toEqual(["meadow", "night", null]);
  act(() => tree.unmount());
});

it("keeps the product row leading and leaves items unboxed without pictures", () => {
  let tree!: ReactTestRenderer;
  act(() => { tree = create(<HjmNativeProvider><ChoiceRow title="언어" leading="icon" items={items} value="ko" onValueChange={() => {}} closeLabel="닫기" /></HjmNativeProvider>); });
  expect(tree.root.findByType(ListRow).props.leading).toBe("icon");
  act(() => tree.root.findByType(ListRow).props.onPress());
  expect(choices(tree).every((choiceRow) => choiceRow.props.leading === undefined)).toBe(true);
  act(() => tree.unmount());
});

it("lets the host own the sheet state so a screen can close it when it loses focus", () => {
  const openChange = vi.fn();
  let tree!: ReactTestRenderer;
  const row = (open: boolean) => <HjmNativeProvider><ChoiceRow title="언어" items={items} value="ko" onValueChange={() => {}} closeLabel="닫기" open={open} onOpenChange={openChange} /></HjmNativeProvider>;
  act(() => { tree = create(row(false)); });
  act(() => tree.root.findByType(ListRow).props.onPress());
  expect(openChange).toHaveBeenLastCalledWith(true);
  expect(tree.root.findByType(Sheet).props.open).toBe(false);
  act(() => tree.update(row(true)));
  expect(tree.root.findByType(Sheet).props.open).toBe(true);
  act(() => tree.update(row(false)));
  expect(tree.root.findByType(Sheet).props.open).toBe(false);
  expect(() => act(() => { tree.update(<HjmNativeProvider><ChoiceRow title="언어" items={items} value="ko" onValueChange={() => {}} closeLabel="닫기" open /></HjmNativeProvider>); })).toThrow(TypeError);
  act(() => tree.unmount());
});

it("passes leadingIcon to the row and refuses it together with leading", () => {
  let tree!: ReactTestRenderer;
  const icon = { color: "#007aff", render: () => null };
  act(() => { tree = create(<HjmNativeProvider><ChoiceRow title="언어" items={items} value="ko" onValueChange={() => {}} closeLabel="닫기" leadingIcon={icon} /></HjmNativeProvider>); });
  const row = tree.root.findAllByType(ListRow)[0]!;
  expect(row.props.leadingIcon).toBe(icon);
  expect(row.props.leading).toBeUndefined();
  expect(() => act(() => { tree.update(<HjmNativeProvider><ChoiceRow title="언어" items={items} value="ko" onValueChange={() => {}} closeLabel="닫기" leadingIcon={icon} leading={null} /></HjmNativeProvider>); })).toThrow(TypeError);
  act(() => tree.unmount());
});
