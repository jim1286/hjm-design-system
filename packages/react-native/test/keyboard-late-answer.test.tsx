import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { Keyboard } from "react-native";
import { afterEach, expect, it } from "vitest";
import { useKeyboardAvoidanceHost, type NestedKeyboardOwners } from "../src/keyboard.js";
import { HjmNativeProvider } from "../src/provider.js";

// 2026-12-24 react-native-web answers measureInWindow after the call. A sheet saved and closed meanwhile left the footer
// lifted for a keyboard that was gone.
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const keyboard = Keyboard as typeof Keyboard & { __emit(event: string, height?: number, frame?: object): void };
let tree: ReactTestRenderer | undefined, answers: (() => void)[] = [], overlap = 0, owners: NestedKeyboardOwners;
const host = { current: { measureInWindow: (read: (x: number, y: number, width: number, height: number) => void) => { answers.push(() => read(0, 0, 400, 800)); } } };
function Host({ enabled }: { enabled: boolean }) { ({ overlap, nestedOwners: owners } = useKeyboardAvoidanceHost(host, enabled)); return null; }
const ui = (enabled = true) => <HjmNativeProvider><Host enabled={enabled} /></HjmNativeProvider>;
const show = () => act(() => keyboard.__emit("keyboardDidShow", 300, { screenY: 500 }));
const hide = () => act(() => keyboard.__emit("keyboardDidHide"));
const answer = () => act(() => { for (const told of answers.splice(0)) told(); });
afterEach(() => { act(() => tree?.unmount()); tree = undefined; answers = []; keyboard.__emit("keyboardDidHide"); });

it("meets the keyboard by an answer that comes while it still stands", () => {
  act(() => { tree = create(ui()); });
  show(); answer();
  expect(overlap).toBe(300);
});
it.each([
  ["hidden", hide],
  ["taken by a region inside", () => act(() => owners.claim({}, true))],
  ["no longer this host's to meet", () => act(() => tree!.update(ui(false)))],
])("drops an answer about a keyboard that is %s by then", (_name, change) => {
  act(() => { tree = create(ui()); });
  show(); change(); answer();
  expect(overlap).toBe(0);
});
