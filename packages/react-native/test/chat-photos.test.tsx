import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { PanResponder, Pressable, Text, View, type GestureResponderEvent, type PanResponderCallbacks, type PanResponderGestureState } from "react-native";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { HjmNativeProvider } from "../src/provider.js";
import { IconButton } from "../src/actions.js";
import { ChatMessage, type ChatMessageProps } from "../src/screens.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

// 2026-12-31 Utilverse DM photos: a held or double-tapped photo works as a text bubble does, and several photos are one stack.
let tree: ReactTestRenderer | undefined;
beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { if (tree) act(() => tree!.unmount()); tree = undefined; vi.useRealTimers(); vi.restoreAllMocks(); });

const onPress = vi.fn(), onValueChange = vi.fn();
const photos = (count: number) => Array.from({ length: count }, (_, index) => ({ id: `p${index}`, label: `사진 ${index + 1}`, preview: <Text>{`그림 ${index + 1}`}</Text>, onPress: () => onPress(index) }));
const reactions = { label: "메시지에 반응", closeLabel: "닫기", value: null, onValueChange, options: [{ id: "heart", emoji: "❤️", label: "하트" }], doubleTapValue: "heart" };
function render(props: Partial<ChatMessageProps>) {
  onPress.mockClear(); onValueChange.mockClear();
  act(() => { tree = create(<HjmNativeProvider reducedMotion><ChatMessage direction="incoming" author="서연" timestamp="14:32" {...props}>{null}</ChatMessage></HjmNativeProvider>); });
}
const photo = (label: string) => tree!.root.findAll(node => node.type === Pressable && node.props.accessibilityLabel === label)[0]!;
const menuButtons = () => tree!.root.findAllByType(IconButton).filter(node => node.props.label === reactions.label);

it("leaves pressable photos and their ⋮ button as they were without mediaHold", () => {
  render({ media: photos(2), reactions });
  expect(menuButtons()).toHaveLength(1);
  expect(photo("사진 1").props.onLongPress).toBeUndefined();
  act(() => photo("사진 1").props.onPress());
  expect(onPress).toHaveBeenCalledExactlyOnceWith(0);
});

it("opens a held photo after the double-tap window and gives the reaction on the second tap", () => {
  render({ media: photos(2), reactions: { ...reactions, mediaHold: true } });
  expect(menuButtons()).toHaveLength(0);
  act(() => photo("사진 2").props.onPress());
  expect(onPress).not.toHaveBeenCalled();
  act(() => { vi.advanceTimersByTime(300); });
  expect(onPress).toHaveBeenCalledExactlyOnceWith(1);
  // Three quick taps: one reaction, and the third does not open the viewer.
  act(() => { for (let tap = 0; tap < 3; tap += 1) photo("사진 1").props.onPress(); vi.advanceTimersByTime(1000); });
  expect(onValueChange).toHaveBeenCalledExactlyOnceWith("heart");
  expect(onPress).toHaveBeenCalledTimes(1);
});

it("opens nothing under a finger that came down again, and nothing at all once it is a hold", () => {
  render({ media: photos(1), reactions: { ...reactions, mediaHold: true } });
  act(() => { photo("사진 1").props.onPress(); vi.advanceTimersByTime(200); photo("사진 1").props.onPressIn(); vi.advanceTimersByTime(450); });
  expect(onPress).not.toHaveBeenCalled();
  act(() => { photo("사진 1").props.onLongPress(); vi.advanceTimersByTime(1000); });
  expect(onPress).not.toHaveBeenCalled();
  expect(onValueChange).not.toHaveBeenCalled();
});

it("opens at once when nothing waits for a second tap", () => {
  const { doubleTapValue: _none, ...plain } = reactions;
  render({ media: photos(1), reactions: { ...plain, mediaHold: true } });
  act(() => photo("사진 1").props.onPress());
  expect(onPress).toHaveBeenCalledOnce();
});

