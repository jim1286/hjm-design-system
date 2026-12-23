import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { TextInput } from "react-native";
import { expect, it, vi } from "vitest";
import { HjmNativeProvider } from "../src/provider.js";
import { MessageComposer } from "../src/screens.js";
import { TextArea } from "../src/inputs.js";
import { IconButton } from "../src/actions.js";
import { Text } from "../src/primitives.js";
(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
it("preserves host blur, validation, native newline, and local photo-only receipt ownership", () => {
  const send = vi.fn(), blur = vi.fn(), remove = vi.fn();
  const props = {label:"사진이나 메시지를 보내세요",placeholder:"메시지",sendLabel:"보내기",value:"",onValueChange:vi.fn(),onSend:send,onBlur:blur,description:"준비 중",invalid:true,sendIcon:<Text>↑</Text>,attachments:[{id:"local",removeLabel:"사진 삭제",disabled:true,preview:<Text>사진</Text>}],onRemoveAttachment:remove};
  let tree!: ReactTestRenderer;
  act(() => {tree = create(<HjmNativeProvider><MessageComposer {...props}/></HjmNativeProvider>);});
  const input = tree.root.findByType(TextArea);
  expect(input.props.accessibilityLabel).toBe(props.label);
  expect(input.props.placeholder).toBe("메시지");
  expect(input.props.description).toBe("준비 중");
  expect(input.props.invalid).toBe(true);
  expect(input.props.submitBehavior).toBe("newline");
  act(() => {input.props.onBlur(); input.props.onSubmitEditing();});
  expect(blur).toHaveBeenCalledOnce(); expect(send).not.toHaveBeenCalled();
  const removal = tree.root.findAllByType(IconButton).find(node => node.props.label === "사진 삭제")!;
  expect(removal.props.disabled).toBe(true);
  act(() => removal.props.onPress()); expect(remove).not.toHaveBeenCalled();
  act(() => tree.root.findAllByType(IconButton).find(node => node.props.label === "보내기")!.props.onPress());
  expect(send).toHaveBeenCalledWith(""); expect(tree.root.findByType(TextArea).props.value).toBe("");
  act(() => tree.update(<HjmNativeProvider><MessageComposer {...props} pending submitMode="send"/></HjmNativeProvider>));
  act(() => tree.root.findByType(TextArea).props.onSubmitEditing()); expect(send).toHaveBeenCalledOnce();
  act(() => tree.unmount());
});
it("keeps a quick emoji and the send action inside maxLength, counted as the field counts it", () => {
  const change = vi.fn(), send = vi.fn();
  const render = (value: string, maxLength?: number) => <HjmNativeProvider><MessageComposer label="댓글" sendLabel="보내기" value={value} onValueChange={change} onSend={send} submitMode="send" sendIcon={<Text>↑</Text>}
    {...(maxLength === undefined ? {} : { maxLength })} quickInserts={{ label: "이모지", items: [{ id: "heart", emoji: "❤", label: "하트" }, { id: "smile", emoji: "😀", label: "웃음" }] }} /></HjmNativeProvider>;
  let tree!: ReactTestRenderer;
  const quick = (label: string) => tree.root.find(node => String(node.type) === "Pressable" && node.props.accessibilityLabel === label).props;
  const submit = () => act(() => { tree.root.findByType(TextArea).props.onSubmitEditing(); tree.root.findAllByType(IconButton).find(node => node.props.label === "보내기")!.props.onPress(); });
  act(() => { tree = create(render("가나다", 5)); });
  // One emoji of two UTF-16 units fits the last two places exactly.
  expect(quick("웃음")).toMatchObject({ disabled: false });
  act(() => tree.update(render("가나다라", 5)));
  // One place is left: the one-unit heart fits, the two-unit smile does not.
  expect(quick("하트")).toMatchObject({ disabled: false, accessibilityState: { disabled: false } });
  expect(quick("웃음")).toMatchObject({ disabled: true, accessibilityState: { disabled: true } });
  act(() => quick("하트").onPress()); expect(change).toHaveBeenCalledWith("가나다라❤");
  act(() => tree.update(render("가나다라마", 5))); submit(); expect(send).toHaveBeenCalledTimes(2);
  // A draft the product restored over the limit is kept, not sent.
  act(() => tree.update(render("가나다라마바", 5))); submit(); expect(send).toHaveBeenCalledTimes(2);
  act(() => tree.update(render("가나다라마바"))); expect(quick("웃음").disabled).toBe(false); submit(); expect(send).toHaveBeenCalledTimes(4);
  act(() => tree.unmount());
});
it("keeps the editor open while a message is sent, without taking what is typed or sending again", () => {
  const change = vi.fn(), send = vi.fn();
  const render = (props: { pending?: boolean; disabled?: boolean; value?: string }) => <HjmNativeProvider><MessageComposer label="메시지" sendLabel="보내기" value="안녕" submitMode="send" onValueChange={change} onSend={send} {...props} /></HjmNativeProvider>;
  let tree!: ReactTestRenderer;
  act(() => { tree = create(render({})); });
  const editor = () => tree.root.findByType(TextInput);
  act(() => tree.update(render({ pending: true })));
  expect(editor().props).toMatchObject({ editable: true, value: "안녕", accessibilityState: { busy: true, disabled: false } });
  act(() => { editor().props.onChangeText("안녕하"); editor().props.onSubmitEditing(); });
  expect(change).not.toHaveBeenCalled(); expect(send).not.toHaveBeenCalled();
  // A failed send leaves the draft open again; a delivered one is cleared by the host in the same editor.
  act(() => tree.update(render({})));
  act(() => editor().props.onChangeText("안녕하")); expect(change).toHaveBeenCalledExactlyOnceWith("안녕하");
  act(() => tree.update(render({ value: "" })));
  expect(editor().props).toMatchObject({ editable: true, value: "" });
  act(() => tree.update(render({ disabled: true }))); expect(editor().props.editable).toBe(false);
  act(() => tree.unmount());
});
/** A composer on a clock of its own; `type` reports a change made at that time, as TextInput does. */
const onClock = () => {
  const change = vi.fn(), clock = vi.spyOn(performance, "now");
  let tree!: ReactTestRenderer;
  const editor = () => tree.root.findByType(TextInput).props;
  return {
    change,
    at: (now: number, props: { pending?: boolean; value: string }) => act(() => {
      clock.mockReturnValue(now);
      const ui = <HjmNativeProvider><MessageComposer label="메시지" sendLabel="보내기" onValueChange={change} onSend={vi.fn()} {...props} /></HjmNativeProvider>;
      if (tree) tree.update(ui); else tree = create(ui);
    }),
    type: (text: string, timeStamp: number) => act(() => { editor().onChange({ timeStamp, nativeEvent: { text } }); editor().onChangeText(text); }),
    end: () => { act(() => tree.unmount()); clock.mockRestore(); },
  };
};
it("does not bring a sent message back with a change made before it was cleared, whatever the change did", () => {
  const { change, at, type, end } = onClock();
  at(1000, { value: "안녕" }); at(1100, { value: "안녕", pending: true }); at(2000, { value: "" });
  type("안녕하", 1990); type("안녀", 1995); type("the ", 1999);
  expect(change).not.toHaveBeenCalled();
  // The clear is still on its way to the screen: the first key of a new message, and one more on the old text.
  type("안녕하", 2030); expect(change).not.toHaveBeenCalled();
  type("ㅇ", 2060); expect(change).toHaveBeenCalledExactlyOnceWith("ㅇ");
  end();
});
it("takes a new message that starts with the sent one, and deleting in a text filled in without the keyboard", () => {
  const { change, at, type, end } = onClock();
  at(1000, { value: "확인" }); at(1100, { value: "확인", pending: true }); at(2000, { value: "" });
  type("확인했습니다", 9000); expect(change).toHaveBeenLastCalledWith("확인했습니다");
  at(10000, { value: "👍" }); at(10100, { value: "👍", pending: true }); at(11000, { value: "" }); at(12000, { value: "👍👍👍" });
  type("👍👍", 13000); expect(change).toHaveBeenLastCalledWith("👍👍");
  end();
});
it("goes on from the draft when the send failed", () => {
  const { change, at, type, end } = onClock();
  at(1000, { value: "안녕" }); at(1100, { value: "안녕", pending: true }); at(2000, { value: "안녕" });
  type("안녕하", 1990); expect(change).toHaveBeenCalledExactlyOnceWith("안녕하");
  at(2010, { value: "안녕하" }); type("안녕하세", 2020); expect(change).toHaveBeenLastCalledWith("안녕하세");
  end();
});
