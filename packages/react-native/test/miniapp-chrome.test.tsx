// 2026-12-07 Utilverse mini-app launcher: capsule leading/inline actions, and grouped TopBar tools.
import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { Pressable, StyleSheet, View } from "react-native";
import { spacing } from "@hjmds/design-contracts/foundations";
import { bottomNavigationRecipe, topBarRecipe } from "@hjmds/design-contracts/recipes";
import { afterEach, expect, it, vi } from "vitest";
import { BottomNavigation, HjmNativeProvider, Text, TopBar, TopBarActionGroup } from "../src/index.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let renderer: ReactTestRenderer | undefined;
afterEach(() => {
  act(() => renderer?.unmount());
  renderer = undefined;
});

const items = [
  { id: "feed", label: "번뚝", icon: { name: "home" } },
  { id: "chat", label: "채팅", icon: { name: "search" } },
  { id: "me", label: "나", icon: { name: "notifications" } },
] as const;

it("draws the leading round frame in capsule paint and puts an inline primary action among the destinations", () => {
  act(() => {
    renderer = create(
      <HjmNativeProvider theme="dark">
        <BottomNavigation
          descriptor={{ accessibilityLabel: "주요 탐색", selectedKey: "feed", items }}
          configuration={{ presentation: "capsule", labels: "hidden", primaryActionPlacement: "inline" }}
          placement="overlay"
          renderIcon={({ name }) => <Text>{name}</Text>}
          onActivate={vi.fn()}
          getItemTestID={(item) => `dest-${item.id}`}
          leadingAction={<Pressable accessibilityRole="button" accessibilityLabel="홈으로" testID="home" onPress={vi.fn()} />}
          primaryAction={<Pressable accessibilityRole="button" accessibilityLabel="만들기" testID="create" onPress={vi.fn()} />}
        />
      </HjmNativeProvider>,
    );
  });
  const tree = renderer!;
  const frame = tree.root.findByProps({ testID: "hjm-bottom-navigation-leading-action" });
  const style = StyleSheet.flatten(frame.props.style);
  const density = bottomNavigationRecipe.density.regular;
  // The dark theme's line comes out of the padding, so the bar is as tall as in a light one (2026-12-30).
  const diameter = density.itemMinHeight + spacing.xxs * 2;
  expect(style).toMatchObject({ width: diameter, height: diameter, borderRadius: 999 });
  // Same paint as the capsule list beside it, so dark mode and profiles cannot make the two drift apart.
  const list = tree.root.find((node) => node.props.accessibilityRole === "tablist");
  const listStyle = StyleSheet.flatten(list.props.style);
  expect(style.backgroundColor).toBe(listStyle.backgroundColor);
  expect(style.borderColor).toBe(listStyle.borderColor);
  expect(listStyle.borderWidth).toBe(bottomNavigationRecipe.presentations.capsule.darkBorderWidth);
  expect(listStyle.padding + listStyle.borderWidth).toBe(spacing.xxs);
  expect(frame.findByProps({ testID: "home" }).props.accessibilityLabel).toBe("홈으로");

  // Inline action renders once, inside the destination row before index floor(3 / 2) = 1, not after the capsule.
  expect(tree.root.findAllByProps({ testID: "create" }).filter((node) => typeof node.type !== "string")).toHaveLength(1);
  const rowChildren = list.findAll((node) => node.props.testID === "create" || String(node.props.testID ?? "").startsWith("dest-"), { deep: true })
    .filter((node) => node.type === Pressable)
    .map((node) => node.props.testID);
  expect(rowChildren).toEqual(["dest-feed", "create", "dest-chat", "dest-me"]);
});

it("keeps the adjacent primary action and rejects a leading action outside the capsule", () => {
  const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
  expect(() => act(() => {
    renderer = create(
      <HjmNativeProvider>
        <BottomNavigation
          descriptor={{ accessibilityLabel: "주요 탐색", selectedKey: "feed", items }}
          configuration={{ presentation: "floating" }}
          renderIcon={() => null}
          onActivate={vi.fn()}
          leadingAction={<View />}
        />
      </HjmNativeProvider>,
    );
  })).toThrow("leadingAction requires capsule presentation");
  error.mockRestore();
  act(() => {
    renderer = create(
      <HjmNativeProvider>
        <BottomNavigation
          descriptor={{ accessibilityLabel: "주요 탐색", selectedKey: "feed", items }}
          configuration={{ presentation: "capsule" }}
          renderIcon={() => null}
          onActivate={vi.fn()}
          getItemTestID={(item) => `dest-${item.id}`}
          primaryAction={<Pressable accessibilityLabel="만들기" testID="create" onPress={vi.fn()} />}
        />
      </HjmNativeProvider>,
    );
  });
  const list = renderer!.root.find((node) => node.props.accessibilityRole === "tablist");
  expect(list.findAll((node) => node.props.testID === "create")).toHaveLength(0);
  expect(renderer!.root.findAll((node) => node.type === Pressable && node.props.testID === "create")).toHaveLength(1);
});

it("groups trailing TopBar tools in one pill with a named button per tool", () => {
  const more = vi.fn();
  const close = vi.fn();
  act(() => {
    renderer = create(
      <HjmNativeProvider theme="light">
        <TopBar
          title="더치페이"
          centered={false}
          actions={(
            <TopBarActionGroup
              accessibilityLabel="미니앱 메뉴"
              actions={[
                { id: "more", accessibilityLabel: "더보기", onPress: more, renderIcon: ({ size }) => <Text>{`more-${size}`}</Text> },
                { id: "close", accessibilityLabel: "닫기", onPress: close, renderIcon: ({ size }) => <Text>{`close-${size}`}</Text> },
              ]}
            />
          )}
        />
      </HjmNativeProvider>,
    );
  });
  const tree = renderer!;
  const group = tree.root.find((node) => node.props.role === "group");
  expect(group.props.accessibilityLabel).toBe("미니앱 메뉴");
  expect(StyleSheet.flatten(group.props.style)).toMatchObject({ height: topBarRecipe.actionGroup.height, borderRadius: 999 });
  const buttons = group.findAll((node) => node.type === Pressable);
  expect(buttons.map((node) => node.props.accessibilityLabel)).toEqual(["더보기", "닫기"]);
  expect(buttons.every((node) => node.props.accessibilityRole === "button")).toBe(true);
  expect(StyleSheet.flatten(buttons[0]!.props.style({ pressed: false })).minWidth).toBe(44);
  expect(buttons[0]!.props.hitSlop).toEqual({ top: 0, bottom: 0 });
  // One hidden divider between the two tools.
  expect(group.findAll((node) => node.type === View && node.props.pointerEvents === "none" && node.props.style?.width === 1)).toHaveLength(1);
  act(() => buttons[1]!.props.onPress());
  expect(close).toHaveBeenCalledTimes(1);
  expect(more).not.toHaveBeenCalled();
  expect(() => act(() => {
    tree.update(<HjmNativeProvider><TopBarActionGroup actions={[{ id: "close", accessibilityLabel: "닫기", onPress: close, renderIcon: () => null }]} /></HjmNativeProvider>);
  })).toThrow(RangeError);
});
