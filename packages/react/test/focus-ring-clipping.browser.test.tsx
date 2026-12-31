import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";
import { Button, Link } from "../src/actions.js";
import { Carousel } from "../src/carousel.js";
import { CodeBlock } from "../src/code-block.js";
import { CollectionRail } from "../src/collection-rail.js";
import { ColorSwatchPicker } from "../src/color-picker.js";
import { ListRow } from "../src/display.js";
import { EmptyState } from "../src/feedback.js";
import { wordFloor } from "../src/internal/word-floor.js";
import { Text } from "../src/layout.js";
import { HjmProvider } from "../src/provider.js";
import { ReactionPicker } from "../src/reaction-picker.js";
import { Form } from "../src/advanced-forms.js";
import { Checkbox, CheckboxGroup, RadioGroup, SegmentedControl, Switch } from "../src/selection.js";
import { ShortcutRail } from "../src/shortcut-rail.js";
import { Splitter } from "../src/splitter.js";
import { Icon } from "../src/supplemental-display.js";
import "../src/styles.css";

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  container = document.createElement("div");
  container.style.inlineSize = "320px";
  document.body.append(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
});

const show = (node: ReactNode) => act(async () => root.render(<HjmProvider theme="light">{node}</HjmProvider>));

/** The words of `box` that stand on more than one line. */
const brokenWords = (box: Element) => {
  const broken: string[] = [], texts = document.createTreeWalker(box, NodeFilter.SHOW_TEXT), range = document.createRange();
  for (let text = texts.nextNode(); text; text = texts.nextNode()) for (const word of text.textContent!.matchAll(/\S+/g)) {
    range.setStart(text, word.index); range.setEnd(text, word.index + word[0].length);
    if (new Set([...range.getClientRects()].map(line => line.top)).size > 1) broken.push(word[0]);
  }
  return broken;
};

const rail = Array.from({ length: 12 }, (_, i) => ({ id: String(i), value: String(i), label: `항목 ${i}` }));

describe("focus ring inside a clipping box (2026-12-24 web sweep)", () => {
  it("keeps the whole ring of a reaction inside its scrolling strip", async () => {
    await show(<ReactionPicker label="반응" layout="strip" value={null} onValueChange={() => {}}
      options={[{ id: "a", emoji: "👍", label: "좋아요" }, { id: "b", emoji: "❤️", label: "하트" }]} />);
    await act(async () => userEvent.tab());
    const focused = document.activeElement as HTMLElement;
    expect(focused.closest(".hjm-reaction-picker__options")).not.toBeNull();
    expect(getComputedStyle(focused).outlineOffset).toBe("-2px");
  });

  it("borrows no room outside a row, so a screen without padding does not scroll sideways", async () => {
    await show(<div data-screen="" style={{ overflowX: "auto" }}>
      <ReactionPicker label="반응" layout="strip" value={null} onValueChange={() => {}} options={[{ id: "a", emoji: "👍", label: "좋아요" }]} />
      <ShortcutRail label="바로가기" items={[{ id: "a", label: "서울" }]} onAction={() => {}} />
      <CheckboxGroup accessibilityLabel="칩" presentation="chips" overflow="scroll" items={rail} value={new Set(["0"])} onValueChange={() => {}} />
      <SegmentedControl label="알약" presentation="pills" overflow="scroll" items={rail} value="0" onValueChange={() => {}} />
      <ColorSwatchPicker label="색" layout="scroll" colors={["#112233", "#ff0000"]} value="#112233" onValueChange={() => {}} />
    </div>);
    const screen = container.querySelector<HTMLElement>("[data-screen]")!;
    expect(screen.scrollWidth).toBe(screen.clientWidth);
  });

  it("keeps the margin a product gives a ShortcutRail", async () => {
    await show(<ShortcutRail label="바로가기" items={[{ id: "a", label: "서울" }]} onAction={() => {}} layoutStyle={{ marginInline: 16 }} />);
    const rail = container.querySelector(".hjm-shortcut-rail")!;
    expect(rail.querySelector("li")!.getBoundingClientRect().left - rail.parentElement!.getBoundingClientRect().left).toBe(16);
  });

  it("shows the ring of a filled button in a rail", async () => {
    await show(<ShortcutRail label="바로가기" leading={<Button>필터</Button>} items={[{ id: "a", label: "서울" }]} onAction={() => {}} />);
    await act(async () => userEvent.tab());
    const style = getComputedStyle(document.activeElement!);
    expect(style.outlineColor).toBe(style.color);
  });

  it("draws the ring of a raised button on the face that covers the button", async () => {
    await show(<ShortcutRail label="바로가기" leading={<Button appearance="raised">필터</Button>} items={[{ id: "a", label: "서울" }]} onAction={() => {}} />);
    await act(async () => userEvent.tab());
    const face = getComputedStyle(document.activeElement!.querySelector(".hjm-button__face")!);
    expect([getComputedStyle(document.activeElement!).outlineStyle, face.outlineStyle, face.outlineOffset]).toEqual(["none", "solid", "-4px"]);
    expect(face.outlineColor).toBe(face.color);
  });

  it("draws the HJM ring inside a scrolling code sample", async () => {
    await show(<CodeBlock label="예시" code="const a = 1;" language="ts" />);
    const source = container.querySelector<HTMLElement>("pre")!;
    source.tabIndex = 0;
    await act(async () => userEvent.tab());
    while (document.activeElement !== source) await act(async () => userEvent.tab());
    expect(getComputedStyle(source).outlineStyle).toBe("solid");
    expect(getComputedStyle(source).outlineOffset).toBe("-2px");
  });
});

