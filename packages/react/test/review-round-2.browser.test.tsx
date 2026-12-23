// Second review round of the redesign on real screens (2026-12-23): what these fixes promise is only visible in paint.
import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it } from "vitest";
import { page, userEvent } from "vitest/browser";
import { contrastRatio } from "../../design-contracts/src/palette-contrast.js";
import { chatRoomRecipe } from "@hjmds/design-contracts/screen-patterns";
import { referenceNavigationPalette, navigationBarReferences } from "../../../showcase/shared/navigation-bar-references.js";
import { drawingEditorLabels } from "../../../showcase/shared/drawing-editor.js";
import { Avatar, StatisticGroup } from "../src/advanced-display.js";
import { BottomNavigation } from "../src/navigation-public.js";
import { ChatMessage, TypingIndicator } from "../src/screens.js";
import { ChatRoomProfile } from "../src/communication.js";
import { ColorPicker } from "../src/color-picker.js";
import { CommandPalette } from "../src/command-palette.js";
import { DrawingEditor } from "../src/drawing-editor.js";
import { Icon } from "../src/supplemental-display.js";
import { HjmProvider } from "../src/provider.js";
import { SegmentedControl } from "../src/selection.js";
import { ContextMenu } from "../src/context-menu.js";
import { JourneyProgress } from "../src/journey-progress.js";
import { ScreenLayout } from "../src/screens.js";
import { ShareSheet } from "../src/share-sheet.js";
import { Calendar, CalendarFoldHeader } from "../src/calendar.js";
import { calendarExampleName, calendarPlainGrid } from "../../../showcase/shared/calendar-example.js";
import { TimePicker } from "../src/time-picker.js";
import "../src/styles.css";

let host: HTMLDivElement, root: Root;
beforeEach(async () => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  await page.viewport(390, 844);
  host = document.createElement("div"); host.style.width = "326px"; document.body.append(host); root = createRoot(host);
});
afterEach(async () => { await act(async () => root.unmount()); host.remove(); });
const render = async (ui: ReactNode, theme: "light" | "dark" = "light") => {
  await act(async () => root.render(<HjmProvider theme={theme} reducedMotion>{ui}</HjmProvider>));
  await act(async () => { await new Promise(resolve => setTimeout(resolve, 60)); });
};
const box = (selector: string, from: ParentNode = document) => from.querySelector(selector)!.getBoundingClientRect();
const rgb = (value: string) => `#${value.match(/[\d.]+/g)!.slice(0, 3).map(part => Math.round(Number(part)).toString(16).padStart(2, "0")).join("")}`;

/** Largest per-pixel distance from the most common colour of an element's middle band: a painted label is far from it. */
async function paintedInk(element: Element) {
  const base64 = await page.elementLocator(element).screenshot({ save: false });
  const bitmap = await createImageBitmap(await (await fetch(`data:image/png;base64,${base64}`)).blob());
  const canvas = document.createElement("canvas"); canvas.width = bitmap.width; canvas.height = bitmap.height;
  const context = canvas.getContext("2d")!; context.drawImage(bitmap, 0, 0);
  const { data } = context.getImageData(Math.round(bitmap.width * .2), Math.round(bitmap.height * .3), Math.round(bitmap.width * .6), Math.round(bitmap.height * .4));
  const counts = new Map<string, number>();
  for (let index = 0; index < data.length; index += 4) { const key = `${data[index]},${data[index + 1]},${data[index + 2]}`; counts.set(key, (counts.get(key) ?? 0) + 1); }
  const ground = [...counts].sort((a, b) => b[1] - a[1])[0]![0].split(",").map(Number);
  let most = 0;
  for (let index = 0; index < data.length; index += 4) most = Math.max(most, Math.abs(data[index]! - ground[0]!) + Math.abs(data[index + 1]! - ground[1]!) + Math.abs(data[index + 2]! - ground[2]!));
  return most;
}

