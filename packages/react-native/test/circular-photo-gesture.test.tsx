// The cropper's drag and pinch run together on one photo (2026-12-23). The first half checks the arithmetic; the second
// plays both gestures through the cropper's own handlers. Neither proves native gesture dispatch or the UI thread.
import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { HjmNativeProvider } from "../src/provider.js";
import { CircularPhotoCropper } from "../src/internal/circular-photo-cropper.js";
import { panCircularPhoto, pinchCircularPhoto, type PhotoPanReading } from "../src/internal/circular-photo-gesture.js";
import { __setWindowDimensions } from "./react-native.mock.js";
import { Button } from "../src/actions.js";

type Handlers = Record<string, (event: Record<string, number>, success?: boolean) => void>;
const native = vi.hoisted(() => ({ pan: {} as Handlers, pinch: {} as Handlers, style: undefined as undefined | (() => { transform: Record<string, number>[] }) }));
vi.mock("react-native-reanimated", async () => ({
  ...await import("./reanimated.stub.js"),
  useAnimatedStyle: (style: () => { transform: Record<string, number>[] }) => { native.style = style; return style(); },
}));
vi.mock("react-native-gesture-handler", () => {
  const record = (handlers: Handlers) => {
    const gesture: Record<string, (handler: Handlers[string]) => unknown> = {};
    for (const name of ["onStart", "onUpdate", "onEnd"]) gesture[name] = handler => { handlers[name] = handler; return gesture; };
    return gesture;
  };
  return { GestureHandlerRootView: "GestureRoot", GestureDetector: "GestureDetector",
    Gesture: { Pan: () => record(native.pan), Pinch: () => record(native.pinch), Simultaneous: () => ({}) } };
});
(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const reading = (x: number, y: number, pointers: number): PhotoPanReading => ({ x, y, pointers });
it("carries the photo's place through one, two and one fingers", () => {
  let photo = { zoom: 1, x: 0, y: 0 };
  let last = reading(0, 0, 1);
  const pan = (next: PhotoPanReading) => { photo = panCircularPhoto(photo, last, next); last = next; };
  pan(reading(30, 10, 1)); expect(photo).toEqual({ zoom: 1, x: 30, y: 10 });
  // A second finger moves the tracked point; the jump belongs to the finger, not to the photo.
  pan(reading(90, 10, 2)); expect(photo).toEqual({ zoom: 1, x: 30, y: 10 });
  pan(reading(95, 14, 2)); expect(photo).toEqual({ zoom: 1, x: 35, y: 14 });
  // The first finger lifts and the other keeps dragging.
  pan(reading(20, 60, 1)); expect(photo).toEqual({ zoom: 1, x: 35, y: 14 });
  pan(reading(25, 60, 1)); expect(photo).toEqual({ zoom: 1, x: 40, y: 14 });
});

it("scales the place with the zoom around the circle's centre, whatever the drag did in between", () => {
  let photo = pinchCircularPhoto({ zoom: 1, x: 20, y: -10 }, { zoom: 1, scale: 1 }, 1.5, 4);
  expect(photo).toEqual({ zoom: 1.5, x: 30, y: -15 });
  photo = panCircularPhoto(photo, reading(0, 0, 2), reading(6, 0, 2));
  photo = pinchCircularPhoto(photo, { zoom: 1, scale: 1 }, 3, 4);
  expect(photo).toEqual({ zoom: 3, x: 72, y: -30 });
  // The zoom stops a little past its limits, and the place stops with it.
  const past = pinchCircularPhoto(photo, { zoom: 1, scale: 1 }, 30, 4);
  expect(past).toMatchObject({ zoom: 4.8, x: expect.closeTo(72 * 1.6) });
  // Fingers that come back bring the photo back: what went past the limit is not lost.
  expect(pinchCircularPhoto(past, { zoom: 1, scale: 1 }, 3, 4)).toEqual({ zoom: 3, x: expect.closeTo(72), y: expect.closeTo(-30) });
  expect(pinchCircularPhoto({ zoom: 1, x: 10, y: 0 }, { zoom: 1, scale: 1 }, 0.1, 4)).toEqual({ zoom: 0.8, x: 8, y: 0 });
});

let tree: ReactTestRenderer | undefined;
beforeEach(() => {
  act(() => { tree = create(<HjmNativeProvider theme="light"><CircularPhotoCropper open source={{ uri: "file:///a.jpg", width: 1200, height: 1200 }} title="사진 맞추기"
    confirmLabel="바꾸기" cancelLabel="취소" safeAreaInsets={{ top: 0, bottom: 0 }} onCancel={() => undefined} onConfirm={() => undefined} /></HjmNativeProvider>); });
});
afterEach(() => { act(() => tree!.unmount()); tree = undefined; });
// The place is kept in circle widths, so a point can come back a rounding error away.
const near = (value: number) => Math.round(value * 1e6) / 1e6 || 0;
const photo = () => { const [x, y, scale] = native.style!().transform; return { x: near(x!.translateX!), y: near(y!.translateY!), zoom: scale!.scale! }; };
const drag = (translationX: number, numberOfPointers = 1) => ({ translationX, translationY: 0, numberOfPointers });

it("adds a drag once when a pinch starts during it, and keeps the zoom when the drag starts late", () => {
  native.pan.onStart!(drag(0)); native.pan.onUpdate!(drag(30));
  expect(photo()).toEqual({ x: 30, y: 0, zoom: 1 });
  native.pinch.onStart!({ scale: 1 });
  native.pan.onUpdate!(drag(30, 2)); expect(photo()).toEqual({ x: 30, y: 0, zoom: 1 });
  native.pinch.onUpdate!({ scale: 2 }); expect(photo()).toEqual({ x: 60, y: 0, zoom: 2 });
  native.pan.onUpdate!(drag(35, 2)); expect(photo()).toEqual({ x: 65, y: 0, zoom: 2 });
  native.pinch.onUpdate!({ scale: 2 }); expect(photo()).toEqual({ x: 65, y: 0, zoom: 2 });
  // The pinch ends first; the finger left behind keeps the photo where it is until it moves, and nothing settles yet.
  native.pinch.onEnd!({ scale: 2 }, true); native.pan.onUpdate!(drag(35, 1)); native.pan.onUpdate!(drag(40, 1));
  expect(photo()).toEqual({ x: 70, y: 0, zoom: 2 });
  native.pan.onEnd!(drag(40), true);
  expect(photo()).toEqual({ x: 70, y: 0, zoom: 2 });

  native.pinch.onStart!({ scale: 1 }); native.pinch.onUpdate!({ scale: 1.5 });
  expect(photo()).toEqual({ x: 105, y: 0, zoom: 3 });
  // The drag is recognised late and already carries the distance that woke it.
  native.pan.onStart!(drag(12, 2)); native.pan.onUpdate!(drag(12, 2)); native.pinch.onUpdate!({ scale: 1.5 });
  expect(photo()).toEqual({ x: 105, y: 0, zoom: 3 });
});

it("settles inside the limits only when the last finger's gesture ends", () => {
  native.pan.onStart!(drag(0)); native.pinch.onStart!({ scale: 1 });
  native.pinch.onUpdate!({ scale: 0.5 }); native.pan.onUpdate!(drag(0, 2)); native.pan.onUpdate!(drag(40, 2));
  native.pinch.onEnd!({ scale: 0.5 }, true);
  expect(photo()).toEqual({ x: 40, y: 0, zoom: 0.8 });
  native.pan.onEnd!(drag(40), false);
  expect(photo()).toEqual({ x: 0, y: 0, zoom: 1 });
});

it("returns to the starting zoom when the fingers do, also after passing a limit", () => {
  native.pan.onStart!(drag(0)); native.pan.onUpdate!(drag(10));
  native.pinch.onStart!({ scale: 1 });
  for (const scale of [6, 0.2]) {
    native.pinch.onUpdate!({ scale }); expect(photo().zoom).toBe(scale > 1 ? 4.8 : 0.8);
    native.pinch.onUpdate!({ scale: 1 }); expect(photo()).toEqual({ x: expect.closeTo(10), y: 0, zoom: 1 });
  }
});

it("keeps the framing when the window turns", () => {
  const confirm = vi.fn();
  const element = () => <HjmNativeProvider theme="light"><CircularPhotoCropper open source={{ uri: "file:///wide.jpg", width: 1500, height: 1000 }} title="사진 맞추기"
    confirmLabel="바꾸기" cancelLabel="취소" safeAreaInsets={{ top: 0, bottom: 0 }} onCancel={() => undefined} onConfirm={confirm} /></HjmNativeProvider>;
  const press = () => act(() => tree!.root.findAllByType(Button).find(node => node.props.children === "바꾸기")!.props.onPress());
  try {
    __setWindowDimensions({ width: 390, height: 844, scale: 3, fontScale: 1 });
    act(() => tree!.update(element()));
    native.pan.onStart!(drag(0)); native.pan.onUpdate!(drag(200)); native.pan.onEnd!(drag(200), true);
    // The circle is 342 wide and the photo 513: its edge is at the circle's.
    expect(photo()).toEqual({ x: 85.5, y: 0, zoom: 1 });
    press();
    __setWindowDimensions({ width: 844, height: 390, scale: 3, fontScale: 1 });
    act(() => tree!.update(element()));
    // Now 214.5 wide.
    expect(photo()).toEqual({ x: 53.625, y: 0, zoom: 1 });
    press();
    expect(confirm.mock.calls[1]).toEqual(confirm.mock.calls[0]);
  } finally { __setWindowDimensions({ width: 800, height: 600, scale: 2, fontScale: 1 }); }
});
