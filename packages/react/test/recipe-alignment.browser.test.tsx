import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { resolveDesignSystemProviderValue } from "@hjmds/design-contracts/components/design-system-provider";
import { layer, radius, shadow as shadowTokens } from "@hjmds/design-contracts/foundations";
import { buttonRecipe, fieldRecipe } from "@hjmds/design-contracts/recipes/base";
import { dialogRecipe, resolveToastMaterial, sheetRecipe, toastRecipe } from "@hjmds/design-contracts/recipes";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { Button, IconButton, Dialog, HjmProvider, Menu, Sheet, Surface, TextField, ToastProvider, useToast } from "../src/index.js";
import "../src/styles.css";

/**
 * The Web stylesheet is written by hand, so recipe values used to be copied into
 * it and drifted: in 1.4.0 Sheet and Dialog painted `surface` with an lg radius
 * and a 28% shadow while the recipe (and Native) used `canvas`, xl and the
 * floating shadow. These checks compare real computed styles with the resolved
 * recipe so the next copy that drifts fails here instead of in a product.
 */
let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean })
    .IS_REACT_ACT_ENVIRONMENT = true;
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
});

function rgb(hex: string): string {
  const value = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((start) => Number.parseInt(value.slice(start, start + 2), 16));
  return `rgb(${r}, ${g}, ${b})`;
}

function shadow(token: Readonly<{ opacity: number; radius: number; offsetY: number }>): string {
  return `rgba(0, 0, 0, ${token.opacity}) 0px ${token.offsetY}px ${token.radius}px 0px`;
}

async function flush() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 20));
  });
}

