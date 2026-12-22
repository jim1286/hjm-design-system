import { pressableStyle } from "./pressable-surface.js";
import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { Animated, Pressable, Text as NativeText, View } from "react-native";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { glyph, resolveToastMaterial, toastRecipe, typography } from "@hjmds/design-contracts";
import { resolveDesignSystemProviderValue } from "@hjmds/design-contracts/components/design-system-provider";
import Bell from "lucide-react-native/icons/bell";
import OctagonAlert from "lucide-react-native/icons/octagon-alert";
import { Toast, ToastRegion, useToastRegion, type ToastRegionController } from "../src/feedback.js";
import { HjmNativeProvider } from "../src/provider.js";

// 2026-10-17 user: "기본 토스트 좌우랑 글자 라인이 안맞는데". The badge, first copy line and close glyph must share
// one centre and the glyph's end inset must mirror the badge's start inset; these assert the recipe-derived styles.
let renderer: ReactTestRenderer | undefined;
beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  renderer = undefined;
});
afterEach(() => { if (renderer) { const active = renderer; act(() => active.unmount()); } });
type Style = Record<string, unknown>;
function flatten(style: unknown): Style {
  const value = typeof style === "function" ? style({ pressed: false }) : style;
  if (Array.isArray(value)) return Object.assign({}, ...value.map(flatten)) as Style;
  return (value ?? {}) as Style;
}

async function renderToast(descriptor: Parameters<typeof Toast>[0]["descriptor"], textScale = 1) {
  await act(async () => {
    renderer = create(<HjmNativeProvider reducedMotion textScale={textScale}>
      <Toast descriptor={descriptor} renderToneIcon={() => <NativeText>!</NativeText>} />
    </HjmNativeProvider>);
  });
  const surface = flatten(renderer!.root.findAllByType(Animated.View)[0]!.props.style);
  const close = renderer!.root.findAllByType(Pressable).find(node => node.props.accessibilityLabel === "닫기")!;
  const views = renderer!.root.findAllByType(View);
  const copy = views.find(node => flatten(node.props.style).marginTop !== undefined && flatten(node.props.style).gap === toastRecipe.content.gap)!;
  const column = views.find(node => flatten(node.props.style).minHeight === toastRecipe.anchor.blockSize && flatten(node.props.style).flex === 1)!;
  return { surface, close: flatten(close.props.style), copy: flatten(copy.props.style), column: flatten(column.props.style) };
}

describe("Native toast first-line anchor", () => {
  it("derives the symmetric padding and close overhang from the recipe", async () => {
    const { surface, close, column } = await renderToast({ id: "saved", description: "저장했어요", closeLabel: "닫기", durationMs: null });
    expect(surface).toMatchObject({ paddingHorizontal: toastRecipe.surface.padding.inline, paddingVertical: toastRecipe.surface.padding.block });
    expect(surface.padding).toBeUndefined();
    // 44 target centred on the 32 anchor without stretching the row; glyph end sits on the md padding edge.
    expect(toastRecipe.close.blockOverhang).toBe((toastRecipe.close.diameter - toastRecipe.icon.badgeDiameter) / 2);
    expect(toastRecipe.close.inlineOverhang).toBe((toastRecipe.close.diameter - glyph[toastRecipe.close.glyph]) / 2);
    expect(close).toMatchObject({ width: toastRecipe.close.diameter, marginVertical: -toastRecipe.close.blockOverhang, marginEnd: -toastRecipe.close.inlineOverhang });
    // Single line: padding + anchor + padding is the recipe's single-line row.
    expect(toastRecipe.surface.padding.block * 2 + toastRecipe.anchor.blockSize).toBe(toastRecipe.surface.minHeight);
    expect(column.alignSelf).toBeUndefined();
  });

  it("centres the first line (title, else description) on the anchor at the rendered text scale", async () => {
    const description = await renderToast({ id: "saved", description: "저장했어요", closeLabel: "닫기", durationMs: null });
    expect(description.copy.marginTop).toBe((toastRecipe.anchor.blockSize - typography[toastRecipe.description.textVariant].lineHeight) / 2);
    act(() => renderer!.unmount()); renderer = undefined;
    const titled = await renderToast({ id: "retry", title: "연결을 확인해 주세요", description: "다시 시도할 수 있어요.", closeLabel: "닫기", durationMs: null }, 2);
    expect(titled.copy.marginTop).toBe((toastRecipe.anchor.blockSize - typography[toastRecipe.title.textVariant].lineHeight * 2) / 2);
  });
});