describe("a label beside a long text", () => {
  const beside = (node: ReactNode) => show(<div style={{ display: "flex", inlineSize: 320 }}>{node}<p>{"옆에 있는 긴 글이에요. ".repeat(12)}</p></div>);

  it("keeps the words of a checkbox, a radio and an empty state whole", async () => {
    await beside(<Checkbox label="동의합니다" checked onCheckedChange={() => {}} />);
    expect(container.querySelector(".hjm-choice__copy")!.getBoundingClientRect().height).toBeLessThan(30);
    await beside(<RadioGroup label="메일" items={[{ value: "a", label: "동의합니다" }]} value="a" onValueChange={() => {}} />);
    expect(container.querySelector(".hjm-choice__copy")!.getBoundingClientRect().height).toBeLessThan(30);
    await beside(<EmptyState title="기록이 없어요" density="compact" />);
    expect(container.querySelector(".hjm-empty-state__title")!.getBoundingClientRect().height).toBeLessThan(50);
  });

  it("keeps the words of a label given as a node and of a group title", async () => {
    await beside(<Checkbox label={<>알림 <b>받기</b></>} checked onCheckedChange={() => {}} />);
    expect(container.querySelector(".hjm-choice__copy")!.getBoundingClientRect().width).toBeGreaterThan(20);
    await beside(<RadioGroup label="메일" items={[{ value: "a", label: "a" }]} renderLabel={() => <b>프리미엄</b>} value="a" onValueChange={() => {}} />);
    expect(container.querySelector(".hjm-choice__copy")!.getBoundingClientRect().height).toBeLessThan(30);
    await beside(<RadioGroup label="Notifications" presentation="plain" items={[{ value: "a", label: "앱" }]} value="a" onValueChange={() => {}} />);
    expect(container.querySelector("legend")!.getBoundingClientRect().height).toBeLessThan(30);
  });

  it("leaves the first baseline to the drawn text", async () => {
    await show(<div style={{ display: "flex", alignItems: "baseline" }}><span data-beside="">켜기</span><Switch label="켜기" checked onCheckedChange={() => {}} /></div>);
    const line = (selector: string) => { const range = document.createRange(); range.selectNodeContents(container.querySelector(selector)!); return range.getBoundingClientRect().bottom; };
    expect(Math.abs(line("[data-beside]") - line(".hjm-switch__label"))).toBeLessThanOrEqual(1);
  });

  it("breaks an address in a form or a row instead of widening the page", async () => {
    const mail = "firstname.lastname.accounting@example-company.com";
    const nodes = [<Checkbox label={mail} checked onCheckedChange={() => {}} />,
      <RadioGroup label={mail} items={[{ value: "a", label: mail }]} value="a" onValueChange={() => {}} />, <EmptyState title={mail} description={mail} />];
    for (const node of nodes) {
      await show(<Form onSubmit={() => {}}>{node}</Form>);
      expect(container.scrollWidth).toBeLessThanOrEqual(320);
      await beside(node);
      expect(container.scrollWidth).toBeLessThanOrEqual(320);
    }
  });

  it("keeps a node label without spaces inside a form", async () => {
    const terms = <>プライバシーポリシーおよび利用規約の全文と個人情報の取り扱いについて同意します</>;
    for (const node of [<Checkbox label={terms} checked onCheckedChange={() => {}} />,
      <RadioGroup label={<>https://example.com/very/long/path/that/never/breaks/anywhere</>} items={[{ value: "a", label: "a" }]} value="a" onValueChange={() => {}} />]) {
      await show(<Form onSubmit={() => {}}>{node}</Form>);
      expect(container.scrollWidth).toBeLessThanOrEqual(320);
    }
  });
});

describe("ListRow value beside its title", () => {
  it("wraps a long value once the title is down to its floor", async () => {
    // In a screen's gutter: the row's surface reaches 8 past its parent's content edge (list-row.md).
    await show(<div style={{ paddingInline: 16 }}><ListRow title="로그인 이메일" trailing="firstname.lastname@example.com" /></div>);
    expect(container.querySelector(".hjm-list-row__title")!.getBoundingClientRect().height).toBeLessThan(50);
    expect(container.scrollWidth).toBeLessThanOrEqual(320);
  });

  it("never shrinks a control", async () => {
    await show(<ListRow title="로그인할 때 알림 받기 설정을 켜 두었어요" trailing={<Button>변경하기</Button>} />);
    const label = container.querySelector(".hjm-button")!;
    expect(label.scrollWidth).toBeLessThanOrEqual(label.clientWidth);
    expect(label.getBoundingClientRect().height).toBeLessThan(50);
  });
});

describe("a box that scrolls content edge to edge", () => {
  const fill = (inlineSize: string) => <div style={{ position: "relative", blockSize: 600, inlineSize, background: "#dde" }} />;
  // A computed length has six significant digits (106.656) and a rect has all of them (106.65625).
  const rounded = (value: string | number) => typeof value === "number" ? Math.round(value * 100) / 100 : value;
  // The ring is the frame's second item: it fills the frame's one cell, wider by the bleed.
  const ringBox = (box: HTMLElement) => {
    const frame = box.parentElement!, ring = getComputedStyle(frame, "::after"), at = frame.getBoundingClientRect();
    return [ring.outlineStyle, ring.position, at.left + parseFloat(ring.marginLeft), at.top, parseFloat(ring.width), parseFloat(ring.height)].map(rounded);
  };
  const expectRingHeld = async (box: HTMLElement) => {
    const at = box.getBoundingClientRect(), whole = ["solid", "static", at.left, at.top, at.width, at.height].map(rounded);
    expect(ringBox(box)).toEqual(whole);
    await act(async () => { box.scrollTo({ left: 60, top: 60, behavior: "instant" }); });
    expect(box.scrollLeft + box.scrollTop).toBeGreaterThan(0);
    expect(ringBox(box)).toEqual(whole);
  };

  it("holds a Splitter pane's ring still over its content", async () => {
    await show(<Splitter label="폭" min={20} max={80} value={40} onValueChange={() => {}} getValueText={value => `${value}%`} style={{ blockSize: 200 }}
      primaryPane={fill("100%")} secondaryPane={fill("100%")} />);
    await userEvent.tab();
    const pane = container.querySelector<HTMLElement>('[data-pane="primary"]')!;
    expect(document.activeElement).toBe(pane);
    await expectRingHeld(pane);
  });

  it("holds a CollectionRail's ring still over its cards", async () => {
    await show(<CollectionRail label="줄" density="compact" items={["a", "b", "c", "d", "e", "f"].map(id => ({ id, label: id }))}
      labels={{ previous: "이전", next: "다음", navigation: "이동" }} renderItem={() => fill("100%")} />);
    await userEvent.tab();
    const viewport = container.querySelector<HTMLElement>("[data-collection-rail-viewport]")!;
    expect(document.activeElement).toBe(viewport);
    await expectRingHeld(viewport);
  });
});

describe("focus and layout", () => {
  it("leaves absolute content where it was, and a pinned bar under the ring", async () => {
    await show(<Splitter label="폭" min={20} max={80} value={40} onValueChange={() => {}} getValueText={value => `${value}%`} style={{ blockSize: 200, position: "relative" }}
      primaryPane={<div style={{ blockSize: 600 }}><i data-badge="" style={{ position: "absolute", insetBlockStart: 8, insetInlineEnd: 8 }}>1</i></div>} secondaryPane="둘" />);
    const badge = container.querySelector("[data-badge]")!, before = badge.getBoundingClientRect().left;
    await userEvent.tab();
    expect(document.activeElement).toBe(container.querySelector('[data-pane="primary"]'));
    expect(badge.getBoundingClientRect().left).toBe(before);
    // A menu or a floating button in the pane still lies over the other pane, so the pane is no stacking context.
    expect(getComputedStyle(document.activeElement!).isolation).toBe("auto");
    expect(Number(getComputedStyle(document.activeElement!.parentElement!, "::after").zIndex)).toBeGreaterThanOrEqual(100);
  });

  it("keeps a rail scrolling inside a grid host", async () => {
    await show(<CollectionRail label="줄" density="compact" style={{ display: "grid" }} items={["a", "b", "c", "d", "e", "f"].map(id => ({ id, label: id }))}
      labels={{ previous: "이전", next: "다음", navigation: "이동" }} renderItem={() => "칸"} />);
    expect(container.scrollWidth).toBeLessThanOrEqual(320);
  });
});

describe("a slide's box", () => {
  const carousel = (slide: ReactNode, props = {}) => <Carousel label="카드" slides={[{ id: "a", label: "가" }, { id: "b", label: "나" }]} renderSlide={() => slide}
    composeAccessibleName={() => "칸"} labels={{ previous: "이전", next: "다음", pause: "멈춤", resume: "재생", navigation: "이동" }} {...props} />;
  const top = (selector: string) => container.querySelector(selector)!.getBoundingClientRect().top;
  const bottom = (selector: string) => container.querySelector(selector)!.getBoundingClientRect().bottom;

  it("keeps the controls below its content, whatever the heights", async () => {
    await show(carousel(<div data-tall="" style={{ blockSize: 300 }} />, { style: { blockSize: 200 } }));
    expect(top(".hjm-carousel__controls")).toBeGreaterThanOrEqual(bottom("[data-tall]"));
    await show(carousel(<><p>제목</p><div data-tall="" style={{ blockSize: "100%" }}>내용</div></>));
    expect(top(".hjm-carousel__controls")).toBeGreaterThanOrEqual(bottom("[data-tall]"));
  });

  it("is no stacking context, and its ring stays under a pinned bar of the page", async () => {
    await show(carousel(<div style={{ blockSize: 600 }}>내용</div>, { slideMaxHeight: 160 }));
    await userEvent.tab();
    const slide = container.querySelector(".hjm-carousel__slide")!;
    expect(document.activeElement).toBe(slide);
    expect(getComputedStyle(slide).isolation).toBe("auto");
    expect(Number(getComputedStyle(slide.parentElement!, "::after").zIndex)).toBeLessThan(100);
  });
});

describe("a label given as a node", () => {
  it("is copied only when it is a string or a number", () => {
    expect([wordFloor("동의"), wordFloor(3), wordFloor(<>알림 받기</>), wordFloor(["알림", "받기"]), wordFloor(<Text>동의</Text>)].map(floor => floor["data-hjm-words"])).toEqual(["동의", "3", "", "", ""]);
    for (const nothing of [null, undefined, false, ""]) expect(wordFloor(nothing)).toEqual({});
  });

  it("does not squeeze the icon of a link with its words", async () => {
    await show(<Checkbox label={<Link href="#a" trailing={<span data-icon=""><Icon name="info" /></span>}>{"개인정보 처리방침과 위치기반서비스 이용약관 자세히 보기 ".repeat(2)}</Link>} checked onCheckedChange={() => {}} />);
    const icon = container.querySelector("[data-icon]")!;
    expect(icon.getBoundingClientRect().width).toBeGreaterThanOrEqual(icon.firstElementChild!.getBoundingClientRect().width);
  });

  it("adds no width for a second line, and keeps a short cell whole", async () => {
    await show(<RadioGroup label="요금" orientation="horizontal" items={[{ value: "a", label: "월" }, { value: "b", label: "연" }]} value="a" onValueChange={() => {}}
      renderLabel={item => item.value === "a" ? <>월간<br />9,900원</> : <>연간<br />99,000원</>} />);
    const [first, second] = [...container.querySelectorAll(".hjm-choice")].map(choice => choice.getBoundingClientRect().top);
    expect(second).toBe(first);
    await show(<RadioGroup label="요금" items={[{ value: "a", label: "연" }]} value="a" onValueChange={() => {}}
      renderLabel={() => <span style={{ display: "flex", gap: 8 }}><span>처음 한 달 무료로 써 보고 언제든 해지할 수 있는 연간 요금제</span><span data-price="">119,000원</span></span>} />);
    // By its text: the cell itself is stretched to the three lines beside it.
    const price = document.createRange(); price.selectNodeContents(container.querySelector("[data-price]")!);
    expect(price.getClientRects()).toHaveLength(1);
  });

  it("keeps its words whole however they are drawn", async () => {
    const long = <span>{"옆에 놓인 아주 긴 설명 ".repeat(6)}</span>;
    for (const label of [<>개인정보처리방침 {"동의"}</>, <Text numeric="tabular">111,111원</Text>, <Link href="#a">이용약관</Link>, <strong style={{ fontSize: 24 }}>이용약관</strong>]) {
      await show(<div style={{ display: "flex", gap: 12 }}><Checkbox label={label} checked onCheckedChange={() => {}} />{long}</div>);
      // The first label is two words, which may stand on two lines.
      expect(brokenWords(container.querySelector(".hjm-choice__copy")!)).toEqual([]);
    }
  });

  it("breaks an address in the action of an empty state", async () => {
    await show(<EmptyState title="없음" action={<span>https://support.example.com/articles/restore_deleted_files_after_reset</span>} />);
    expect(container.scrollWidth).toBeLessThanOrEqual(320);
  });
});

describe("raised Button face", () => {
  it("paints the outline tone's flat background over its side", async () => {
    await show(<><Button tone="outline" appearance="flat">평면</Button><Button tone="outline" appearance="raised">입체</Button></>);
    const flat = getComputedStyle(container.querySelector(".hjm-button:not([data-raised])")!), face = getComputedStyle(container.querySelector('[data-raised="true"] > .hjm-button__face')!);
    expect([face.backgroundColor, face.borderTopColor]).toEqual([flat.backgroundColor, flat.borderTopColor]);
  });
});
