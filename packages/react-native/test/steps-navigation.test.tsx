import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { expect, it, vi } from "vitest";
import { Pressable, Text } from "react-native";
import { HjmNativeProvider } from "../src/provider.js";
import { Steps } from "../src/steps.js";
(globalThis as {IS_REACT_ACT_ENVIRONMENT?:boolean}).IS_REACT_ACT_ENVIRONMENT = true;
it("allows every reading step while retaining default linear navigation", () => {
  let tree: ReactTestRenderer;
  const press=vi.fn(), steps=[{id:"a",label:"전체"},{id:"b",label:"화면"},{id:"c",label:"서버"}];
  const common={statusLabels:{pending:"다음",current:"현재",complete:"이전",error:"오류"},composeAccessibleName:({label}:{label:string})=>label,onStepPress:press};
  act(()=>{tree=create(<HjmNativeProvider><Steps {...common} descriptor={{steps,currentStepId:"b"}} /></HjmNativeProvider>)});
  try {
    expect(tree!.root.findAllByType(Pressable)).toHaveLength(1);
    act(()=>tree.update(<HjmNativeProvider><Steps {...common} descriptor={{steps,currentStepId:"b",navigationMode:"free"}} /></HjmNativeProvider>));
    const buttons=tree!.root.findAllByType(Pressable);expect(buttons).toHaveLength(3);
    expect(buttons[1]!.props.accessibilityState.selected).toBe(true);
    act(()=>buttons[2]!.props.onPress());expect(press).toHaveBeenCalledWith("c");
    act(()=>buttons[0]!.props.onPress());expect(press).toHaveBeenCalledWith("a");
  } finally {act(()=>tree!.unmount());}
});

it("toggles the compact overview without opening future form steps and renders only the vertical cursor slot", () => {
  let tree: ReactTestRenderer;
  const press = vi.fn(); const body = vi.fn((id:string)=><Text>{id}</Text>);
  const common = {descriptor:{steps:[{id:"a",label:"기본"},{id:"b",label:"취향"},{id:"c",label:"확인"}],currentStepId:"b"},
    statusLabels:{pending:"예정",current:"진행 중",complete:"완료",error:"오류"},composeAccessibleName:({label}:{label:string})=>label,onStepPress:press};
  act(()=>{tree=create(<HjmNativeProvider><Steps {...common} presentation="compact" overviewLabel="전체 단계" /></HjmNativeProvider>)});
  try {
    expect(tree!.root.findAllByType(Pressable)).toHaveLength(1);
    act(()=>tree!.root.findByType(Pressable).props.onPress());
    const buttons = tree!.root.findAllByType(Pressable);
    expect(buttons).toHaveLength(2);
    expect(buttons[0]!.props.accessibilityState.expanded).toBe(true);
    act(()=>buttons[1]!.props.onPress()); expect(press).toHaveBeenCalledWith("a");
    act(()=>tree!.update(<HjmNativeProvider><Steps {...common} presentation="vertical" renderStepContent={body} /></HjmNativeProvider>));
    expect(body.mock.calls.map(([id])=>id)).toEqual(["b"]);
  } finally {act(()=>tree!.unmount());}
});

it("hides the visible status word on request and puts a trailing value beside the step, outside its name", () => {
  let tree: ReactTestRenderer;
  const steps = [{ id: "plan", label: "정했어요" }, { id: "draw", label: "그리고 있어요" }, { id: "check", label: "확인할게요" }];
  const statusLabels = { pending: "대기", current: "진행 중", complete: "완료", error: "멈춤" };
  const common = { descriptor: { steps, currentStepId: "draw" }, statusLabels, composeAccessibleName: ({ label }: { label: string }) => label, presentation: "vertical" as const };
  const texts = () => tree!.root.findAllByType(Text).map((node) => node.props.children);
  act(() => { tree = create(<HjmNativeProvider><Steps {...common} /></HjmNativeProvider>); });
  try {
    expect(texts()).toEqual(expect.arrayContaining(["완료", "진행 중", "대기"]));
    const trailing = vi.fn((id: string) => id === "draw" ? <Text accessibilityLabel="9초">0:09</Text> : null);
    act(() => tree!.update(<HjmNativeProvider><Steps {...common} statusLabelVisibility="hidden" renderStepTrailing={trailing} /></HjmNativeProvider>));
    expect(texts()).not.toEqual(expect.arrayContaining(["완료"]));
    expect(texts()).not.toEqual(expect.arrayContaining(["진행 중"]));
    // The status stays in each step's hint.
    const named = tree!.root.findAll((node) => node.props.accessible === true && node.props.accessibilityLabel === "그리고 있어요");
    expect(named[0]!.props.accessibilityHint).toBe("진행 중");
    // The value is beside the named step element, not inside it.
    const value = tree!.root.findAll((node) => node.type === Text && node.props.children === "0:09")[0]!;
    let inside = false;
    for (let node = value.parent; node; node = node.parent) if (node.props.accessibilityLabel === "그리고 있어요") inside = true;
    expect(inside).toBe(false);
    expect(trailing.mock.calls.map(([id]) => id)).toEqual(["plan", "draw", "check"]);
    expect(() => act(() => tree!.update(<HjmNativeProvider><Steps {...common} presentation="focus" renderStepTrailing={trailing} /></HjmNativeProvider>))).toThrow(TypeError);
  } finally { act(() => tree!.unmount()); }
});
