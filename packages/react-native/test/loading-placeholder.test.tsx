import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { afterEach, expect, it } from "vitest";
import { StyleSheet, Text, View } from "react-native";
import { ChatScreen, CompositionLayout, ScreenLayout } from "../src/screens.js";
import { HjmNativeProvider } from "../src/provider.js";

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let tree: ReactTestRenderer | undefined;
afterEach(() => { if (tree) act(() => tree!.unmount()); tree = undefined; });
const render = (node: React.ReactElement) => { act(() => { tree = create(<HjmNativeProvider>{node}</HjmNativeProvider>); }); return tree!; };

it.each(["composition", "screen"] as const)("draws the %s loading placeholder in place, announced once as busy", kind => {
  const loading = { kind: "loading" as const, title: "기록을 불러오는 중" };
  const placeholder = <View testID="shape" />;
  const t = render(kind === "composition"
    ? <CompositionLayout title="공격" state={loading} loadingPlaceholder={placeholder}><Text>본문</Text></CompositionLayout>
    : <ScreenLayout title="선수" state={loading} loadingPlaceholder={placeholder}><Text>본문</Text></ScreenLayout>);
  const busy = t.root.findAll(node => node.props.accessibilityRole === "progressbar" && node.props.accessibilityState?.busy === true && typeof node.type !== "string");
  expect(busy.length).toBeGreaterThan(0);
  expect(busy[0]!.props.accessibilityLabel).toBe("기록을 불러오는 중");
  expect(t.root.findByProps({ testID: "shape" })).toBeTruthy();
  expect(t.root.findAll(node => node.props.children === "본문")).toHaveLength(0);
});

it("stretches a screen's placeholder to the body height, and leaves a composition's at its content height", () => {
  const loading = { kind: "loading" as const, title: "불러오는 중" };
  const wrappers = (t: ReactTestRenderer) => t.root.findAll(node => typeof node.type !== "string" && (node.props.accessibilityRole === "progressbar" || node.props.importantForAccessibility === "no-hide-descendants") && node.findAll(inner => inner.props.testID === "shape").length > 0);
  const screen = render(<ScreenLayout title="피드" scroll="content" state={loading} loadingPlaceholder={<View testID="shape" style={{ flex: 1 }} />}><Text>본문</Text></ScreenLayout>);
  const stretched = wrappers(screen);
  expect(stretched.length).toBeGreaterThanOrEqual(2);
  for (const node of stretched) expect(StyleSheet.flatten(node.props.style)).toMatchObject({ flexGrow: 1 });
  act(() => tree!.unmount()); tree = undefined;
  const composition = render(<CompositionLayout title="공격" state={loading} loadingPlaceholder={<View testID="shape" />}><Text>본문</Text></CompositionLayout>);
  for (const node of wrappers(composition)) expect(StyleSheet.flatten(node.props.style)?.flexGrow).toBeUndefined();
});

it("keeps a chat's composer in place but inert while its placeholder loads, and hides it under a spinner", () => {
  const loading = { kind: "loading" as const, title: "메시지를 불러오는 중" };
  const composer = <View testID="composer" />;
  const inert = (t: ReactTestRenderer) => t.root.findAll(node => typeof node.type !== "string" && node.props.pointerEvents === "none" && node.props.importantForAccessibility === "no-hide-descendants" && node.findAll(inner => inner.props.testID === "composer").length > 0);
  const drawn = render(<ChatScreen title="대화" state={loading} loadingPlaceholder={<View testID="shape" />} composer={composer}><Text>본문</Text></ChatScreen>);
  expect(drawn.root.findAll(node => node.props.testID === "composer").length).toBeGreaterThan(0);
  expect(inert(drawn).length).toBeGreaterThan(0);
  act(() => tree!.unmount()); tree = undefined;
  const spinner = render(<ChatScreen title="대화" state={loading} composer={composer}><Text>본문</Text></ChatScreen>);
  expect(spinner.root.findAll(node => node.props.testID === "composer")).toHaveLength(0);
});

it("keeps the shared state group for empty and error even with a placeholder", () => {
  const t = render(<CompositionLayout title="공격" state={{ kind: "empty", title: "기록이 없어요" }} loadingPlaceholder={<View testID="shape" />}><Text>본문</Text></CompositionLayout>);
  expect(t.root.findAll(node => node.props.testID === "shape")).toHaveLength(0);
  expect(t.root.findAll(node => node.props.children === "기록이 없어요").length).toBeGreaterThan(0);
});
