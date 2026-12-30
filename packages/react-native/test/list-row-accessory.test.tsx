import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { Pressable, Text as NativeText } from "react-native";
import { afterEach, expect, it } from "vitest";
import { ListRow } from "../src/data-display.js";
import Check from "lucide-react-native/icons/check";
import { HjmNativeProvider, useHjmNativeTheme } from "../src/provider.js";
import { Text } from "../src/primitives.js";

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let tree: ReactTestRenderer | undefined;
afterEach(() => { act(() => tree?.unmount()); tree = undefined; });
function flat(style: unknown): Record<string, unknown> {
  return Array.isArray(style) ? Object.assign({}, ...style.map(flat)) : style && typeof style === "object" ? style as Record<string, unknown> : {};
}
const byTestId = (id: string) => tree!.root.findAll(node => node.props.testID === id && typeof node.type !== "string");

it.each(["ltr", "rtl"] as const)("draws the disclosure chevron after trailing inside the row command (%s)", direction => {
  act(() => { tree = create(<HjmNativeProvider direction={direction}>
    <ListRow title="버전" trailingText="1.2" trailingAccessory="disclosure" onPress={() => {}} trailingAction={<Text>도구</Text>} />
  </HjmNativeProvider>); });
  const [accessory] = byTestId("hjm-list-row-accessory");
  expect(accessory).toBeDefined();
  expect(accessory!.props).toMatchObject({ accessible: false, accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants" });
  // Trailing value → chevron at the 8 accessory gap (row gap 12 − 4).
  expect(flat(accessory!.props.style)).toMatchObject({ marginStart: -4, flexShrink: 0 });
  const command = tree!.root.findByType(Pressable);
  expect(command.findAll(node => node === accessory)).toHaveLength(1);
  // Order inside the command: trailing value, then the chevron.
  const json = JSON.stringify(tree!.toJSON());
  expect(json.indexOf("1.2")).toBeLessThan(json.indexOf("hjm-list-row-accessory"));
  // The spoken name stays the row text; the chevron adds nothing to it.
  expect(command.props.accessibilityLabel).toBe("버전, 1.2");
  // The separate action is a sibling of the command, not inside it.
  expect(command.findAll(node => node.props.children === "도구")).toHaveLength(0);
});

it("adds no chevron by default and keeps the loading row's accessory box", () => {
  act(() => { tree = create(<HjmNativeProvider><ListRow title="계정" onPress={() => {}} /></HjmNativeProvider>); });
  expect(byTestId("hjm-list-row-accessory")).toHaveLength(0);
  act(() => tree!.update(<HjmNativeProvider><ListRow title="계정" loading trailingAccessory="disclosure" /></HjmNativeProvider>));
  expect(flat(byTestId("hjm-list-row-accessory")[0]!.props.style)).toMatchObject({ width: 20, height: 20 });
});

it("marks a selected row with a decorative brand check, keeps the box while unselected and adds no fill or border", () => {
  let brand: string | undefined;
  function Brand() { brand = useHjmNativeTheme().colors.contentBrand; return null; }
  const view = (selected?: boolean) => <HjmNativeProvider><Brand />
    <ListRow title="언어" trailingText="한국어" trailingAccessory="disclosure" onPress={() => {}} {...(selected === undefined ? {} : { selected })} />
  </HjmNativeProvider>;
  act(() => { tree = create(view(true)); });
  const command = tree!.root.findByType(Pressable);
  const [mark] = byTestId("hjm-list-row-selection");
  expect(mark!.props).toMatchObject({ accessible: false, accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants" });
  // Trailing value → check → chevron, each at the 8 mark gap; the check never replaces the chevron.
  expect(flat(mark!.props.style)).toMatchObject({ width: 20, height: 20, marginStart: -4, flexShrink: 0 });
  expect(flat(byTestId("hjm-list-row-accessory")[0]!.props.style)).toMatchObject({ marginStart: -4 });
  const json = JSON.stringify(tree!.toJSON());
  expect(json.indexOf("한국어")).toBeLessThan(json.indexOf("hjm-list-row-selection"));
  expect(json.indexOf("hjm-list-row-selection")).toBeLessThan(json.indexOf("hjm-list-row-accessory"));
  const check = mark!.findByType(Check);
  expect(check.props).toMatchObject({ color: brand, size: 20, strokeWidth: 2.5 });
  // Selection is spoken by the row; the mark adds nothing to the name, and the row paints no fill or box.
  expect(command.props.accessibilityState).toMatchObject({ selected: true });
  expect(command.props.accessibilityLabel).toBe("언어, 한국어");
  const selectedStyle = flat(command.props.style({ pressed: false }));
  expect(selectedStyle.backgroundColor ?? "transparent").toBe("transparent");
  expect(selectedStyle.borderWidth).toBeUndefined();

  // Unselected but selectable: the same box without the glyph, so choosing the row never reflows it.
  act(() => tree!.update(view(false)));
  const [empty] = byTestId("hjm-list-row-selection");
  expect(flat(empty!.props.style)).toMatchObject({ width: 20, height: 20 });
  expect(empty!.findAllByType(Check)).toHaveLength(0);
  expect(flat(tree!.root.findByType(Pressable).props.style({ pressed: false }))).toEqual(
    expect.objectContaining({ paddingHorizontal: selectedStyle.paddingHorizontal, minHeight: selectedStyle.minHeight }));

  // Not a selectable row: no box at all, and the chevron keeps its trailing-value gap.
  act(() => tree!.update(view()));
  expect(byTestId("hjm-list-row-selection")).toHaveLength(0);
});

it("keeps the frame with a separate action free of a selected fill or border", () => {
  act(() => { tree = create(<HjmNativeProvider>
    <ListRow title="라이트" selected onPress={() => {}} trailingAction={<Text>도구</Text>} />
  </HjmNativeProvider>); });
  const command = tree!.root.findByType(Pressable);
  const frame = tree!.root.findAll(node => typeof node.type === "string" && node.props.children?.[1]?.type === Pressable)[0]
    ?? command.parent!;
  const frameStyle = flat(frame.props.style);
  expect(frameStyle.backgroundColor).toBeUndefined();
  expect(frameStyle.borderWidth).toBeUndefined();
  // The check is inside the command, before the separate action.
  expect(command.findAll(node => node.props.testID === "hjm-list-row-selection" && typeof node.type !== "string")).toHaveLength(1);
});

it("draws a done checklist row struck through in the tertiary ink and reports it as checked", () => {
  // 2026-12-13 Utilverse QA: a done item looked like an open one apart from the product's leading circle.
  let palette!: ReturnType<typeof useHjmNativeTheme>["colors"];
  function Probe() { palette = useHjmNativeTheme().colors; return null; }
  act(() => { tree = create(<HjmNativeProvider><Probe />
    <ListRow title="우유 사기" completed onPress={() => {}} />
    <ListRow title="빵 사기" completed={false} onPress={() => {}} />
    <ListRow title="일반" tone="danger" onPress={() => {}} />
  </HjmNativeProvider>); });
  const title = (text: string) => flat(tree!.root.findAll(node => node.type === Text && node.props.children === text)[0]!.props.style);
  const rows = tree!.root.findAllByType(Pressable);
  expect(title("우유 사기")).toMatchObject({ color: palette.textSub, textDecorationLine: "line-through" });
  // The strike follows the text colour: no separate decoration colour that could stay dark.
  expect(title("우유 사기").textDecorationColor).toBeUndefined();
  expect(title("빵 사기").textDecorationLine).toBeUndefined();
  expect(title("빵 사기").color).toBe(palette.textBody);
  expect(rows[0]!.props.accessibilityState).toMatchObject({ checked: true, disabled: false });
  expect(rows[1]!.props.accessibilityState).toMatchObject({ checked: false });
  // Rows outside a checklist keep their state as before: no checked key at all.
  expect("checked" in rows[2]!.props.accessibilityState).toBe(false);
  // Full opacity: half opacity means disabled, and a done item is still pressable.
  expect(flat(rows[0]!.props.style({ pressed: false })).opacity).toBe(1);
  expect(() => act(() => { tree!.update(<HjmNativeProvider><ListRow title="x" selected completed onPress={() => {}} /></HjmNativeProvider>); })).toThrow(/not both/);
});

it("colours the value text with Text's tone of the same name and keeps it in place and in the spoken name (2026-12-20)", () => {
  // Utilverse QA round 35: only the title took a tone, so a mini-app moved the amount into a `trailing` node to colour
  // it and the amount vanished (trailingText wins). The value stays in description / trailingText and only its ink moves.
  const tones = ["danger", "warning", "success", "info", "brand"] as const;
  let palette!: ReturnType<typeof useHjmNativeTheme>["colors"];
  function Probe() { palette = useHjmNativeTheme().colors; return null; }
  act(() => { tree = create(<HjmNativeProvider><Probe />
    {tones.map(tone => <Text key={tone} tone={tone}>{`probe-${tone}`}</Text>)}
    <ListRow title="기본" description="설명" trailingText="값" onPress={() => {}} />
    <ListRow title="미납" description="5월" descriptionTone="info" trailingText="300,000원" trailingTextTone="danger" onPress={() => {}} />
    {tones.map(tone => <ListRow key={tone} title={`제목-${tone}`} tone={tone} description={`설명-${tone}`} descriptionTone={tone}
      trailingText={`값-${tone}`} trailingTextTone={tone} onPress={() => {}} />)}
  </HjmNativeProvider>); });
  // The drawn (host) colour, so a Text probe and the row slots are compared as rendered.
  const ink = (text: string) => flat(tree!.root.findAll(node => node.type === NativeText && [node.props.children].flat().includes(text))[0]!.props.style).color;
  for (const tone of tones) {
    const expected = ink(`probe-${tone}`);
    expect(expected).toBeTypeOf("string");
    expect([ink(`제목-${tone}`), ink(`설명-${tone}`), ink(`값-${tone}`)]).toEqual([expected, expected, expected]);
  }
  // Omitted: the recipe inks as before (body title, muted description and trailing text).
  expect([ink("기본"), ink("설명"), ink("값")]).toEqual([palette.textBody, palette.textMuted, palette.textMuted]);
  const rows = tree!.root.findAllByType(Pressable);
  expect(rows[1]!.props.accessibilityLabel).toBe("미납, 5월, 300,000원");
});

it("draws description parts as one text, each in its own tone, and speaks them joined", () => {
  let palette!: ReturnType<typeof useHjmNativeTheme>["colors"];
  function Probe() { palette = useHjmNativeTheme().colors; return null; }
  act(() => { tree = create(<HjmNativeProvider><Probe />
    <ListRow title="과자" description={[{ text: "3,000원 · " }, { text: "2개", tone: "danger" }]} descriptionTone="subtle" descriptionLines={1} onPress={() => {}} />
    <ListRow title="빈 설명" description={[{ text: "" }]} onPress={() => {}} />
  </HjmNativeProvider>); });
  const host = (text: string) => tree!.root.findAll(node => node.type === NativeText && [node.props.children].flat().includes(text))[0]!;
  expect(flat(host("3,000원 · ").props.style).color).toBe(palette.textSub);
  expect(host("3,000원 · ").props.numberOfLines).toBe(1);
  expect(flat(host("2개").props.style).color).toBe(palette.danger);
  const rows = tree!.root.findAllByType(Pressable);
  expect(rows.map(row => row.props.accessibilityLabel)).toEqual(["과자, 3,000원 · 2개", "빈 설명"]);
});