const presentations = ["connected", "pills", "text"] as const;
for (const presentation of presentations) for (const selectionTone of ["neutral", "brand"] as const)
  it.each([["group", true, false], ["selected option", false, true]] as const)(`paints the chosen label of a disabled ${presentation} ${selectionTone} control: %s`, async (_name, disabled, optionDisabled) => {
    await render(<SegmentedControl label="View" selectionMotion="slide" presentation={presentation} selectionTone={selectionTone} disabled={disabled} value="a" onValueChange={() => {}}
      items={[{ value: "a", label: "MMMM", disabled: optionDisabled }, { value: "b", label: "WWWW" }]} />);
    expect(await paintedInk(host.querySelector('.hjm-segmented__item[data-state="checked"]')!)).toBeGreaterThan(selectionTone === "neutral" ? 250 : 90); // A label under the half-clear neutral mark still shows faintly (168).
    const highlight = host.querySelector(".hjm-segmented__highlight");
    if (highlight) expect(getComputedStyle(highlight).opacity).toBe("0.5");
  });
it("keeps the mark at full strength when only another option is disabled", async () => {
  await render(<SegmentedControl label="View" selectionMotion="slide" value="a" onValueChange={() => {}} items={[{ value: "a", label: "MMMM" }, { value: "b", label: "WWWW", disabled: true }]} />);
  expect(getComputedStyle(host.querySelector(".hjm-segmented__highlight")!).opacity).toBe("1");
  expect(getComputedStyle(host.querySelector('.hjm-segmented__item[data-disabled] > span')!).opacity).toBe("0.5");
});

for (const reference of navigationBarReferences.filter(item => item.presentation === "capsule")) it.each(["light", "dark"] as const)(`${reference.id} capsule keeps its chosen destination readable in %s`, async theme => {
  await act(async () => root.render(<HjmProvider theme={theme} reducedMotion brandPalette={referenceNavigationPalette(reference)}>
    <BottomNavigation descriptor={{ accessibilityLabel: "Main", selectedKey: "0", items: reference.items.map((label, index) => ({ id: String(index), label, icon: { name: "home" } })) }}
      configuration={{ presentation: "capsule" }} renderIcon={() => <Icon name="search" />} onActivate={() => {}} getHref={() => "#"} /></HjmProvider>));
  const selected = host.querySelector<HTMLElement>('.hjm-bottom-navigation__item[data-state="selected"]')!;
  const ground = rgb(getComputedStyle(selected).backgroundColor);
  expect(contrastRatio(rgb(getComputedStyle(selected).color), ground)).toBeGreaterThanOrEqual(4.5);
  expect(contrastRatio(rgb(getComputedStyle(selected.querySelector(".hjm-icon")!).color), ground)).toBeGreaterThanOrEqual(3);
});

it.each(["light", "dark"] as const)("draws the photo badge's pencil in the badge's own content colour in %s", async theme => {
  await render(<ChatRoomProfile title="Room" value={{ name: "Room", description: "", photoUrl: null }} onValueChange={() => {}} onSave={() => {}} onPickPhoto={async () => null}
    labels={{ name: "Name", description: "About", photo: "Photo", changePhoto: "Change photo", removePhoto: "Remove", save: "Save", error: "Failed", photoError: "Failed" }} />, theme);
  const badge = getComputedStyle(host.querySelector(".hjm-chat-room__badge")!), pencil = getComputedStyle(host.querySelector(".hjm-chat-room__badge .hjm-icon")!);
  expect(pencil.color).toBe(badge.color);
  expect(contrastRatio(rgb(pencil.color), rgb(badge.backgroundColor))).toBeGreaterThanOrEqual(4.5);
});

const time = { label: "Time", placeholder: "Choose", hour: "Hour", minute: "Minute", confirm: "Confirm", cancel: "Cancel" };
it("gives the time panel equal side margins in its popover and the field's width inline", async () => {
  await render(<TimePicker value="14:30" labels={time as never} onValueChange={() => {}} />);
  await act(async () => host.querySelector<HTMLButtonElement>(".hjm-time-picker__trigger")!.click());
  const popover = box(".hjm-popover"), panel = box(".hjm-time-picker__panel");
  expect(panel.left - popover.left).toBeCloseTo(popover.right - panel.right, 0);
  await render(<TimePicker presentation="inline" value="14:30" labels={time as never} onValueChange={() => {}} />);
  expect(box(".hjm-time-picker__panel", host).width).toBeCloseTo(326, 0);
});

