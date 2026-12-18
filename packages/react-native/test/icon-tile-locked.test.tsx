import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { Pressable, StyleSheet, View } from "react-native";
import { afterEach, expect, it, vi } from "vitest";
import { iconTileRecipe } from "@hjmds/design-contracts/screen-patterns";
import { IconTile } from "../src/screens.js";
import { Text } from "../src/primitives.js";
import { HjmNativeProvider } from "../src/provider.js";
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let tree: ReactTestRenderer | undefined;
afterEach(() => { act(() => tree?.unmount()); tree = undefined; });
const mount = (node: React.ReactNode) => { act(() => { tree = create(<HjmNativeProvider>{node}</HjmNativeProvider>); }); return tree!; };

it("keeps a locked tile pressable, dims the frame and label, and names the lock", () => {
  const activate = vi.fn();
  const t = mount(<IconTile label="날씨" icon={<Text>☀</Text>} onActivate={activate} locked lockedLabel="로그인 필요" accessory={<View testID="lock" />} />);
  const pressable = t.root.findByType(Pressable);
  expect(pressable.props.disabled).toBe(false);
  expect(pressable.props.accessibilityLabel).toBe("날씨, 로그인 필요");
  act(() => pressable.props.onPress());
  expect(activate).toHaveBeenCalledTimes(1);
  const dimmed = t.root.findAll(n => n.type === View && StyleSheet.flatten(n.props.style)?.opacity === iconTileRecipe.locked.opacity);
  expect(dimmed.length).toBeGreaterThan(0);
  expect(dimmed.some(n => n.findAllByProps({ testID: "lock" }).length > 0)).toBe(false);
  const holder = StyleSheet.flatten(t.root.findByProps({ testID: "hjm-icon-tile-accessory" }).props.style);
  expect(holder).toMatchObject({ position: "absolute", top: -iconTileRecipe.accessory.offset, end: -iconTileRecipe.accessory.offset });
  const overlay = StyleSheet.flatten(t.root.findByProps({ testID: "hjm-icon-tile-accessory" }).parent!.props.style);
  expect(overlay).toMatchObject({ width: iconTileRecipe.iconSize, height: iconTileRecipe.iconSize, marginLeft: -iconTileRecipe.iconSize / 2 });
});

it("places a bottom-end accessory and rejects a lock without onActivate or a reason", () => {
  const t = mount(<IconTile label="도구" icon={<Text>A</Text>} accessory={<View />} accessoryPlacement="bottom-end" />);
  expect(StyleSheet.flatten(t.root.findByProps({ testID: "hjm-icon-tile-accessory" }).props.style).bottom).toBe(-iconTileRecipe.accessory.offset);
  expect(() => mount(<IconTile label="x" icon={<Text>x</Text>} onActivate={() => {}} locked />)).toThrow(TypeError);
  expect(() => mount(<IconTile label="x" icon={<Text>x</Text>} locked lockedLabel="잠김" />)).toThrow(TypeError);
});

// 2026-12-08 Utilverse HOME_FOLDERS_DESIGN H2: an edit-state remove disc on the top-start corner beside the update dot.
it("places a start accessory on the top-start corner, pressable and readable on a static tile only", () => {
  const t = mount(<IconTile label="도구" icon={<Text>A</Text>} accessory={<View testID="dot" />} startAccessory={<View testID="remove" accessible accessibilityLabel="도구 홈에서 빼기" />} />);
  const holder = t.root.findByProps({ testID: "hjm-icon-tile-start-accessory" });
  expect(StyleSheet.flatten(holder.props.style)).toMatchObject({ position: "absolute", top: -iconTileRecipe.accessory.offset, start: -iconTileRecipe.accessory.offset });
  expect(holder.parent!.props.pointerEvents).toBe("box-none");
  expect(holder.parent!.props.accessibilityElementsHidden).toBeUndefined();
  expect(t.root.findAllByProps({ testID: "dot" }).length).toBeGreaterThan(0);
  act(() => t.unmount());
  const active = mount(<IconTile label="도구" icon={<Text>A</Text>} onActivate={() => {}} startAccessory={<View />} />);
  const decorative = active.root.findByProps({ testID: "hjm-icon-tile-start-accessory" }).parent!;
  expect(decorative.props.pointerEvents).toBe("none");
  expect(decorative.props.accessibilityElementsHidden).toBe(true);
});

// 2026-12-18 Utilverse home: a launcher cut its rows from the first tile it measured, drawn at fillMinSize.
it("draws a filling icon at the edge of the product's fillWidth from the first render", () => {
  const edges: number[] = [];
  mount(<IconTile label="도구" size="fill" fillWidth={60} icon={({ edge }) => { edges.push(edge); return <Text>A</Text>; }} />);
  expect(edges[0]).toBe(60);
  edges.length = 0;
  mount(<IconTile label="도구" size="fill" fillWidth={90} icon={({ edge }) => { edges.push(edge); return <Text>A</Text>; }} />);
  expect(edges[0]).toBe(iconTileRecipe.fillMaxSize);
  edges.length = 0;
  mount(<IconTile label="도구" size="fill" icon={({ edge }) => { edges.push(edge); return <Text>A</Text>; }} />);
  expect(edges[0]).toBe(iconTileRecipe.fillMinSize);
});
