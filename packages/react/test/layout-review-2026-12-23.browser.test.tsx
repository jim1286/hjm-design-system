import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { page } from "vitest/browser";
import { afterEach, beforeEach, expect, it } from "vitest";
import { Button } from "../src/actions.js";
import { List } from "../src/advanced-display.js";
import { BottomNavigation } from "../src/bottom-navigation.js";
import { Carousel } from "../src/carousel.js";
import { ListRow } from "../src/display.js";
import { AttachedPhoto } from "../src/image-viewer.js";
import { Sheet } from "../src/overlays.js";
import { HjmProvider } from "../src/provider.js";
import { SearchScreen } from "../src/screen-flows.js";
import { CompositionLayout, ScreenLayout } from "../src/screens.js";
import "../src/styles.css";

let host: HTMLDivElement, root: Root;
beforeEach(async () => {
  (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  await page.viewport(390, 844);
  host = document.createElement("div"); document.body.append(host); root = createRoot(host);
});
afterEach(async () => { await act(async () => root.unmount()); host.remove(); await page.viewport(1280, 720); });
const show = (ui: ReactNode) => act(async () => root.render(<HjmProvider reducedMotion>{ui}</HjmProvider>));
const box = (selector: string) => document.querySelector<HTMLElement>(selector)!.getBoundingClientRect();

it("starts an indented separator at the text of the row above, whatever leading size it has", async () => {
  for (const shape of ["square", "circle"] as const) {
    await show(<List label="회원" separator="indented">{["가", "나"].map(name => <ListRow key={name} title={name} leadingShape={shape} leading={<span>{name}</span>} />)}</List>);
    const item = host.querySelectorAll<HTMLElement>(".hjm-list__item")[1]!;
    const line = item.getBoundingClientRect().left + parseFloat(getComputedStyle(item, "::before").insetInlineStart);
    expect(line).toBeCloseTo(box(".hjm-list-row__title").left, 1);
  }
});

it("docks a phone sheet to both sides and draws no browser ring around it", async () => {
  await show(<Sheet open onOpenChange={() => {}} title="필터" closeLabel="닫기"><p>조건</p></Sheet>);
  const sheet = box(".hjm-sheet");
  expect([sheet.left, sheet.right, sheet.bottom]).toEqual([0, 390, 844]);
  document.querySelector<HTMLElement>(".hjm-sheet")!.focus();
  expect(getComputedStyle(document.querySelector(".hjm-sheet")!).outlineStyle).toBe("none");
});

it("keeps applied filters in place and centres only the empty state", async () => {
  const applied = { items: [{ key: "a", label: "무료" }], removeLabel: (label: string) => `${label} 지우기`, clearAllLabel: "전체 지우기", onRemove: () => {}, onClearAll: () => {} };
  const search = (count: number) => <div style={{ height: 844 }}><SearchScreen title="검색" queryLabel="검색어" queryClearLabel="지우기" query="산책" committedQuery="산책" onSubmit={() => {}} onQueryChange={() => {}} onSearch={() => {}}
    appliedFilters={applied} resultSummary={{ count, countVisibility: "hidden", countLabel: n => `${n}개`, loadingLabel: "찾는 중", empty: { title: "결과가 없어요" } }}>{count ? <p>결과</p> : null}</SearchScreen></div>;
  await show(search(1));
  const before = box("[data-search-applied-filter]").top;
  await show(search(0));
  expect(box("[data-search-applied-filter]").top).toBe(before);
  const body = box(".hjm-screen__body"), empty = box(".hjm-search-screen__empty"), chips = box("[data-search-applied-filter]");
  expect(empty.top).toBeGreaterThan(chips.bottom + 100);
  expect(body.bottom - empty.bottom).toBeGreaterThan(100);
});

it("keeps a header control on one line beside a long centred title", async () => {
  await show(<ScreenLayout title="관심 있는 이야기 주제를 세 가지 이상 골라 주세요" actions={<Button tone="ghost" size="small">건너뛰기</Button>}><p>본문</p></ScreenLayout>);
  expect(box(".hjm-screen__header .hjm-button").height).toBe(36);
});

it("paints the band under a docked bar", async () => {
  await show(<BottomNavigation descriptor={{ accessibilityLabel: "주 메뉴", selectedKey: "a", items: [{ id: "a", label: "홈", icon: { name: "home" } }, { id: "b", label: "설정", icon: { name: "settings" } }] }} getHref={item => `/${item.id}`} renderIcon={() => <svg />} onSelect={() => {}} />);
  const nav = document.querySelector(".hjm-bottom-navigation")!;
  expect(getComputedStyle(nav).backgroundColor).toBe(getComputedStyle(nav.querySelector(".hjm-bottom-navigation__surface")!).backgroundColor);
});

it("reserveHeight keeps the controls still while slides of different heights change", async () => {
  const carousel = (currentKey: string) => <Carousel label="추천" slides={[{ id: "a", label: "짧은" }, { id: "b", label: "긴" }]} currentKey={currentKey} onCurrentKeyChange={() => {}} reserveHeight
    labels={{ previous: "이전", next: "다음", pause: "멈춤", resume: "재생", navigation: "이동" }} composeAccessibleName={({ label }) => label}
    renderSlide={slide => <div style={{ height: slide.id === "a" ? 40 : 200 }}><button>{slide.label}</button></div>} />;
  await show(carousel("a"));
  const top = box(".hjm-carousel__controls").top;
  expect(box(".hjm-carousel__track").height).toBe(200);
  await show(carousel("b"));
  expect(box(".hjm-carousel__controls").top).toBe(top);
  expect(getComputedStyle(host.querySelector(".hjm-carousel__slide")!).visibility).toBe("hidden");
});

it("keeps many dots on one line with compact targets", async () => {
  const slides = Array.from({ length: 8 }, (_, index) => ({ id: `${index}`, label: `${index + 1}` }));
  const carousel = (indicator?: { density: "compact"; maxVisibleDots?: number }) => <div style={{ width: 346 }}><Carousel label="구간" slides={slides} defaultCurrentKey="0" {...(indicator ? { indicator } : {})}
    labels={{ previous: "이전", next: "다음", pause: "멈춤", resume: "재생", navigation: "이동" }} composeAccessibleName={({ label }) => label} renderSlide={() => <p>내용</p>} /></div>;
  await show(carousel());
  expect(box(".hjm-carousel__dots").height).toBeGreaterThan(44);
  await show(carousel({ density: "compact" }));
  expect(box(".hjm-carousel__dots").height).toBe(44);
  await show(carousel({ density: "compact", maxVisibleDots: 5 }));
  const dots = () => [...host.querySelectorAll<HTMLButtonElement>(".hjm-carousel__dot")];
  expect(dots()).toHaveLength(5);
  dots()[4]!.focus();
  await act(async () => dots()[4]!.click());
  expect(host.querySelector(".hjm-carousel__dots")!.contains(document.activeElement)).toBe(true);
});

it("keeps composition actions at the end when a long title pushes them onto their own line", async () => {
  await show(<div style={{ width: 320 }}><CompositionLayout title={"아주 긴 제목 ".repeat(6)} actions={<Button size="small">추가</Button>} /></div>);
  const button = box(".hjm-button"), title = host.querySelector("h3")!.getBoundingClientRect();
  expect(button.top).toBeGreaterThanOrEqual(title.bottom);
  expect(button.right).toBeCloseTo(title.left + 320, 0);
});

it("holds the frame of a posted photo until its address arrives", async () => {
  const viewerLabels = { closeLabel: "닫기", previousLabel: "이전", nextLabel: "다음", loadingLabel: "불러오는 중", errorLabel: "표시 실패", retryLabel: "재시도" };
  const photo = (uri?: string) => <div data-photo style={{ width: 300 }}><AttachedPhoto photo={{ uri, width: 1200, height: 900 }} label="사진 보기" viewerLabels={viewerLabels} /></div>;
  await show(photo());
  const before = box("[data-photo]").height;
  expect(before).toBeCloseTo(225, 0);
  await show(photo("data:image/gif;base64,R0lGODlhAQABAAAAACw="));
  expect(box("[data-photo]").height).toBeCloseTo(before, 0);
});
