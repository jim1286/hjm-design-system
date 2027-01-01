import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { defineHjmDesignProfile, type HjmDesignProfile } from "@hjmds/design-contracts/design-profile";
import { toggleGroupRecipe } from "@hjmds/design-contracts/components/toggle-group";
import { productProfile } from "./fixtures/product-profile.js";
import { HjmProvider } from "../src/provider.js";
import { ToggleGroup } from "../src/toggle-group.js";
import "../src/styles.css";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const descriptor = { accessibilityLabel: "글자 꾸미기", items: [
  { id: "bold", label: "굵게" }, { id: "italic", label: "기울임" }, { id: "locked", label: "잠김", disabled: true },
] } as const;

it("inherits the product corner while retaining focused multiple selection and disabled semantics", async () => {
  await page.viewport(390, 420);
  const host = document.createElement("div"); document.body.append(host); const root = createRoot(host); const change = vi.fn();
  const render = (profile: HjmDesignProfile | undefined, theme: "light" | "dark") => act(async () => root.render(
    <HjmProvider theme={theme} textScale={1} reducedMotion {...(profile ? { designProfile: profile } : {})}>
      <HjmProvider><h1>{profile?.id ?? "기본"} · {theme}</h1><ToggleGroup descriptor={descriptor}
        defaultPressedIds={new Set(["bold"])} onPressedIdsChange={change} /></HjmProvider>
    </HjmProvider>));
  try {
    await render(undefined, "light");
    const buttons = Array.from(host.querySelectorAll<HTMLButtonElement>("button")); const [bold, italic, locked] = buttons;
    italic!.focus(); await act(async () => userEvent.keyboard("{Space}"));
    expect([...change.mock.calls.at(-1)![0]]).toEqual(["bold", "italic"]);
    for (const theme of ["light", "dark"] as const) for (const profile of [productProfile, undefined]) {
      await render(profile, theme);
      expect(Array.from(host.querySelectorAll("button"))).toEqual(buttons);
      expect(document.activeElement).toBe(italic);
      expect(bold!.getAttribute("aria-pressed")).toBe("true"); expect(italic!.getAttribute("aria-pressed")).toBe("true");
      expect(locked!.disabled).toBe(true); expect(locked!.getAttribute("aria-pressed")).toBe("false");
      expect(getComputedStyle(bold!).borderRadius).toBe(`${profile?.tokens.radius.md ?? toggleGroupRecipe.radius}px`);
      expect(bold!.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
      expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(390);
    }
    await act(async () => locked!.click()); expect(change).toHaveBeenCalledTimes(1);
    await act(async () => userEvent.keyboard("{Space}"));
    expect([...change.mock.calls.at(-1)![0]]).toEqual(["bold"]);
  } finally { await act(async () => root.unmount()); host.remove(); await page.viewport(1280, 720); }
});

it("uses the closest explicit profile and resets to the default corner", async () => {
  const host = document.createElement("div"); document.body.append(host); const root = createRoot(host);
  const outer = defineHjmDesignProfile({ id: "outer", tokens: { radius: { md: 17 } } });
  try {
    for (const profile of [productProfile, undefined]) {
      await act(async () => root.render(<HjmProvider designProfile={outer} textScale={1}>
        <HjmProvider designProfile={profile ?? defineHjmDesignProfile()}><ToggleGroup descriptor={descriptor} /></HjmProvider>
      </HjmProvider>));
      expect(getComputedStyle(host.querySelector("button")!).borderRadius).toBe(`${profile?.tokens.radius.md ?? toggleGroupRecipe.radius}px`);
    }
    await act(async () => root.render(<ToggleGroup descriptor={descriptor} />));
    expect(getComputedStyle(host.querySelector("button")!).borderRadius).toBe(`${toggleGroupRecipe.radius}px`);
  } finally { await act(async () => root.unmount()); host.remove(); }
});