it("opens the menu from a held photo and from its accessibility action, with a preview that cannot be pressed", () => {
  const reply = vi.fn();
  render({ media: photos(1), reactions: { ...reactions, mediaHold: true }, replyAction: { label: "답장", onPress: reply } });
  const preview = () => tree!.root.findAll(node => node.props.testID === "hjm-hold-menu-preview" && typeof node.type === "string");
  const act1 = (actionName: string) => act(() => photo("사진 1").props.onAccessibilityAction({ nativeEvent: { actionName } }));
  expect(photo("사진 1").props.accessibilityActions).toEqual([{ name: "menu", label: "메시지에 반응" }, { name: "reply", label: "답장" }]);
  act1("reply");
  expect(reply).toHaveBeenCalledOnce();
  act(() => photo("사진 1").props.onLongPress());
  expect(preview()).toHaveLength(1);
  expect(preview()[0]!.findAll(node => node.type === Pressable)).toHaveLength(0);
});

it("draws a stack as one element that turns, and shows the photo in front only to a press", () => {
  render({ media: photos(5), mediaLayout: "stack", reactions: { ...reactions, mediaHold: true } });
  expect(menuButtons()).toHaveLength(0);
  const drawn = () => new Set(tree!.root.findAllByType(Text).map(node => node.props.children).filter(text => typeof text === "string" && text.startsWith("그림")));
  // The one in front, two behind it and the next one waiting.
  expect(drawn()).toEqual(new Set(["그림 1", "그림 2", "그림 3", "그림 4"]));
  expect(photo("사진 1").props).toMatchObject({ accessibilityRole: "adjustable", accessibilityValue: { text: "1/5" } });
  act(() => photo("사진 1").props.onAccessibilityAction({ nativeEvent: { actionName: "increment" } }));
  expect(photo("사진 2").props.accessibilityValue).toEqual({ text: "2/5" });
  act(() => { photo("사진 2").props.onPress(); vi.advanceTimersByTime(300); });
  expect(onPress).toHaveBeenCalledExactlyOnceWith(1);
});

it("gives a sideways drag to the stack only where it has another photo", () => {
  const configs: PanResponderCallbacks[] = [];
  const original = PanResponder.create;
  vi.spyOn(PanResponder, "create").mockImplementation(config => { configs.push(config); return original(config); });
  render({ media: photos(3), mediaLayout: "stack", timestampPresentation: "swipe", replyAction: { label: "답장", onPress: vi.fn(), swipeWithTimestamp: true } });
  const event = {} as GestureResponderEvent;
  const move = (dx: number) => ({ dx, dy: 0, vx: 0, vy: 0 }) as PanResponderGestureState;
  const row = configs.find(config => config.onMoveShouldSetPanResponder)!;
  const stack = () => configs.filter(config => !config.onMoveShouldSetPanResponder).at(-1)!;
  expect(row.onMoveShouldSetPanResponderCapture!(event, move(-40))).toBe(true);
  act(() => tree!.root.findAll(node => node.type === View && typeof node.props.onTouchStart === "function")[0]!.props.onTouchStart());
  // On the first photo: forward belongs to the stack, back to the row's reply.
  expect(row.onMoveShouldSetPanResponderCapture!(event, move(-40))).toBe(false);
  expect(stack().onMoveShouldSetPanResponderCapture!(event, move(-40))).toBe(true);
  expect(row.onMoveShouldSetPanResponderCapture!(event, move(40))).toBe(true);
  expect(stack().onMoveShouldSetPanResponderCapture!(event, move(40))).toBe(false);
  act(() => { const turning = stack(); turning.onPanResponderGrant!(event, move(0)); turning.onPanResponderMove!(event, move(-90)); turning.onPanResponderRelease!(event, move(-90)); });
  expect(photo("사진 2")).toBeDefined();
  expect(onPress).not.toHaveBeenCalled();
});
