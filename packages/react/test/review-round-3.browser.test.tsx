// Third review round of the redesign on real screens (2026-12-23), the Web half.
import { act, useContext, type Context, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cdp, page } from "vitest/browser";
import { Button } from "../src/actions.js";
import { CommandPalette } from "../src/command-palette.js";
import { Card } from "../src/display.js";
import { BottomNavigation, BottomNavigationInsetProvider, useBottomNavigationInset } from "../src/bottom-navigation.js";
import { ButtonSizeContext } from "../src/internal/button-size.js";
import { CalendarHeaderEndContext } from "../src/internal/calendar-header.js";
import { CalendarPaintContext } from "../src/internal/calendar-paint.js";
import { ScreenFooterContext } from "../src/internal/screen-footer.js";
import { SurfaceFrameContext } from "../src/internal/surface-frame.js";
import { Surface } from "../src/layout.js";
import { AnchoredPortal } from "../src/portal.js";
import { ImageChoiceGroup } from "../src/image-choice.js";
import { JourneyProgress } from "../src/journey-progress.js";
import { Dialog, Sheet } from "../src/overlays.js";
import { Popover } from "../src/popover.js";
import { HjmProvider } from "../src/provider.js";
import { ChatMessage, MessageComposer, ScreenLayout } from "../src/screens.js";
import { SidePanel } from "../src/side-panel.js";
import "../src/styles.css";

let host: HTMLDivElement, root: Root;
beforeEach(async () => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  await page.viewport(390, 844); document.body.style.margin = "0";
  host = document.createElement("div"); document.body.append(host); root = createRoot(host);
});
afterEach(async () => { await act(async () => root.unmount()); host.remove(); });
const render = (ui: ReactNode, props: { direction?: "ltr" | "rtl"; reducedMotion?: boolean } = {}) => act(async () => root.render(<HjmProvider {...props}>{ui}</HjmProvider>));
const box = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
const middle = (rect: DOMRect) => rect.top + rect.height / 2;
const firstLine = (selector: string) => { const range = document.createRange(); range.selectNodeContents(document.querySelector(selector)!); return range.getClientRects()[0]!; };

it.each(["ltr", "rtl"] as const)("carries the value with the marker while both move (%s)", async direction => {
  const journey = (progress: number, valueLabel: string) => <JourneyProgress label="Way" progress={progress} certainty="confirmed" marker={<b>m</b>} valueLabel={valueLabel} />;
  await render(journey(0.2, "20%"), { direction });
  box(".hjm-journey__marker");
  await render(journey(1, "Arrived there"), { direction });
  const moving = host.getAnimations({ subtree: true });
  expect(moving.length).toBeGreaterThan(0);
  for (const time of [0, 100, 200, 319]) {
    for (const animation of moving) { animation.pause(); animation.currentTime = time; }
    const row = box(".hjm-journey"), marker = box(".hjm-journey__marker"), value = box(".hjm-journey__value-text");
    const along = (part: DOMRect) => (direction === "ltr" ? part.left - row.left : row.right - part.right) / (row.width - part.width);
    expect(along(value)).toBeCloseTo(along(marker), 1);
    expect(value.left).toBeGreaterThanOrEqual(row.left - 0.5);
    expect(value.right).toBeLessThanOrEqual(row.right + 0.5);
    expect(document.scrollingElement!.scrollWidth).toBeLessThanOrEqual(390);
  }
  expect(host.querySelector<HTMLElement>("[data-destination]")!.dataset.reached).toBeUndefined();
});
it("places the value at once under reduced motion", async () => {
  const journey = (progress: number) => <JourneyProgress label="Way" progress={progress} certainty="confirmed" marker={<b>m</b>} valueLabel="n" />;
  await render(journey(0), { reducedMotion: true });
  box(".hjm-journey__marker");
  await render(journey(1), { reducedMotion: true });
  expect(box(".hjm-journey__value-text").right).toBeCloseTo(box(".hjm-journey").right, 0);
});

const long = "A title long enough to need a second line beside the close button of this overlay";
it.each(["Title", long])("shares the close target's centre with the first title line: %s", async title => {
  await render(<Dialog open onOpenChange={() => {}} title={title} closeLabel="Close" />, { reducedMotion: true });
  expect(Math.abs(middle(firstLine(".hjm-dialog__title")) - middle(box(".hjm-dialog__close")))).toBeLessThanOrEqual(1.5);
  await render(<SidePanel open onOpenChange={() => {}} title={title} closeLabel="Close">x</SidePanel>, { reducedMotion: true });
  expect(Math.abs(middle(firstLine(".hjm-side-panel__title")) - middle(box(".hjm-side-panel .hjm-dialog__close")))).toBeLessThanOrEqual(1.5);
  await render(<Popover open onOpenChange={() => {}} title={title} closeLabel="Close" closeIcon={<i />} trigger={<button type="button">t</button>}>x</Popover>, { reducedMotion: true });
  expect(Math.abs(middle(firstLine(".hjm-popover__title")) - middle(box(".hjm-popover__header button")))).toBeLessThanOrEqual(1.5);
});

