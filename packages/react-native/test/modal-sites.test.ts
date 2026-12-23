// Where the RN renderer presents a window (CONTAINED_OVERLAY_DESIGN §2-4/§5, 2026-12-08). Inside an OverlayRegion every
// overlay is meant to stay in the region; a new component that draws a window directly would silently escape it. When
// this fails, decide: present through OverlayPresenter (contained), or add the site here as window-only and say why in
// overlay-stack.md ("담긴 표시"). Since 2026-12-23 one component draws the Modal, and every window asks useOverlayGate
// whether its screen is in front: one that did not would also break the order in which nested windows go.
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";

const sourceRoot = join(dirname(fileURLToPath(import.meta.url)), "../src");

/** File → the component that owns its one `WindowModal`. */
const allowedSites: Readonly<Record<string, string>> = {
  // The presenter itself: the window it renders when there is no region.
  "internal/overlay-containment.tsx": "OverlayPresenter",
  // Window-only for now (§2-4, D5): mini-apps cannot reach them, and ImmersiveOverlay's contract hides the status bar.
  "overlays.tsx": "ImmersiveOverlay",
  "context-menu.tsx": "ContextMenu",
  "internal/message-reactions.tsx": "MessageReactions",
  "internal/circular-photo-cropper.tsx": "CircularPhotoCropper",
};
/** Presents outside React Native's Modal, above every screen all the same (gorhom's portal). */
const otherWindows = ["sheet-gesture.tsx"];

function sourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.tsx?$/.test(entry.name) ? [path] : [];
  });
}

const reactNativeImports = /import\s*\{([^}]*)\}\s*from\s*["']react-native["']/g;
const importsModal = (source: string) =>
  [...source.matchAll(reactNativeImports)].some(([, names]) =>
    names!.split(",").some((name) => /^\s*Modal(\s+as\s+\w+)?\s*$/.test(name)));
const modalElements = (source: string) => source.match(/<Modal[\s>/]|createElement\(\s*Modal\b/g)?.length ?? 0;

const windowElements = (source: string) => source.match(/<WindowModal[\s>/]|createElement\(\s*WindowModal\b/g)?.length ?? 0;
const sources = () => sourceFiles(sourceRoot).map((file) => [relative(sourceRoot, file), readFileSync(file, "utf8")] as const);

it("draws React Native's Modal in WindowModal only", () => {
  const sites = Object.fromEntries(sources().flatMap(([file, source]) =>
    importsModal(source) || modalElements(source) > 0 ? [[file, modalElements(source)]] : []));
  expect(sites).toEqual({ "internal/overlay-containment.tsx": 1 });
});

it("presents a window only from the presenter and the window-only list", () => {
  const sites = Object.fromEntries(sources().flatMap(([file, source]) =>
    windowElements(source) > 0 ? [[file, windowElements(source)]] : []));
  expect(sites).toEqual(Object.fromEntries(Object.keys(allowedSites).map((file) => [file, 1])));
});

it("asks the overlay gate in every file that presents one", () => {
  const presenting = sources().filter(([file, source]) => file !== "internal/overlay-containment.tsx"
    && (windowElements(source) > 0 || /<OverlayPresenter[\s>]/.test(source) || otherWindows.includes(file)));
  expect(presenting.length).toBeGreaterThan(otherWindows.length);
  for (const [file, source] of presenting) {
    const presented = windowElements(source) + (source.match(/<OverlayPresenter[\s>]/g)?.length ?? 0);
    const gates = source.match(/= useOverlayGate\(/g)?.length ?? 0;
    expect(gates, file).toBeGreaterThanOrEqual(Math.max(1, presented));
  }
});

it("gives the content of every window a ground of its own", () => {
  for (const file of Object.keys(allowedSites)) expect(readFileSync(join(sourceRoot, file), "utf8"), file).toMatch(/<OverlayGround[\s>]/);
});

it("keeps the one WindowModal in overlays.tsx inside ImmersiveOverlay", () => {
  const source = readFileSync(join(sourceRoot, "overlays.tsx"), "utf8");
  const start = source.indexOf("export function ImmersiveOverlay(");
  const next = source.indexOf("\nexport function ", start + 1);
  const modal = source.search(/<WindowModal[\s>/]/);
  expect(start).toBeGreaterThan(-1);
  expect(modal).toBeGreaterThan(start);
  expect(next === -1 || modal < next).toBe(true);
});
