import { act, StrictMode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { AlertDialog, Dialog } from "../src/overlays.js";
import { HjmProvider } from "../src/provider.js";
import "../src/styles.css";

let host: HTMLDivElement; let root: Root;
beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  host = document.createElement("div"); document.body.append(host); root = createRoot(host);
});
afterEach(async () => { await act(async () => root.unmount()); host.remove(); });

it("confirms an AlertDialog mounted open under StrictMode", async () => {
  const change = vi.fn();
  await act(async () => root.render(<StrictMode><HjmProvider><AlertDialog open onOpenChange={change}
    request={{ mode: "confirm", title: "삭제할까요?", description: "되돌릴 수 없어요.", confirmLabel: "삭제", cancelLabel: "취소" }} /></HjmProvider></StrictMode>));
  const confirm = [...document.querySelectorAll<HTMLButtonElement>(".hjm-alert-dialog button")].find((button) => button.textContent === "삭제")!;
  await act(async () => confirm.click());
  expect(change).toHaveBeenCalledWith(false, { reason: "confirm" });
});

it("retries with the action of the render on screen", async () => {
  const signedOut = vi.fn(async () => { throw new Error("no session"); }), signedIn = vi.fn(async () => undefined);
  const render = (onConfirm: () => Promise<void>) => act(async () => root.render(<HjmProvider><AlertDialog defaultOpen trigger={<button type="button">열기</button>}
    request={{ mode: "confirm", title: "삭제할까요?", description: "되돌릴 수 없어요.", confirmLabel: "삭제", cancelLabel: "취소", onConfirm, fallbackErrorMessage: "지우지 못했어요." }} /></HjmProvider>));
  const confirm = () => [...document.querySelectorAll<HTMLButtonElement>(".hjm-alert-dialog button")].find((button) => button.textContent === "삭제")!;
  await render(signedOut);
  await act(async () => confirm().click());
  await render(signedIn);
  await act(async () => confirm().click());
  expect(signedOut).toHaveBeenCalledOnce();
  expect(signedIn).toHaveBeenCalledOnce();
});

it("asks again when its owner refuses the close after the confirmation", async () => {
  const change = vi.fn();
  await act(async () => root.render(<HjmProvider><AlertDialog open onOpenChange={change}
    request={{ mode: "confirm", title: "삭제할까요?", description: "되돌릴 수 없어요.", confirmLabel: "삭제", cancelLabel: "취소" }} /></HjmProvider>));
  const confirm = () => [...document.querySelectorAll<HTMLButtonElement>(".hjm-alert-dialog button")].find((button) => button.textContent === "삭제")!;
  await act(async () => confirm().click());
  expect(confirm().disabled).toBe(false);
  await act(async () => confirm().click());
  expect(change).toHaveBeenCalledTimes(2);
});

it("returns focus to where it was opened from after its mode changed while open", async () => {
  const opener = document.createElement("button");
  document.body.append(opener); opener.focus();
  const ask = { mode: "confirm", title: "삭제할까요?", description: "되돌릴 수 없어요.", confirmLabel: "삭제", cancelLabel: "취소" } as const;
  const done = { mode: "alert", title: "삭제했어요", description: "목록에서 사라졌어요.", confirmLabel: "확인" } as const;
  const render = (open: boolean, request: typeof ask | typeof done) => act(async () => root.render(<HjmProvider><AlertDialog open={open} onOpenChange={() => undefined} request={request} /></HjmProvider>));
  await render(true, ask);
  await render(true, done);
  expect(document.activeElement?.textContent).toBe("확인");
  await render(false, done);
  expect(document.activeElement).toBe(opener);
  opener.remove();
});

it("reports the owner's own close after a refused one as programmatic", async () => {
  const complete = vi.fn();
  const render = (open: boolean) => act(async () => root.render(<HjmProvider reducedMotion><Dialog open={open} onOpenChange={() => undefined} onDismissComplete={complete} title="편집" closeLabel="닫기" /></HjmProvider>));
  await render(true);
  await act(async () => document.querySelector<HTMLButtonElement>(".hjm-dialog__close")!.click());
  await render(false);
  await vi.waitFor(() => expect(complete).toHaveBeenCalledExactlyOnceWith({ reason: "programmatic" }));
});
