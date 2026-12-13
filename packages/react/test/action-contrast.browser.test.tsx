import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { Button, IconButton, Link } from "../src/actions.js";
import { TextArea, TextField } from "../src/forms.js";
import { Switch } from "../src/selection.js";
import { HjmProvider } from "../src/provider.js";
import "../src/styles.css";

let container: HTMLDivElement;
let root: Root;

function contrast(foreground: string, background: string): number {
  const luminance = (color: string) => {
    const channels = color.match(/[\d.]+/g)!.slice(0, 3).map(Number).map((channel) => {
      const value = channel / 255;
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    });
    return channels[0]! * 0.2126 + channels[1]! * 0.7152 + channels[2]! * 0.0722;
  };
  const values = [luminance(foreground), luminance(background)];
  return (Math.max(...values) + 0.05) / (Math.min(...values) + 0.05);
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

describe("visible secondary action boundaries", () => {
  it.each(["light", "dark"] as const)("renders contrasting button and icon outlines in %s mode", async (theme) => {
    await act(async () => root.render(
      <HjmProvider theme={theme}>
        <Button tone="secondary">저장</Button>
        <IconButton label="알림" tone="secondary"><span aria-hidden>●</span></IconButton>
        <IconButton label="더 보기"><span aria-hidden>⋯</span></IconButton>
      </HjmProvider>,
    ));

    const actions = container.querySelectorAll<HTMLButtonElement>("button");
    for (const action of [actions[0]!, actions[1]!]) {
      const style = getComputedStyle(action);
      expect(style.borderTopStyle).toBe("solid");
      expect(Number.parseFloat(style.borderTopWidth)).toBeGreaterThanOrEqual(1);
      expect(contrast(style.borderTopColor, style.backgroundColor)).toBeGreaterThanOrEqual(3);
      expect(contrast(style.color, style.backgroundColor)).toBeGreaterThanOrEqual(4.5);
    }
    const ghost = getComputedStyle(actions[2]!);
    expect(ghost.backgroundColor).toBe("rgba(0, 0, 0, 0)");
    expect(ghost.borderTopColor).toBe("rgba(0, 0, 0, 0)");
  });
});

describe("standalone link touch target", () => {
  it("keeps the minimum touch target on both axes for a short label", async () => {
    await act(async () => root.render(
      <HjmProvider theme="light">
        <Link variant="standalone" href="/write">
          Write
        </Link>
        <Link variant="inline" href="/write">
          문장 안의 링크
        </Link>
      </HjmProvider>,
    ));

    const links = container.querySelectorAll<HTMLAnchorElement>("a");
    const standalone = links[0]!.getBoundingClientRect();
    // 단독 링크는 그 자체가 동작이므로 짧은 라벨에서도 44pt 사각형을 유지한다.
    expect(standalone.height).toBeGreaterThanOrEqual(44);
    expect(standalone.width).toBeGreaterThanOrEqual(44);
    // 문장 안 링크는 글줄을 따라가야 하므로 최소 크기를 강제하지 않는다.
    const inline = links[1]!.getBoundingClientRect();
    expect(inline.height).toBeLessThan(44);
  });
});

/** Pulls the inset hairline colour out of a computed `box-shadow` list. */
function insetHairline(boxShadow: string): string {
  const inset = boxShadow.split(/,(?![^(]*\))/).find((layer) => layer.includes("inset"));
  return inset?.match(/rgba?\([^)]*\)/)?.[0] ?? "";
}

describe("visible switch off state", () => {
  // 꺼짐 스위치는 채도 없는 두 면(트랙 surfaceAlt · 손잡이 bg)으로만 이루어져 있어서,
  // 다크 팔레트에서는 둘 다 카드와 1.2:1 아래로 붙어 컨트롤이 통째로 사라졌다.
  // `switchRecipe.colors`의 trackOffBorder·thumbOffBorder가 그 경계를 이미 계약하고 있었고
  // 이 테스트가 웹 렌더러에서 그 계약이 다시 빠지는 것을 막는다.
  it.each(["light", "dark"] as const)("keeps the off track and thumb legible in %s mode", async (theme) => {
    await act(async () => root.render(
      <HjmProvider theme={theme}>
        {/* 설정 화면의 실제 배치 — 스위치는 카드(`surface`) 위에 앉는다. */}
        <div data-testid="card" style={{ background: "var(--hjm-color-surface)" }}>
          <Switch checked={false} onCheckedChange={() => {}} label="효과음" />
        </div>
      </HjmProvider>,
    ));

    const track = getComputedStyle(container.querySelector(".hjm-switch__track")!);
    const thumb = getComputedStyle(container.querySelector(".hjm-switch__thumb")!);
    const canvas = getComputedStyle(container.querySelector("[data-testid=\"card\"]")!).backgroundColor;

    for (const [surface, style] of [[track.backgroundColor, track], [thumb.backgroundColor, thumb]] as const) {
      const hairline = insetHairline(style.boxShadow);
      expect(hairline).not.toBe("");
      // 경계선은 자기가 감싼 면에서도, 뒤에 깔린 캔버스에서도 보여야 한다 (WCAG 1.4.11).
      expect(contrast(hairline, surface)).toBeGreaterThanOrEqual(3);
      expect(contrast(hairline, canvas)).toBeGreaterThanOrEqual(3);
    }
  });
});