it("follows the palette's rounded top with the search focus stroke", async () => {
  await render(<CommandPalette open onOpenChange={() => {}} descriptor={{ accessibilityLabel: "Commands", searchPlaceholder: "Search" }}
    source={{ items: [{ id: "a", label: "Write", textValue: "Write" }] }} query="" onQueryChange={() => {}} onActivate={() => {}} />);
  const search = document.querySelector<HTMLInputElement>(".hjm-command-palette__search")!;
  await act(async () => search.focus());
  const style = getComputedStyle(search), palette = getComputedStyle(document.querySelector(".hjm-command-palette")!);
  expect(style.outlineStyle).toBe("solid");
  expect(parseFloat(style.borderTopLeftRadius)).toBe(parseFloat(palette.borderTopLeftRadius) - parseFloat(palette.borderTopWidth));
  expect(style.borderTopRightRadius).toBe(style.borderTopLeftRadius);
  expect(style.borderBottomLeftRadius).toBe("0px");
});

it.each([288, 326, 358])("spaces the last drawing colour from the palette button like the others at %i", async width => {
  host.style.width = `${width}px`;
  await render(<DrawingEditor labels={drawingEditorLabels} onSave={async () => {}} onCancel={() => {}} />);
  const swatches = [...host.querySelectorAll(".hjm-color-swatches__swatch")].map(item => item.getBoundingClientRect());
  const between = swatches[1]!.left - swatches[0]!.right, list = host.querySelector(".hjm-color-swatches__list")!;
  const button = [...host.querySelectorAll("button")].find(item => item.getAttribute("aria-label") === drawingEditorLabels.moreColors)!.getBoundingClientRect();
  const shown = swatches.filter(item => item.right <= list.getBoundingClientRect().right + 1);
  expect(shown.length).toBeLessThan(swatches.length);
  expect(Math.abs(button.left - shown.at(-1)!.right - between)).toBeLessThanOrEqual(2);
  // No sliver of the next colour sits between the last whole one and the button.
  expect(swatches[shown.length]!.left).toBeGreaterThanOrEqual(list.getBoundingClientRect().right);
});

it("puts the colour picker's name inside its frame, above the colour area", async () => {
  await render(<ColorPicker label="Accent" labels={{ hex: "HEX", hue: "Hue", saturation: "Saturation", brightness: "Brightness", opacity: "Opacity", invalid: "Invalid" }} value="#b94627" onValueChange={() => {}} />);
  const frame = box(".hjm-color-picker", host), legend = box(".hjm-color-picker > legend", host), area = box(".hjm-color-picker__area", host);
  expect(legend.top).toBeCloseTo(frame.top + 17, 0); expect(legend.left).toBeCloseTo(area.left, 0); expect(area.top).toBeGreaterThan(legend.bottom);
  expect(host.querySelector("fieldset")!.elements.length).toBeGreaterThan(0);
  expect(page.getByRole("group", { name: "Accent" }).element()).toBe(host.querySelector("fieldset"));
});

it("starts a typing row on the lines of a message whose portrait opens a profile", async () => {
  host.style.padding = "20px";
  const face = <Avatar name="Seoyeon" size="small" decorative />;
  await render(<><ChatMessage direction="incoming" author="Seoyeon" timestamp="now" avatar={face} avatarAction={{ label: "Open Seoyeon", onPress: () => {} }}>Hello</ChatMessage><TypingIndicator label="Typing" avatar={face} /></>);
  const [message, typing] = [...host.querySelectorAll(".hjm-avatar")].map(item => item.getBoundingClientRect());
  expect(typing!.left).toBeCloseTo(message!.left, 0);
  expect(box(".hjm-typing-indicator__bubble", host).left).toBeCloseTo(box(".hjm-chat-message__bubble", host).left, 0);
  // Six pixels left of the drawn portrait still belong to its 44 target.
  expect(document.elementFromPoint(message!.left - 5, message!.top + 16)?.closest("button")?.getAttribute("aria-label")).toBe("Open Seoyeon");
});

