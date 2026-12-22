import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { Pressable, StyleSheet, Text } from "react-native";
import { afterEach, expect, it } from "vitest";
import { Button, IconButton } from "../src/actions.js";
import { HjmNativeProvider } from "../src/provider.js";
import { THEMES } from "@hjmds/design-contracts/colors";
import { buttonRecipe } from "@hjmds/design-contracts/recipes/base";
import { pressableStyle } from "./pressable-surface.js";
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let tree: ReactTestRenderer | undefined;
afterEach(() => { act(() => tree?.unmount()); tree = undefined; });
it.each(["light", "dark"] as const)("preserves every button tone background and border when selected in %s", theme => {
  const render = (selected: boolean) => {
    const node = <HjmNativeProvider theme={theme}>
      {(["primary", "secondary", "ghost", "danger", "dangerSecondary"] as const).map(tone => <Button key={tone} tone={tone} selected={selected}>Save</Button>)}
      <Button tone="link" selected={selected}>Save</Button>
      {(["primary", "secondary", "ghost", "danger"] as const).map(tone => <IconButton key={tone} label="Save" tone={tone} selected={selected}><Text>♥</Text></IconButton>)}
    </HjmNativeProvider>;
    act(() => { if (tree) tree.update(node); else tree = create(node); });
    return tree!.root.findAllByType(Pressable);
  };
  const style = (button: ReturnType<typeof render>[number]) => StyleSheet.flatten(typeof button.props.style === "function" ? button.props.style({ pressed: false }) : button.props.style);
  const idle = render(false).map(button => ({ ...style(button) }));
  render(true).forEach((button, index) => {
    const selected = style(button);
    expect(selected.backgroundColor).toBe(idle[index]!.backgroundColor);
    expect(selected.borderColor).toBe(idle[index]!.borderColor);
    expect(selected.borderWidth).toBe(idle[index]!.borderWidth);
    expect(button.props.accessibilityState.selected).toBe(true);
  });
});

it.each(["light", "dark"] as const)("draws dangerSecondary as an unfilled danger outline with danger text, pressed and disabled by the shared states, in %s", theme => {
  const node = <HjmNativeProvider theme={theme}>
    <Button tone="dangerSecondary">Delete</Button>
    <Button tone="dangerSecondary" disabled>Delete</Button>
    <Button tone="dangerSecondary" selected>Delete</Button>
  </HjmNativeProvider>;
  act(() => { tree = create(node); });
  const colors = THEMES[theme];
  const [idle, disabled, selected] = tree!.root.findAllByType(Pressable);
  const paint = (button: typeof idle) => pressableStyle(button!);
  expect(paint(idle)).toMatchObject({ backgroundColor: "transparent", borderColor: colors.danger, borderWidth: 1, opacity: 1 });
  act(() => idle!.props.onPressIn({ nativeEvent: {} }));
  expect(paint(idle).opacity).toBe(buttonRecipe.opacity.pressed);
  act(() => idle!.props.onPressOut({ nativeEvent: {} }));
  expect(paint(disabled).opacity).toBe(buttonRecipe.opacity.disabled);
  const label = (button: typeof idle) => StyleSheet.flatten(button!.findByType(Text).props.style);
  expect(label(idle).color).toBe(colors.danger);
  // Selection keeps the danger colour (the colour is the warning, not a resting state).
  expect(label(selected).color).toBe(colors.danger);
});