describe("disabled switch still reports its setting", () => {
  // 레시피가 disabled에서 opacity 대신 hue를 바꾸는 이유: 행 전체를 흐리게 하면
  // 켜짐과 꺼짐이 거의 같아져 저장된 설정을 읽을 수 없고, 38%로 고른 on 트랙이
  // 한 번 더 흐려진다. 그래서 fade는 라벨에만 남는다.
  it("swaps hue instead of fading the control", async () => {
    await act(async () => root.render(
      <HjmProvider theme="dark">
        <div style={{ background: "var(--hjm-color-surface)" }}>
          <Switch checked={false} disabled onCheckedChange={() => {}} label="꺼짐" />
          <Switch checked disabled onCheckedChange={() => {}} label="켜짐" />
        </div>
      </HjmProvider>,
    ));

    const [off, on] = [...container.querySelectorAll<HTMLButtonElement>(".hjm-switch")];
    const trackOf = (row: HTMLButtonElement) =>
      getComputedStyle(row.querySelector(".hjm-switch__track")!).backgroundColor;

    // 컨트롤은 fade되지 않는다 — 색이 대비를 책임진다.
    expect(getComputedStyle(off!).opacity).toBe("1");
    // 라벨만 흐려져 행이 disabled로 읽힌다.
    expect(getComputedStyle(off!.querySelector(".hjm-switch__label")!).opacity).toBe("0.5");
    // 꺼짐은 중립 경계색, 켜짐은 반투명 brand wash — 둘은 서로 다른 색이어야 한다.
    expect(trackOf(on!)).not.toBe(trackOf(off!));
    // 38% brand wash — color-mix라 브라우저가 `color(srgb … / 0.38)`로 계산한다.
    expect(trackOf(on!)).toMatch(/0\.38/);
  });
});

