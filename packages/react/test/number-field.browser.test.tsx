import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { NumberField } from "../src/number-field.js";
import { HjmProvider } from "../src/provider.js";
import "../src/styles.css";

let container: HTMLDivElement;
let root: Root;

async function render(ui: React.ReactNode) {
  await act(async () => root.render(ui));
}

async function type(input: HTMLInputElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(
    HTMLInputElement.prototype,
    "value",
  )?.set;
  await act(async () => {
    setter?.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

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

describe("NumberField interaction", () => {
  it("keeps partial drafts local, then snaps a complete draft on blur", async () => {
    const onValueChange = vi.fn();
    await render(
      <HjmProvider systemTheme="light">
        <NumberField
          decrementLabel="감소"
          incrementLabel="증가"
          label="타율"
          max={1}
          min={0}
          step={0.001}
          defaultValue={0.3}
          onValueChange={onValueChange}
        />
      </HjmProvider>,
    );
    const input = container.querySelector<HTMLInputElement>('[role="spinbutton"]')!;

    await act(async () => input.focus());
    await type(input, "-");
    expect(onValueChange).not.toHaveBeenCalled();
    await act(async () => input.blur());
    expect(input.value).toBe("0.3");
    expect(onValueChange).not.toHaveBeenCalled();

    await act(async () => input.focus());
    await type(input, "0.3574");
    expect(onValueChange).not.toHaveBeenCalled();
    await act(async () => input.blur());
    expect(input.value).toBe("0.357");
    expect(onValueChange).toHaveBeenLastCalledWith(0.357);
  });

  it("uses the same resolver for steppers and Arrow keys", async () => {
    const onValueChange = vi.fn();
    await render(
      <HjmProvider systemTheme="light">
        <NumberField
          decrementLabel="수량 감소"
          incrementLabel="수량 증가"
          label="수량"
          max={3}
          min={1}
          onValueChange={onValueChange}
        />
      </HjmProvider>,
    );
    const input = container.querySelector<HTMLInputElement>('[role="spinbutton"]')!;
    const decrement = container.querySelector<HTMLButtonElement>('[aria-label="수량 감소"]')!;
    const increment = container.querySelector<HTMLButtonElement>('[aria-label="수량 증가"]')!;

    await act(async () => increment.click());
    expect(input.value).toBe("1");
    expect(onValueChange).toHaveBeenLastCalledWith(1);
    expect(document.activeElement).toBe(input);
    expect(decrement.disabled).toBe(true);

    await act(async () => {
      input.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }));
    });
    expect(input.value).toBe("2");
    expect(onValueChange).toHaveBeenLastCalledWith(2);

    await act(async () => increment.click());
    expect(input.value).toBe("3");
    expect(increment.disabled).toBe(true);
    const callsAtMax = onValueChange.mock.calls.length;
    await act(async () => {
      input.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }));
    });
    expect(onValueChange).toHaveBeenCalledTimes(callsAtMax);
  });

  it("moves an off-grid draft to the next boundary in the requested direction", async () => {
    const onValueChange = vi.fn();
    await render(
      <HjmProvider systemTheme="light">
        <NumberField
          decrementLabel="감소"
          defaultValue={2}
          incrementLabel="증가"
          label="값"
          max={10}
          min={0}
          onValueChange={onValueChange}
          step={0.5}
        />
      </HjmProvider>,
    );
    const input = container.querySelector<HTMLInputElement>('[role="spinbutton"]')!;
    const decrement = container.querySelector<HTMLButtonElement>('[aria-label="감소"]')!;
    const increment = container.querySelector<HTMLButtonElement>('[aria-label="증가"]')!;

    await type(input, "4.26");
    await act(async () => increment.click());
    expect(input.value).toBe("4.5");
    expect(onValueChange).toHaveBeenLastCalledWith(4.5);

    await type(input, "4.24");
    await act(async () => decrement.click());
    expect(input.value).toBe("4");
    expect(onValueChange).toHaveBeenLastCalledWith(4);
  });

  it("updates stepper availability from the visible draft instead of stale committed bounds", async () => {
    await render(
      <HjmProvider systemTheme="light">
        <NumberField
          decrementLabel="감소"
          defaultValue={10}
          incrementLabel="증가"
          label="값"
          max={10}
          min={0}
        />
      </HjmProvider>,
    );
    const input = container.querySelector<HTMLInputElement>('[role="spinbutton"]')!;
    const decrement = container.querySelector<HTMLButtonElement>('[aria-label="감소"]')!;
    const increment = container.querySelector<HTMLButtonElement>('[aria-label="증가"]')!;
    expect(increment.disabled).toBe(true);

    await type(input, "4");
    expect(increment.disabled).toBe(false);
    await act(async () => increment.click());
    expect(input.value).toBe("5");

    await type(input, "0");
    expect(decrement.disabled).toBe(true);
    await type(input, "6");
    expect(decrement.disabled).toBe(false);
  });

  it("reports but does not visually accept a rejected controlled step", async () => {
    const onValueChange = vi.fn();
    await render(
      <HjmProvider systemTheme="light">
        <NumberField
          decrementLabel="감소"
          incrementLabel="증가"
          label="수량"
          max={10}
          min={0}
          value={4}
          onValueChange={onValueChange}
        />
      </HjmProvider>,
    );
    const input = container.querySelector<HTMLInputElement>('[role="spinbutton"]')!;
    const increment = container.querySelector<HTMLButtonElement>('[aria-label="증가"]')!;
    await act(async () => increment.click());
    expect(onValueChange).toHaveBeenCalledWith(5);
    expect(input.value).toBe("4");
    expect(input.getAttribute("aria-valuenow")).toBe("4");
  });
  it("groups thousands while typing, keeps the caret on the typed digit and commits the plain number", async () => {
    const onValueChange = vi.fn();
    await render(
      <HjmProvider systemTheme="light">
        <NumberField decrementLabel="감소" incrementLabel="증가" label="총 금액" max={100000000} min={0} grouping="thousands"
          stepperVisibility="hidden" onValueChange={onValueChange} />
      </HjmProvider>,
    );
    const input = container.querySelector<HTMLInputElement>('[role="spinbutton"]')!;
    const field = container.querySelector<HTMLElement>(".hjm-number-field")!;
    expect(field.dataset.steppers).toBe("hidden");
    expect(container.querySelectorAll(".hjm-number-field__stepper")).toHaveLength(0);
    expect(getComputedStyle(input).textAlign).toBe("start");
    await act(async () => input.focus());
    await type(input, "100000");
    expect(input.value).toBe("100,000");
    expect(input.selectionStart).toBe(7);
    // Typing "5" after "1,0" (caret 3) gives "1,0500" → "10,500" with the caret after the 5.
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
    await act(async () => {
      setter?.call(input, "1,0500");
      input.setSelectionRange(4, 4);
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
    expect(input.value).toBe("10,500");
    expect(input.selectionStart).toBe(4);
    await type(input, "1,234,567.5");
    expect(input.value).toBe("1,234,567.5");
    await act(async () => input.blur());
    expect(onValueChange).toHaveBeenLastCalledWith(1234568);
    expect(input.value).toBe("1,234,568");
    // Arrow keys still step without the buttons.
    await act(async () => input.focus());
    await act(async () => { input.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true })); });
    expect(onValueChange).toHaveBeenLastCalledWith(1234569);
  });

  it("signals text below min as not a value until it reaches the range or blur corrects it (2026-12-20 QA round 35 B)", async () => {
    const onValueChange = vi.fn();
    const onDraftValidityChange = vi.fn();
    await render(
      <HjmProvider systemTheme="light">
        <NumberField decrementLabel="감소" incrementLabel="증가" label="인원" max={50} min={10} defaultValue={10}
          onValueChange={onValueChange} onDraftValidityChange={onDraftValidityChange} />
      </HjmProvider>,
    );
    const input = container.querySelector<HTMLInputElement>('[role="spinbutton"]')!;
    await act(async () => input.focus());
    await type(input, "1");
    expect(input.value).toBe("1");
    expect(onDraftValidityChange.mock.calls).toEqual([[false]]);
    await type(input, "15");
    expect(onDraftValidityChange.mock.calls).toEqual([[false], [true]]);
    await type(input, "0");
    await act(async () => input.blur());
    expect(input.value).toBe("10");
    expect(onDraftValidityChange.mock.calls).toEqual([[false], [true], [false], [true]]);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("keeps the plain draft and both steppers by default", async () => {
    await render(
      <HjmProvider systemTheme="light">
        <NumberField decrementLabel="감소" incrementLabel="증가" label="금액" max={1000000} min={0} defaultValue={100000} />
      </HjmProvider>,
    );
    const input = container.querySelector<HTMLInputElement>('[role="spinbutton"]')!;
    expect(input.value).toBe("100000");
    expect(container.querySelectorAll(".hjm-number-field__stepper")).toHaveLength(2);
    expect(getComputedStyle(input).textAlign).toBe("center");
  });

  it("swallows only the click of the hold that already stepped", async () => {
    const onValueChange = vi.fn();
    await render(
      <HjmProvider systemTheme="light">
        <NumberField decrementLabel="감소" incrementLabel="증가" label="수량" max={3} min={0} defaultValue={2} onValueChange={onValueChange} />
      </HjmProvider>,
    );
    const [decrement, increment] = [...container.querySelectorAll<HTMLButtonElement>(".hjm-number-field__stepper")];
    // Held to the maximum: the button turns off, so no click ends the hold.
    await act(async () => {
      increment!.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0 }));
      await vi.waitFor(() => expect(onValueChange).toHaveBeenCalledWith(3), { timeout: 2000 });
    });
    // A keyboard or screen-reader press comes without a pointer press.
    await act(async () => decrement!.click());
    expect(onValueChange).toHaveBeenLastCalledWith(2);
    // The release that ends a hold is not another step.
    await act(async () => {
      decrement!.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0 }));
      await vi.waitFor(() => expect(onValueChange).toHaveBeenLastCalledWith(1), { timeout: 2000 });
      decrement!.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, button: 0 }));
    });
    const steps = onValueChange.mock.calls.length;
    await act(async () => decrement!.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 })));
    expect(onValueChange).toHaveBeenCalledTimes(steps);
  });
});