it.each([0, 16])("keeps the input's width and the page's when a reply target appears (gutter %i)", async gutter => {
  const composer = (reply: boolean) => <div style={{ paddingInline: gutter }}><MessageComposer label="Message" sendLabel="Send" value="" onValueChange={() => {}} onSend={() => {}}
    {...(reply ? { replyTo: { author: "A", excerpt: "B", cancelLabel: "Cancel", onCancel: () => {} } } : {})} /></div>;
  await render(composer(false));
  const before = box("textarea");
  await render(composer(true));
  expect(host.querySelector("[data-replying]")).not.toBeNull();
  expect([box("textarea").left, box("textarea").width]).toEqual([before.left, before.width]);
  expect(document.scrollingElement!.scrollWidth).toBeLessThanOrEqual(390);
});

it("fills a tile with a full-size image and centres a fixed one", async () => {
  const items = [{ id: "fill", label: "Fill", image: <span data-art="fill" style={{ width: "100%", height: "100%" }} /> }, { id: "fixed", label: "Fixed", image: <span data-art="fixed" style={{ width: 40, height: 40 }} /> }];
  await render(<ImageChoiceGroup label="Images" selectionMode="single" value={null} onValueChange={() => {}} items={items} />);
  for (const id of ["fill", "fixed"]) {
    const art = document.querySelector(`[data-art="${id}"]`)!, tile = art.parentElement!.getBoundingClientRect(), rect = art.getBoundingClientRect();
    expect([rect.width, rect.height]).toEqual(id === "fill" ? [tile.width, tile.height] : [40, 40]);
    expect([rect.left + rect.width / 2, rect.top + rect.height / 2]).toEqual([tile.left + tile.width / 2, tile.top + tile.height / 2]);
  }
});

const clear = "rgba(0, 0, 0, 0)";
it("marks a raised surface by a line exactly where no shadow does", async () => {
  const parts = <><Surface tone="raised" id="surface">s</Surface><Card tone="raised" id="card">c</Card><Card tone="raised" bordered={false} id="bare">b</Card>
    <Surface elevation="raised" id="lifted">l</Surface><Surface tone="filled" elevation="raised" id="filled">f</Surface><Card selected id="selected">x</Card><Surface tone="accent" id="accent">a</Surface></>;
  const line = (id: string) => getComputedStyle(document.getElementById(id)!).borderTopColor;
  for (const theme of ["dark", "light"] as const) {
    await act(async () => root.render(<HjmProvider theme={theme} reducedMotion>{parts}</HjmProvider>));
    const shadow = getComputedStyle(document.getElementById("surface")!).boxShadow;
    expect(shadow !== "none" || theme === "dark").toBe(true);
    for (const id of ["surface", "card", "lifted"]) expect(line(id) === clear, `${id} ${theme}`).toBe(theme === "light");
    if (theme === "light") expect(line("filled")).toBe(clear);
    expect(line("bare")).toBe(clear);
    // Their line states something, so it stays beside a shadow too.
    for (const id of ["selected", "accent"]) expect(line(id), `${id} ${theme}`).not.toBe(clear);
  }
});

const mouse = async (type: "mousePressed" | "mouseMoved" | "mouseReleased", x: number, y: number) => {
  const frame = window.frameElement!.getBoundingClientRect(), scale = frame.width / window.innerWidth;
  await (cdp() as unknown as { send(method: string, params: object): Promise<unknown> }).send("Input.dispatchMouseEvent",
    { type, x: frame.left + x * scale, y: frame.top + y * scale, button: "left", buttons: type === "mouseReleased" ? 0 : 1, clickCount: 1 });
};
it.each(["button", "overlay", "link"] as const)("runs a card pressed at its edge, and lets a press be taken back outside (%s)", async kind => {
  const open = vi.fn(), after = vi.fn();
  const card = { "aria-label": "Open", style: { margin: 60, inlineSize: 260 }, children: <div style={{ blockSize: 120 }}>Body</div> };
  await render(<div onClick={after}>{kind === "button" ? <Card {...card} onActivate={open} /> : kind === "overlay" ? <Card {...card} onActivate={open} actions={<Button size="small">Delete</Button>} />
    : <Card {...card} href="#there" renderLink={link => <a {...link} draggable={false} onClick={event => { event.preventDefault(); open(); }} />} />}</div>);
  const rest = box(".hjm-card"), y = rest.top + 40;
  const settle = () => act(async () => { await new Promise(resolve => setTimeout(resolve, 260)); });
  await mouse("mousePressed", rest.left + 2, y); await settle();
  expect(box(".hjm-card").left).toBeGreaterThan(rest.left + 2);
  await mouse("mouseReleased", rest.left + 2, y); await settle();
  expect(open).toHaveBeenCalledOnce();
  await mouse("mousePressed", rest.left + 40, y); await settle();
  await mouse("mouseMoved", rest.left - 30, y); await mouse("mouseReleased", rest.left - 30, y); await settle();
  expect(open).toHaveBeenCalledOnce();
  // The dropped click takes nothing with it: the next press works.
  await mouse("mousePressed", rest.left + 40, y); await mouse("mouseReleased", rest.left + 40, y); await settle();
  expect(open).toHaveBeenCalledTimes(2);
});