// 2026-12-08: a one-line danger toast published through ToastRegion without `renderToneIcon` (Utilverse's mini-app
// host) drew no mark, so it looked exactly like neutral. Native now draws Web's Lucide tone marks by default.
describe("Native toast tone mark", () => {
  it("draws the tone's Lucide mark on a one-line toast without renderToneIcon, and none on a summary", async () => {
    let controller: ToastRegionController | undefined;
    function Capture() { controller = useToastRegion(); return null; }
    await act(async () => {
      renderer = create(<HjmNativeProvider reducedMotion><ToastRegion><Capture /></ToastRegion></HjmNativeProvider>);
    });
    act(() => { controller!.publish({ id: "failed", description: "저장하지 못했어요", closeLabel: "닫기", tone: "danger", action: { label: "다시 시도", onAction: () => {} } }); });
    const mark = renderer!.root.findAllByType(OctagonAlert);
    expect(mark).toHaveLength(1);
    expect(mark[0]!.props).toMatchObject({ color: resolveToastMaterial("light", resolveDesignSystemProviderValue({ theme: "light" }, { systemTheme: "light" }).palette).foreground, size: glyph[toastRecipe.icon.glyph] });
    expect(renderer!.root.findAllByType(Bell)).toHaveLength(0);
    act(() => { controller!.publish({ id: "failed", title: "저장 실패", description: "다시 시도해 주세요", closeLabel: "닫기", tone: "danger" }); });
    expect(renderer!.root.findAllByType(OctagonAlert)).toHaveLength(0);
  });
});

// 2026-12-08 Utilverse toast system: one row — status glyph only for a status tone, the single action as a text button
// on the copy row, and "×" only when there is something to close (an action, a danger failure, or a toast that stays).
describe("Native toast row layout", () => {
  async function renderRow(descriptor: Parameters<typeof Toast>[0]["descriptor"]) {
    await act(async () => {
      renderer = create(<HjmNativeProvider reducedMotion><Toast descriptor={descriptor} layout="row" /></HjmNativeProvider>);
    });
    const root = renderer!.root;
    const buttons = root.findAllByType(Pressable);
    return {
      close: buttons.find(node => node.props.accessibilityLabel === "닫기"),
      action: buttons.find(node => node.props.accessibilityLabel === "되돌리기"),
      bell: root.findAllByType(Bell).length,
      alert: root.findAllByType(OctagonAlert).length,
    };
  }

  it("draws a plain confirmation without glyph or close, and an undo as a same-row text button with close", async () => {
    const plain = await renderRow({ id: "a", description: "홈에 추가했어요", closeLabel: "닫기" });
    expect(plain.close).toBeUndefined();
    expect(plain.bell).toBe(0);
    act(() => renderer!.unmount()); renderer = undefined;

    const undo = await renderRow({ id: "b", description: "할 일을 지웠어요", closeLabel: "닫기", durationMs: 6000, action: { label: "되돌리기", onAction: () => {} } });
    expect(undo.bell).toBe(0);
    expect(undo.close).toBeDefined();
    const action = pressableStyle(undo.action!);
    expect(action.backgroundColor).toBeUndefined();
    expect(action).toMatchObject({ minHeight: toastRecipe.action.minHeight, marginVertical: -toastRecipe.close.blockOverhang });
    // Action and close are siblings in the one copy row, not a second line under the copy.
    let row = undo.action!.parent!;
    while (row.type !== View) row = row.parent!;
    expect(flatten(row.props.style).flexDirection).toBe("row");
    expect(row.findAllByType(Pressable)).toContain(undo.close);
  });

  it("keeps the status glyph and close for a danger failure", async () => {
    const failure = await renderRow({ id: "c", description: "저장하지 못했어요", tone: "danger", closeLabel: "닫기", durationMs: 6000 });
    expect(failure.alert).toBe(1);
    expect(failure.close).toBeDefined();
  });

  it("panel layout is unchanged: close on every toast and the action as a pill", async () => {
    await act(async () => {
      renderer = create(<HjmNativeProvider reducedMotion><Toast descriptor={{ id: "d", description: "홈에 추가했어요", closeLabel: "닫기", action: { label: "되돌리기", onAction: () => {} } }} /></HjmNativeProvider>);
    });
    const buttons = renderer!.root.findAllByType(Pressable);
    expect(buttons.find(node => node.props.accessibilityLabel === "닫기")).toBeDefined();
    expect(pressableStyle(buttons.find(node => node.props.accessibilityLabel === "되돌리기")!).backgroundColor).toBeDefined();
  });
});
