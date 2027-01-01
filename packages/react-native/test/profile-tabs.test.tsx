import { useState } from "react";
import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { Animated, Pressable, TextInput } from "react-native";
import { expect, it, vi } from "vitest";
import { spring } from "@hjmds/design-contracts/foundations";
import { tabsRecipe } from "@hjmds/design-contracts/recipes";
import type { HjmDesignProfile } from "@hjmds/design-contracts/design-profile";
import { HjmNativeProvider } from "../src/provider.js";
import { Tabs, type TabsAppearance } from "../src/navigation.js";
import { TextField } from "../src/inputs.js";
import { Text } from "../src/primitives.js";
import { flatProduct, roundProduct } from "./fixtures/product-profile.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
function Draft() {
  const [value, setValue] = useState("initial");
  return <TextField label="Draft" value={value} onValueChange={setValue} />;
}
const items = [{ id: "draft", label: "Draft tab", panel: <Draft /> }, { id: "history", label: "History", panel: <Text>History</Text> }, { id: "details", label: "Details", panel: <Text>Details</Text> }];

it("inherits profiles while keeping editor state, explicit overrides and vertical fallback", () => {
  let tree!: ReactTestRenderer;
  const render = (profile?: HjmDesignProfile, appearance?: TabsAppearance, vertical = false) => <HjmNativeProvider {...(profile ? { designProfile: profile } : {})}>
    <Tabs label="Sections" items={items} mountPolicy="visited" {...(appearance ? { appearance } : {})} orientation={vertical ? "vertical" : "horizontal"} />
  </HjmNativeProvider>;
  const buttons = () => tree.root.findAllByType(Pressable).filter(node => node.props.accessibilityLabel !== undefined && node.props.onLayout);
  const marks = () => tree.root.findAll(node => typeof node.type === "string" && node.props.testID === "hjm-tabs-mark");
  try {
    act(() => { tree = create(render()); });
    act(() => buttons().forEach((button, i) => button.props.onLayout({ nativeEvent: { layout: { x: i * 100, y: 0, width: 100, height: 44 } } })));
    const editor = tree.root.findByType(TextInput); act(() => editor.props.onChangeText("kept draft"));
    act(() => buttons()[1]!.props.onPress());
    for (const profile of [roundProduct, flatProduct]) {
      act(() => tree.update(render(profile)));
      expect(marks()).toHaveLength(profile.interactions.selectionMotion === "slide" ? 1 : 0);
      expect(tree.root.findByType(TextInput)).toBe(editor); expect(editor.props.value).toBe("kept draft");
      expect(buttons()[1]!.props.accessibilityState.selected).toBe(true);
    }
    act(() => tree.update(render(roundProduct, "standard"))); expect(marks()).toHaveLength(0);
    act(() => tree.update(render(roundProduct, "gooey"))); expect(tree.root.findAllByType(Animated.View).some(node => node.props.style.height === tabsRecipe.gooeyIndicatorHeight)).toBe(true); expect(marks()).toHaveLength(0);
    act(() => tree.update(render(roundProduct, "slide", true))); expect(marks()[0]!.props.style.width.current).toBe(2); // vertical: the line slides along the edge
    act(() => tree.update(render())); expect(marks()).toHaveLength(1); expect(editor.props.value).toBe("kept draft");
  } finally { act(() => tree.unmount()); }
});

it("slides the mark with the shared spring and places it at once under reduced motion or selectionMotion none", () => {
  let tree!: ReactTestRenderer;
  const render = (props: { reduced?: boolean; motion?: "none" } = {}) => <HjmNativeProvider reducedMotion={props.reduced ?? false}><Tabs label="Sections" items={items} {...(props.motion ? { selectionMotion: props.motion } : {})} /></HjmNativeProvider>;
  const buttons = () => tree.root.findAllByType(Pressable).filter(node => node.props.onLayout);
  const marks = () => tree.root.findAll(node => typeof node.type === "string" && node.props.testID === "hjm-tabs-mark");
  const springs = vi.spyOn(Animated, "spring");
  const travelled = () => springs.mock.calls.filter(([value]) => value === marks()[0]!.props.style.left).map(([, configuration]) => configuration);
  try {
    act(() => { tree = create(render()); });
    act(() => buttons().forEach((button, i) => button.props.onLayout({ nativeEvent: { layout: { x: i * 100, y: 0, width: 100, height: 44 } } })));
    expect(travelled()).toHaveLength(0);
    act(() => buttons()[1]!.props.onPress());
    expect(travelled()).toEqual([expect.objectContaining({ toValue: 100, stiffness: spring.move.stiffness })]);
    expect(buttons()[1]!.props.accessibilityState.selected).toBe(true);
    act(() => tree.update(render({ reduced: true }))); springs.mockClear();
    act(() => buttons()[2]!.props.onPress());
    expect(travelled()).toHaveLength(0); expect(marks()[0]!.props.style.left.current).toBe(200);
    expect(marks()[0]!.props.accessible).toBe(false);
    act(() => tree.update(render({ motion: "none" }))); expect(marks()).toHaveLength(0);
  } finally { act(() => tree.unmount()); springs.mockRestore(); }
});
