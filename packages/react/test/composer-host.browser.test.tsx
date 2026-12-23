import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { HjmProvider } from "../src/provider.js";
import { MessageComposer } from "../src/screens.js";
import "../src/styles.css";
it("separates visible copy, links validation, releases typing and preserves IME and pending drafts", async () => {
  const host = document.createElement("div"); document.body.append(host);
  const root = createRoot(host), send = vi.fn(), blur = vi.fn(), remove = vi.fn();
  (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  const props = {label:"사진이나 메시지를 보내세요",placeholder:"메시지",sendLabel:"전송",value:"한글 초안",onValueChange:vi.fn(),onSend:send,onBlur:blur,submitMode:"send" as const,description:"20자 남음",invalid:true,sendIcon:<span>↑</span>,attachments:[{id:"photo",removeLabel:"사진 삭제",disabled:true,preview:<span>로컬 사진</span>}],onRemoveAttachment:remove};
  try {
    await act(async () => root.render(<HjmProvider><MessageComposer {...props}/></HjmProvider>));
    const input = host.querySelector("textarea")!;
    expect(input.placeholder).toBe("메시지"); expect(input.getAttribute("aria-label")).toBe(props.label);
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(document.getElementById(input.getAttribute("aria-describedby")!)?.textContent).toBe("20자 남음");
    const key = async (extra: KeyboardEventInit = {}) => {const event = new KeyboardEvent("keydown",{key:"Enter",bubbles:true,cancelable:true,...extra}); await act(async () => {input.dispatchEvent(event);}); return event;};
    for (const extra of [{shiftKey:true},{isComposing:true},{keyCode:229}]) expect((await key(extra)).defaultPrevented).toBe(false);
    expect(send).not.toHaveBeenCalled();
    expect((await key()).defaultPrevented).toBe(true); expect(send).toHaveBeenCalledWith(props.value);
    await act(async () => {input.focus(); input.blur();}); expect(blur).toHaveBeenCalledOnce();
    expect(host.querySelector<HTMLButtonElement>('[aria-label="사진 삭제"]')?.disabled).toBe(true);
    await act(async () => root.render(<HjmProvider><MessageComposer {...props} pending/></HjmProvider>));
    await key(); expect(send).toHaveBeenCalledOnce(); expect(remove).not.toHaveBeenCalled(); expect(input.value).toBe(props.value);
  } finally {await act(async () => root.unmount()); host.remove();}
});
it("keeps a quick emoji and the send action inside maxLength, counted as the field counts it", async () => {
  const host = document.createElement("div"); document.body.append(host);
  const root = createRoot(host), change = vi.fn(), send = vi.fn();
  (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  const render = (value: string, maxLength?: number) => act(async () => root.render(<HjmProvider><MessageComposer label="댓글" sendLabel="보내기" value={value} onValueChange={change} onSend={send} submitMode="send"
    {...(maxLength === undefined ? {} : { maxLength })} quickInserts={{ label: "이모지", items: [{ id: "heart", emoji: "❤", label: "하트" }, { id: "smile", emoji: "😀", label: "웃음" }] }} /></HjmProvider>));
  const quick = (label: string) => host.querySelector<HTMLButtonElement>(`[aria-label="${label}"]`)!;
  const sendButton = () => [...host.querySelectorAll("button")].find(node => node.textContent === "보내기")!;
  const enter = () => act(async () => { host.querySelector("textarea")!.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true })); });
  try {
    await render("가나다", 5);
    expect(quick("웃음").disabled).toBe(false);
    await render("가나다라", 5);
    // One place is left: the one-unit heart fits, the two-unit smile does not.
    expect(quick("하트").disabled).toBe(false); expect(quick("웃음").disabled).toBe(true);
    await act(async () => quick("하트").click()); expect(change).toHaveBeenCalledWith("가나다라❤");
    await render("가나다라마", 5); expect(sendButton().disabled).toBe(false);
    // A draft the product restored over the limit is kept, not sent.
    await render("가나다라마바", 5); expect(sendButton().disabled).toBe(true); await enter(); expect(send).not.toHaveBeenCalled();
    await render("가나다라마바"); expect(quick("웃음").disabled).toBe(false); await enter(); expect(send).toHaveBeenCalledOnce();
  } finally { await act(async () => root.unmount()); host.remove(); }
});
