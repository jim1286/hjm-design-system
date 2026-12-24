import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { afterEach, expect, it } from "vitest";
import { THEMES } from "@hjmds/design-contracts/colors";
import { glyph } from "@hjmds/design-contracts/foundations";
import { iconButtonRecipe } from "@hjmds/design-contracts/recipes";
import { Button, IconButton } from "../src/actions.js";
import { ListRow } from "../src/data-display.js";
import { HjmNativeProvider } from "../src/provider.js";
import { Badge } from "../src/data-display.js";
import { RadioGroup, SegmentedControl } from "../src/inputs.js";
import { Icon, useGlyphAppearance, type GlyphAppearance } from "../src/primitives.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let tree: ReactTestRenderer | undefined;
afterEach(() => { act(() => tree?.unmount()); tree = undefined; });

// Records what a bare glyph adapter (Utilverse's mini-app Lucide icons) would draw with where it is placed.
function Probe({ id, seen }: Readonly<{ id: string; seen: Record<string, GlyphAppearance> }>) {
  seen[id] = useGlyphAppearance();
  return null;
}

it("tells a bare glyph the slot's content colour and edge in dark: primary Button, IconButton, ListRow and outside", () => {
  const seen: Record<string, GlyphAppearance> = {};
  act(() => {
    tree = create(
      <HjmNativeProvider theme="dark">
        <Probe id="outside" seen={seen} />
        <Button tone="primary" leading={<Probe id="primaryLeading" seen={seen} />}>Save</Button>
        <Button tone="dangerSecondary" size="large" trailing={<Probe id="dangerTrailing" seen={seen} />}>Delete</Button>
        <IconButton label="Swap" tone="ghost"><Probe id="ghostIcon" seen={seen} /></IconButton>
        <IconButton label="Add" tone="primary" size="small"><Probe id="primaryIcon" seen={seen} /></IconButton>
        <ListRow title="Row" leading={<Probe id="rowLeading" seen={seen} />} />
      </HjmNativeProvider>,
    );
  });
  const dark = THEMES.dark;
  expect(seen.outside).toEqual({ color: dark.text, size: glyph.md });
  expect(seen.primaryLeading).toEqual({ color: dark.onPrimary, size: glyph.sm });
  expect(seen.dangerTrailing).toEqual({ color: dark.danger, size: glyph.md });
  expect(seen.ghostIcon).toEqual({ color: dark.textMuted, size: glyph[iconButtonRecipe.sizes.medium.glyph] });
  expect(seen.primaryIcon).toEqual({ color: dark.onPrimary, size: glyph[iconButtonRecipe.sizes.small.glyph] });
  expect(seen.rowLeading?.color).toBe(dark.textBody);
});

it("leaves a child that does not read the slot untouched (no colour or size is pushed into it)", () => {
  function Token({ size }: Readonly<{ size?: "sm" | "md" }>) {
    if (size !== undefined && typeof size !== "string") throw new TypeError("numeric size injected");
    return null;
  }
  expect(() => act(() => {
    tree = create(<HjmNativeProvider theme="dark"><IconButton label="Home" tone="secondary"><Token /></IconButton></HjmNativeProvider>);
  })).not.toThrow();
  expect(tree!.root.findByType(Token).props).toEqual({});
});

it("gives a toneless Icon the control's content colour, keeps a stated tone and leaves ListRow alone", () => {
  const seen: Record<string, string> = {};
  const icon = (id: string, tone?: "danger") => <Icon descriptor={{ name: "add", ...(tone ? { tone } : {}) }}
    renderGlyph={({ color }) => { seen[id] = color; return null; }} />;
  act(() => {
    tree = create(
      <HjmNativeProvider theme="light">
        <Button tone="primary" leading={icon("button")}>Save</Button>
        <IconButton label="Add" tone="primary">{icon("iconButton")}</IconButton>
        <IconButton label="Drop" tone="primary">{icon("stated", "danger")}</IconButton>
        <Badge label="Done" tone="success" leading={({ color }) => { seen.badgeInk = color; return icon("badge"); }} />
        <ListRow title="Row" leading={icon("row")} />
      </HjmNativeProvider>,
    );
  });
  const light = THEMES.light;
  expect(seen).toMatchObject({ button: light.onPrimary, iconButton: light.onPrimary, stated: light.danger, row: light.textMuted });
  expect(seen.badge).toBe(seen.badgeInk);
});

it("draws a bare leading glyph in the chosen option's label colour where the brand fills it", () => {
  const seen: Record<string, GlyphAppearance> = {}, ink: Record<string, string> = {};
  const pair = (id: string) => <><Probe id={id} seen={seen} /><Icon descriptor={{ name: "add" }} renderGlyph={({ color }) => { ink[id] = color; return null; }} /></>;
  act(() => {
    tree = create(
      <HjmNativeProvider theme="light">
        <SegmentedControl label="View" value="a" items={[{ value: "a", label: "A", leading: pair("segment") }, { value: "b", label: "B", leading: pair("idleSegment") }]} />
        <RadioGroup label="Size" value="a" presentation="chips" selectionTone="brand" items={[{ value: "a", label: "A", leading: pair("chip") }, { value: "b", label: "B", leading: pair("idleChip") }]} />
      </HjmNativeProvider>,
    );
  });
  const light = THEMES.light;
  expect(seen.segment).toEqual({ color: light.onPrimary, size: glyph.sm });
  expect(ink).toMatchObject({ segment: light.onPrimary, chip: light.onPrimary, idleChip: light.textMuted });
  expect(ink.idleSegment).toBe(seen.idleSegment?.color);
  expect(seen.chip).toEqual({ color: light.onPrimary, size: glyph.md });
  expect(seen.idleChip).toEqual({ color: light.text, size: glyph.md });
});