// 포커스 표시가 색조에만 기대면 회색조에서 상태 전환을 알아챌 수 없다. 비포커스↔포커스
// 테두리 명도 대비는 낮 1.06:1 · 밤 1.44:1이라 색은 단서가 되지 못한다 (#19).
// 2026-12-13: 두께는 fieldRecipe.states.focused.borderWidth(2)로 바뀌고, 테두리 안쪽 1px outline과
// 바깥 후광(focusHalo)으로 그려 틀 크기와 글자 위치가 움직이지 않는다.
describe("field focus reads as a shape change", () => {
  const haloWidth = (boxShadow: string) =>
    Number.parseFloat(boxShadow.match(/(\d+(?:\.\d+)?)px\s*$/)?.[1] ?? "0");

  it.each(["light", "dark"] as const)("thickens the frame inward and adds a halo when a field takes focus in %s mode", async (theme) => {
    await act(async () => root.render(
      <HjmProvider theme={theme} reducedMotion>
        <TextField label="제목" name="title" />
        <TextArea label="본문" name="body" />
      </HjmProvider>,
    ));

    for (const control of ["input", "textarea"] as const) {
      const element = container.querySelector<HTMLElement>(control)!;
      const frame = element.closest<HTMLElement>(".hjm-field__control")!;
      const idle = getComputedStyle(frame);
      expect(idle.boxShadow).toBe("none");
      const idleBorder = Number.parseFloat(idle.borderTopWidth);
      const idleFrame = frame.getBoundingClientRect();
      const idleEditor = element.getBoundingClientRect();

      await act(async () => element.focus());
      const focused = getComputedStyle(frame);
      // 테두리 1 + 안쪽 outline 1 = stroke.focus 2. 같은 색이라 한 줄로 보인다.
      expect(Number.parseFloat(focused.borderTopWidth) + Number.parseFloat(focused.outlineWidth)).toBe(2);
      expect(Number.parseFloat(focused.borderTopWidth) + Number.parseFloat(focused.outlineWidth)).toBeGreaterThan(idleBorder);
      expect(focused.outlineColor).toBe(focused.borderTopColor);
      expect(Number.parseFloat(focused.outlineOffset)).toBe(-2);
      expect(contrast(focused.borderTopColor, focused.backgroundColor)).toBeGreaterThanOrEqual(3);
      // 후광은 같은 색의 옅은 고리다(불투명 링이 아니다).
      expect(haloWidth(focused.boxShadow)).toBe(3);
      expect(focused.boxShadow).toMatch(/rgba\(.*0\.2\)/);
      // 포커스가 틀·입력 칸의 크기와 위치를 바꾸지 않는다.
      expect(frame.getBoundingClientRect().toJSON()).toEqual(idleFrame.toJSON());
      expect(element.getBoundingClientRect().toJSON()).toEqual(idleEditor.toJSON());
      // 브라우저 기본 포커스 사각형은 입력 칸 안에 따로 그려지지 않는다.
      expect(getComputedStyle(element).outlineStyle).toBe("none");

      await act(async () => element.blur());
      expect(getComputedStyle(frame).boxShadow).toBe("none");
      expect(getComputedStyle(frame).outlineStyle).toBe("none");
    }
  });

  it("keeps the danger stroke and turns the halo danger on a focused invalid field", async () => {
    await act(async () => root.render(
      <HjmProvider theme="light" reducedMotion>
        <TextField label="제목" name="title" error="필수" />
      </HjmProvider>,
    ));
    const element = container.querySelector<HTMLElement>("input")!;
    const frame = element.closest<HTMLElement>(".hjm-field__control")!;
    const idle = getComputedStyle(frame);
    const danger = idle.borderTopColor;
    const idleFrame = frame.getBoundingClientRect();
    await act(async () => element.focus());
    const focused = getComputedStyle(frame);
    expect(focused.borderTopColor).toBe(danger);
    expect(focused.borderTopWidth).toBe("2px");
    expect(Number.parseFloat(focused.outlineWidth)).toBe(0);
    expect(haloWidth(focused.boxShadow)).toBe(3);
    const [r, g, b] = danger.match(/\d+/g)!;
    expect(focused.boxShadow).toContain(`rgba(${r}, ${g}, ${b}, 0.2)`);
    expect(frame.getBoundingClientRect().toJSON()).toEqual(idleFrame.toJSON());
  });
});


it.each(["light", "dark"] as const)("keeps toggle backgrounds and filled-tone contrast after selection in %s mode", async theme => {
  const render = (selected: boolean) => act(async () => root.render(<HjmProvider theme={theme} reducedMotion>
    {(["primary", "secondary", "ghost", "danger"] as const).map(tone => <span key={tone}>
      <Button tone={tone} selected={selected}>Save</Button>
      <IconButton label="Save" tone={tone} selected={selected}>♥</IconButton>
    </span>)}
    <Button tone="link" selected={selected}>Save</Button>
  </HjmProvider>));
  await render(false);
  const idle = Array.from(container.querySelectorAll("button"), button => {
    const style = getComputedStyle(button);
    return { background: style.backgroundColor, border: style.borderTopColor, width: style.borderTopWidth };
  });
  await render(true);
  Array.from(container.querySelectorAll("button")).forEach((button, index) => {
    const style = getComputedStyle(button);
    expect(style.backgroundColor).toBe(idle[index]!.background);
    expect(style.borderTopColor).toBe(idle[index]!.border);
    expect(style.borderTopWidth).toBe(idle[index]!.width);
    expect(button.getAttribute("aria-pressed")).toBe("true");
    if (button.dataset.tone === "primary" || button.dataset.tone === "danger") {
      expect(contrast(style.color, style.backgroundColor)).toBeGreaterThanOrEqual(4.5);
    }
  });
});

it.each(["light", "dark"] as const)("retains the raised button face fill and border after selection in %s", async theme => {
  const render = (selected: boolean) => act(async () => root.render(<HjmProvider theme={theme} reducedMotion>
    <Button tone="primary" appearance="raised" selected={selected}>Save</Button>
    <Button tone="secondary" appearance="raised" selected={selected}>Save</Button>
  </HjmProvider>));
  await render(false);
  const idle = Array.from(container.querySelectorAll(".hjm-button__face"), face => ({ background: getComputedStyle(face).backgroundColor, border: getComputedStyle(face).borderTopColor }));
  await render(true);
  Array.from(container.querySelectorAll(".hjm-button__face")).forEach((face, index) => {
    expect(getComputedStyle(face).backgroundColor).toBe(idle[index]!.background);
    expect(getComputedStyle(face).borderTopColor).toBe(idle[index]!.border);
  });
});
