import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { afterEach, expect, it } from "vitest";
import { THEMES } from "@hjmds/design-contracts/colors";
import { glyph } from "@hjmds/design-contracts/foundations";
import { iconButtonRecipe } from "@hjmds/design-contracts/recipes";
import { Button, IconButton } from "../src/actions.js";
import { ListRow } from "../src/data-display.js";
import { HjmNativeProvider } from "../src/provider.js";
import { useGlyphAppearance, type GlyphAppearance } from "../src/primitives.js";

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