it("keeps two Latin initials clear of the remove badge", async () => {
  host.style.padding = "20px";
  await render(<>{["Will Moss", "Jane Doe"].map(name => <Avatar key={name} name={name} decorative size={chatRoomRecipe.selectedAvatar} accessory={<span className="hjm-chat-room__badge" data-tone="neutral"><Icon name="close" size="xs" /></span>} />)}</>);
  for (const avatar of host.querySelectorAll(".hjm-avatar")) {
    const text = document.createTreeWalker(avatar, NodeFilter.SHOW_TEXT).nextNode()!, range = document.createRange(); range.selectNodeContents(text);
    const context = document.createElement("canvas").getContext("2d")!; context.font = getComputedStyle(text.parentElement!).font;
    const ink = context.measureText(text.textContent!), line = range.getBoundingClientRect(), badge = avatar.querySelector(".hjm-chat-room__badge")!.getBoundingClientRect();
    const bottom = line.top + (line.height - ink.fontBoundingBoxAscent - ink.fontBoundingBoxDescent) / 2 + ink.fontBoundingBoxAscent + ink.actualBoundingBoxDescent;
    const gap = Math.hypot(Math.max(0, badge.left + badge.width / 2 - line.left - ink.actualBoundingBoxRight), Math.max(0, badge.top + badge.height / 2 - bottom)) - badge.width / 2 - 2;
    expect(gap).toBeGreaterThanOrEqual(0);
  }
});

const pageWidth = () => { const page = document.scrollingElement!; return page.scrollWidth - page.clientWidth; };
for (const direction of ["ltr", "rtl"] as const) it.each([0, 0.42, 1])(`never widens the page with a journey at %s (${direction})`, async progress => {
  document.body.style.margin = "0"; host.style.width = "auto"; document.documentElement.dir = direction;
  try {
    await act(async () => root.render(<HjmProvider direction={direction}><div style={{ padding: 16 }}><JourneyProgress label="Way" progress={progress} certainty="confirmed" marker={<span>M</span>} /></div></HjmProvider>));
    expect(pageWidth()).toBeLessThanOrEqual(0);
    // Both ends of the way stay inside the clipped rail, marker included; upwards nothing is cut.
    const rail = box(".hjm-journey__rail"), marker = box(".hjm-journey__marker");
    expect(marker.left).toBeGreaterThanOrEqual(rail.left - 0.5); expect(marker.right).toBeLessThanOrEqual(rail.right + 0.5);
    expect(getComputedStyle(host.querySelector(".hjm-journey__rail")!).overflowY).toBe("visible");
    // And while it travels to the other end.
    await act(async () => root.render(<HjmProvider direction={direction}><div style={{ padding: 16 }}><JourneyProgress label="Way" progress={1 - progress} certainty="confirmed" marker={<span>M</span>} /></div></HjmProvider>));
    for (let frame = 0; frame < 6; frame += 1) { await new Promise(resolve => requestAnimationFrame(resolve)); expect(pageWidth()).toBeLessThanOrEqual(0); }
  } finally { document.documentElement.dir = ""; }
});
it("keeps a page-wide calendar inside the page and its focus ring inside the grid", async () => {
  document.body.style.margin = "0"; host.style.width = "auto";
  await render(<Calendar descriptor={{ grid: calendarPlainGrid("2026-09"), monthLabel: "2026-09", focusedMonth: "2026-09", onFocusedMonthChange: () => {}, selectedDate: "2026-09-16", onSelectionChange: () => {} }}
    previousMonth={{ month: "2026-08", label: "Previous" }} nextMonth={{ month: "2026-10", label: "Next" }} composeAccessibleName={calendarExampleName} />);
  expect(pageWidth()).toBeLessThanOrEqual(0);
  const day = host.querySelector<HTMLElement>('.hjm-calendar__day[tabindex="0"]')!;
  await userEvent.keyboard("{Tab}"); while (document.activeElement !== day && document.activeElement !== document.body) await userEvent.keyboard("{Tab}");
  expect(document.activeElement).toBe(day);
  const ring = getComputedStyle(day.querySelector(".hjm-calendar__day-label")!);
  expect([ring.outlineStyle, ring.outlineWidth, ring.outlineOffset]).toEqual(["solid", "2px", "-2px"]);
});
it("centres the share sheet's loading mark", async () => {
  await render(<ShareSheet open onOpenChange={() => {}} title="Share" link="https://example.test/1" labels={{ close: "Close", copyLink: "Copy", systemShare: "Share", linkCopied: "Copied", actionFailed: "Failed" }}
    recipients={{ status: "loading", items: [], onSend: async () => ({ sentIds: [] }), labels: { group: "People", search: "Search", clearSearch: "Clear", loading: "Loading", loadFailed: "Failed", retry: "Retry", empty: "None", noResults: "None", sent: "Sent", sendFailed: "Failed", send: () => "Send" } }} />);
  const glyph = box(".hjm-sheet .hjm-spinner > *"), field = box(".hjm-sheet .hjm-spinner").width ? document.querySelector(".hjm-sheet .hjm-spinner")!.parentElement!.getBoundingClientRect() : new DOMRect();
  expect(Math.abs(glyph.left + glyph.right - field.left - field.right)).toBeLessThanOrEqual(2);
  expect(field.width).toBeGreaterThan(200);
});
it("keeps a context menu off the window edges", async () => {
  await render(<ContextMenu accessibilityLabel="Menu" items={[{ id: "a", label: "Rename", icon: null }, { id: "b", label: "Delete", icon: null }] as never} onAction={() => {}}><div style={{ height: 80 }}>Area</div></ContextMenu>);
  await act(async () => { host.querySelector(".hjm-context-menu-host")!.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: 388, clientY: 842 })); });
  await act(async () => { await new Promise(resolve => setTimeout(resolve, 60)); });
  const menu = document.querySelector<HTMLElement>(".hjm-context-menu")!;
  expect(menu.offsetLeft + menu.offsetWidth).toBe(innerWidth - 8); expect(menu.offsetTop + menu.offsetHeight).toBe(innerHeight - 8);
});
it("draws no bubble around a photo-only message that has a hold menu", async () => {
  await render(<ChatMessage direction="incoming" author="A" timestamp="3:02" media={[{ id: "p", label: "Photo", preview: <i /> }]}
    reactions={{ label: "React", closeLabel: "Close", options: [{ id: "heart", emoji: "❤️", label: "Like" }], value: null, onValueChange: () => {} }}>{""}</ChatMessage>);
  const bubble = getComputedStyle(host.querySelector(".hjm-chat-message__bubble")!);
  expect([bubble.backgroundColor, bubble.paddingTop]).toEqual(["rgba(0, 0, 0, 0)", "0px"]);
});
it("scrolls hidden labels with the screen body instead of growing the page", async () => {
  document.body.style.margin = "0"; host.style.width = "auto";
  await render(<div style={{ height: "100dvh" }}><ScreenLayout title="Settings"><div style={{ height: 1200 }} /><span className="hjm-visually-hidden">Hidden</span></ScreenLayout></div>);
  expect(document.scrollingElement!.scrollHeight).toBe(innerHeight);
});