it("runs the chosen command once when the palette is opened again while it leaves", async () => {
  const after = vi.fn();
  const palette = (open: boolean) => render(<CommandPalette open={open} onOpenChange={() => {}} descriptor={{ accessibilityLabel: "Commands", searchPlaceholder: "Find" }}
    source={{ items: [{ id: "write", label: "Write", textValue: "Write" }] }} query="" onQueryChange={() => {}} onActivate={() => {}} onActivateAfterDismiss={after} />, { reducedMotion: false });
  await palette(true);
  await act(async () => { await new Promise(resolve => setTimeout(resolve, 500)); });
  await act(async () => { const option = document.querySelector<HTMLElement>('.hjm-command-palette [role="option"]')!;
    // A keyboard choice closes without an exit; this one leaves on the pointer's motion.
    option.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerType: "mouse" })); 
    option.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true })); });
  await palette(false);
  expect(document.querySelector(".hjm-command-palette")).not.toBeNull();
  expect(after).not.toHaveBeenCalled();
  await palette(true);
  expect(after).toHaveBeenCalledExactlyOnceWith("write", "pointer");
  await palette(false);
  await act(async () => { await new Promise(resolve => setTimeout(resolve, 500)); });
  expect(after).toHaveBeenCalledOnce();
});

it("gives every portal a ground of its own", async () => {
  const noop = () => {};
  const surroundings: readonly (readonly [Context<any>, unknown, unknown])[] = [
    [SurfaceFrameContext, "padded", null], [ButtonSizeContext, "large", null], [ScreenFooterContext, { bottomPadding: "16px" }, null],
    [CalendarPaintContext, { paint: noop, onDayHover: noop }, null], [CalendarHeaderEndContext, "x", null],
  ];
  const seen: unknown[][] = [];
  const Probe = () => { seen.push([...surroundings.map(([Target]) => useContext(Target)), useBottomNavigationInset()]); return null; };
  const anchor = { current: host };
  const portals = <><AnchoredPortal anchorRef={anchor}><Probe /></AnchoredPortal><AnchoredPortal anchorRef={anchor} ssrFallback="inline"><Probe /></AnchoredPortal>
    <Dialog open onOpenChange={noop} title="T" closeLabel="Close"><Probe /></Dialog><Sheet open onOpenChange={noop} title="T" closeLabel="Close"><Probe /></Sheet></>;
  await render(<BottomNavigationInsetProvider>
    <BottomNavigation descriptor={{ accessibilityLabel: "n", selectedKey: "a", items: [{ id: "a", label: "A", icon: { name: "home" } }, { id: "b", label: "B", icon: { name: "home" } }] }} getHref={() => "#"} onActivate={noop} renderIcon={() => null} />
    {surroundings.reduceRight<ReactNode>((child, [Target, value]) => <Target.Provider value={value}>{child}</Target.Provider>, portals)}</BottomNavigationInsetProvider>);
  await expect.poll(() => getComputedStyle(host.querySelector("[style*='--hjm-bottom-navigation-inset']")!).getPropertyValue("--hjm-bottom-navigation-inset")).not.toBe("0px");
  expect(seen.length).toBeGreaterThanOrEqual(5);
  for (const values of seen) expect(values).toEqual([...surroundings.map(([, , own]) => own), 0]);
});

it("paints nothing behind a chat photo", async () => {
  await render(<ChatMessage direction="incoming" author="A" timestamp="3:02" media={[{ id: "p", label: "Path", preview: <i /> }]}>{null}</ChatMessage>);
  expect(getComputedStyle(document.querySelector(".hjm-chat-message__media-item")!).backgroundColor).toBe("rgba(0, 0, 0, 0)");
});

it("hears a later child of the body grow", async () => {
  const screen = (loading: boolean) => render(<div style={{ blockSize: 400 }}><ScreenLayout title="Feed" footer={<Button>Go</Button>} state={loading ? { kind: "loading", title: "Loading" } : { kind: "ready" }}><section id="late" style={{ blockSize: 20, flexShrink: 0 }} /></ScreenLayout></div>, { reducedMotion: true });
  const below = () => document.querySelector(".hjm-screen__footer")!.getAttribute("data-content-below");
  await screen(true); await screen(false);
  await expect.poll(below).toBe("false");
  // Not a `div`: React would turn the loading state's own node into it.
  // An overlay scrollbar, as on phones and macOS: a classic one narrows the body and so reports the growth by itself.
  document.querySelector<HTMLElement>(".hjm-screen__body")!.style.scrollbarWidth = "none";
  // Past the frame that measured the arrival itself.
  await act(async () => { await new Promise(resolve => setTimeout(resolve, 100)); });
  document.getElementById("late")!.style.blockSize = "1200px";
  await expect.poll(below).toBe("true");
});