describe.each(["light", "dark"] as const)("Web renderer follows the recipes in %s mode", (theme) => {
  const palette = resolveDesignSystemProviderValue({ theme }, { systemTheme: theme }).palette;

  it("keeps selected button and icon-button on their tone's fill and border", async () => {
    // 2026-10-28 user decision (buttonRecipe.states.selected, usage/components/button.md, icon-button.md): selecting a
    // toggle adds no plate or border. It keeps exactly its tone's resting fill and border (ghost stays clear, secondary
    // keeps its control border) and shows selection in the foreground (`text`), no longer the brand content colour.
    await act(async () => root.render(
      <HjmProvider theme={theme} systemTheme={theme}>
        <Button tone="ghost" selected>Petals</Button>
        <IconButton tone="secondary" selected label="Sound"><span /></IconButton>
        <Button tone="ghost" selected={false}>Petals</Button>
        <IconButton tone="secondary" selected={false} label="Sound"><span /></IconButton>
      </HjmProvider>,
    ));
    await flush();
    const [ghost, secondary, ghostRest, secondaryRest] = [...container.querySelectorAll<HTMLButtonElement>("button")];
    for (const [selected, rest] of [[ghost!, ghostRest!], [secondary!, secondaryRest!]] as const) {
      const style = getComputedStyle(selected);
      const resting = getComputedStyle(rest);
      expect(style.backgroundColor).toBe(resting.backgroundColor);
      expect(style.borderTopColor).toBe(resting.borderTopColor);
      expect(style.borderTopWidth).toBe(resting.borderTopWidth);
      expect(style.color).toBe(rgb(palette.theme[buttonRecipe.states.selected.content]));
      expect(selected.getAttribute("aria-pressed")).toBe("true");
    }
    expect(getComputedStyle(ghost!).backgroundColor).toBe("rgba(0, 0, 0, 0)");
    // Selection and keyboard focus are independent: removing selection chrome keeps the focus outline.
    const button = container.querySelector<HTMLButtonElement>("button")!;
    button.focus();
    expect(getComputedStyle(button).outlineStyle).not.toBe("none");
  });

  it("paints Sheet chrome from sheetRecipe", async () => {
    await act(async () => root.render(
      <HjmProvider theme={theme} systemTheme={theme}>
        <Sheet open onOpenChange={() => {}} title="Filter" closeLabel="Close" />
      </HjmProvider>,
    ));
    await flush();
    const sheet = document.body.querySelector<HTMLElement>(".hjm-sheet")!;
    const style = getComputedStyle(sheet);
    expect(style.backgroundColor).toBe(rgb(resolveColorReference(sheetRecipe.content.background, palette)));
    expect(style.borderTopColor).toBe(rgb(resolveColorReference(sheetRecipe.content.border, palette)));
    expect(style.borderTopLeftRadius).toBe(`${radius[sheetRecipe.content.radius]}px`);
    expect(style.boxShadow).toBe(shadow(sheetRecipe.content.shadow));
  });

  it("paints Dialog chrome from dialogRecipe", async () => {
    await act(async () => root.render(
      <HjmProvider theme={theme} systemTheme={theme}>
        <Dialog open onOpenChange={() => {}} title="Confirm" closeLabel="Close" />
      </HjmProvider>,
    ));
    await flush();
    const dialog = document.body.querySelector<HTMLElement>(".hjm-dialog")!;
    const style = getComputedStyle(dialog);
    expect(Number(getComputedStyle(dialog.parentElement!).zIndex)).toBe(layer.modal);
    expect(style.backgroundColor).toBe(rgb(resolveColorReference(dialogRecipe.content.background, palette)));
    expect(style.borderTopLeftRadius).toBe(`${radius[dialogRecipe.content.radius]}px`);
    expect(style.boxShadow).toBe(shadow(dialogRecipe.content.shadow));
  });

  it("paints Toast surface from toastRecipe", async () => {
    function Publisher() {
      const toast = useToast();
      return (
        <button type="button" onClick={() => toast.publish({ id: "saved", title: "Saved", description: "Changes saved.", closeLabel: "Dismiss" })}>
          Publish
        </button>
      );
    }
    await act(async () => root.render(
      <HjmProvider theme={theme} systemTheme={theme}>
        <ToastProvider label="Notifications"><Publisher /></ToastProvider>
      </HjmProvider>,
    ));
    await act(async () => container.querySelector("button")!.click());
    await flush();
    const toast = document.body.querySelector<HTMLElement>(".hjm-toast")!;
    const style = getComputedStyle(toast);
    expect(Number(getComputedStyle(toast.closest(".hjm-toast-viewport")!).zIndex)).toBe(layer.toast);
    // The 2026-10-20 approved notification material (c8d103f3, usage/components/toast.md) replaced the semantic surface
    // colours: renderers paint toastRecipe.material for the theme, and Web glass fills it at `material.opacity` behind a
    // real backdrop blur when the browser supports one (Chromium does).
    const material = resolveToastMaterial(theme, palette);
    const probe = document.createElement("span");
    probe.style.color = `color-mix(in srgb, ${material.background} ${toastRecipe.material.opacity * 100}%, transparent)`;
    document.body.append(probe);
    const glass = getComputedStyle(probe).color; probe.remove();
    expect(style.backgroundColor).toBe(glass);
    expect(style.backdropFilter).toBe(`blur(${toastRecipe.material.blur}px)`);
    expect(style.borderTopColor).toBe(rgb(material.border));
    expect(style.borderTopLeftRadius).toBe(`${toastRecipe.material.radius}px`);
    expect(style.boxShadow).toBe(shadow(toastRecipe.surface.shadow));
  });

  it("uses shared elevation and dropdown tokens on actual portalled content", async () => {
    await act(async () => root.render(
      <HjmProvider theme={theme} systemTheme={theme}>
        <Surface tone="raised">Elevated content</Surface>
        <Menu defaultOpen trigger={<button type="button">Actions</button>} label="Actions"
          items={[{ id: "edit", label: "Edit" }]} />
      </HjmProvider>,
    ));
    await flush();
    const surface = container.querySelector<HTMLElement>(".hjm-surface")!;
    const menu = document.body.querySelector<HTMLElement>('[role="menu"]')!;
    // A raised Surface rests one step down at the raised token (2026-10-20 6f3a5bcf; usage/components/surface.md
    // `elevation`: raised tone -> raised); the portalled menu still floats.
    expect(getComputedStyle(surface).boxShadow).toBe(shadow(shadowTokens.raised));
    expect(getComputedStyle(menu).boxShadow).toBe(shadow(shadowTokens.floating));
    expect(Number(getComputedStyle(menu).zIndex)).toBe(layer.dropdown);
    expect(layer.dropdown).toBeLessThan(layer.modal);
    expect(layer.modal).toBeLessThan(layer.tooltip);
    expect(layer.tooltip).toBeLessThan(layer.toast);
  });

  it("dims disabled Button and Field by the recipe opacities", async () => {
    await act(async () => root.render(
      <HjmProvider theme={theme} systemTheme={theme}>
        <Button disabled>Save</Button>
        <TextField label="Name" disabled defaultValue="" />
      </HjmProvider>,
    ));
    const button = container.querySelector<HTMLElement>(".hjm-button")!;
    const field = container.querySelector<HTMLElement>(".hjm-field")!;
    expect(Number(getComputedStyle(button).opacity)).toBeCloseTo(buttonRecipe.opacity.disabled);
    // fieldRecipe.disabledScope (2026-10-06): the label and control fade, not the frame, so
    // the hint and error keep their contrast (field-disabled-scope.browser.test.tsx covers every input).
    expect(Number(getComputedStyle(field).opacity)).toBe(1);
    expect(Number(getComputedStyle(field.querySelector(".hjm-field__control")!).opacity)).toBeCloseTo(fieldRecipe.disabledOpacity);
    expect(Number(getComputedStyle(field.querySelector(".hjm-field__label")!).opacity)).toBeCloseTo(fieldRecipe.disabledOpacity);
    const provider = container.querySelector<HTMLElement>("[data-hjm-provider]")!;
    expect(Number(getComputedStyle(provider).getPropertyValue("--hjm-button-pressed-opacity")))
      .toBeCloseTo(buttonRecipe.opacity.pressed);
  });
});