it.each([390, 1280])("keeps the fold header as wide as its calendar at %i", async width => {
  await page.viewport(width, 844); document.body.style.margin = "0"; host.style.width = width > 600 ? "600px" : "auto";
  await render(<><CalendarFoldHeader monthLabel="2026-09" expanded={false} selectedDate="2026-09-16" focusedMonth="2026-09" labels={{ previousWeek: "p", nextWeek: "n", previousMonth: "pm", nextMonth: "nm" }} onSelectedDateChange={() => {}} onFocusedMonthChange={() => {}} />
    <Calendar monthLabelVisibility="hidden" descriptor={{ grid: calendarPlainGrid("2026-09"), monthLabel: "2026-09", focusedMonth: "2026-09", onFocusedMonthChange: () => {}, selectedDate: "2026-09-16", onSelectionChange: () => {} }} composeAccessibleName={calendarExampleName} /></>);
  const header = box(".hjm-calendar-fold-header"), grid = box(".hjm-calendar__grid");
  expect([header.left, header.right].map(Math.round)).toEqual([grid.left, grid.right].map(Math.round));
});
it("keeps a two-line trend beside its mark in a bar cell", async () => {
  host.style.width = "240px";
  await render(<StatisticGroup label="Stats" arrangement="bar" descriptor={{ columns: 2, items: ["a", "b"].map(id => ({ id, label: "Label", value: "9", trend: { direction: "up", label: "three more than last week", tone: "danger" } })) } as never} />);
  const trend = host.querySelector(".hjm-statistic__trend")!, mark = box(".hjm-statistic__trend-mark", trend);
  const text = document.createRange(); text.selectNodeContents(trend.lastChild!);
  const lines = [...text.getClientRects()];
  expect(lines.length).toBeGreaterThan(1);
  expect(Math.min(...lines.map(line => line.left)) - mark.right).toBeLessThanOrEqual(5);
});
