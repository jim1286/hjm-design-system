import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it } from "vitest";
import { notificationRowRecipe } from "@hjmds/design-contracts/screen-patterns";
import { NotificationItem } from "../src/screens.js";
import { HjmProvider } from "../src/provider.js";
import "../src/styles.css";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLDivElement;
beforeEach(() => { host = document.createElement("div"); document.body.append(host); root = createRoot(host); });
afterEach(async () => { await act(async () => root.unmount()); host.remove(); });
const render = (read: boolean, unreadLabel?: string) => act(async () => root.render(<HjmProvider systemTheme="light" reducedMotion>
  <NotificationItem read={read} statusLabel="댓글" timestamp="3분 전" title="새 댓글" href="#n1" {...(unreadLabel === undefined ? {} : { unreadLabel })} />
</HjmProvider>));

it("draws one brand dot in the gutter of an unread item and speaks its name", async () => {
  const dot = () => getComputedStyle(host.querySelector(".hjm-notification-item")!, "::before");
  await render(false, "읽지 않음");
  expect(dot().width).toBe(`${notificationRowRecipe.unreadDot.size}px`);
  expect(host.textContent).toContain("읽지 않음");
  await render(true, "읽지 않음");
  expect(dot().content).toBe("none");
  expect(host.textContent).not.toContain("읽지 않음");
  expect(() => act(() => root.render(<NotificationItem read={false} statusLabel="s" timestamp="t" title="x" unreadLabel=" " />))).toThrow(TypeError);
});
