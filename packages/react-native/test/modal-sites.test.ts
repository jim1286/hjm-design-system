// Where the RN renderer still presents a window-level Modal (CONTAINED_OVERLAY_DESIGN §2-4/§5, 2026-12-08). Inside an
// OverlayRegion every overlay is meant to stay in the region; a new component that draws a Modal directly would
// silently escape it. When this fails, decide: present through OverlayPresenter (contained), or add the site here as
// window-only and say why in overlay-stack.md ("담긴 표시").
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";

const sourceRoot = join(dirname(fileURLToPath(import.meta.url)), "../src");

/** File → the component that owns its one Modal. */
const allowedSites: Readonly<Record<string, string>> = {
  // The presenter itself: the Modal it renders when there is no region.
  "internal/overlay-containment.tsx": "OverlayPresenter",
  // Window-only for now (§2-4, D5): mini-apps cannot reach them, and ImmersiveOverlay's contract hides the status bar.
  "overlays.tsx": "ImmersiveOverlay",
  "context-menu.tsx": "ContextMenu",
  "internal/message-reactions.tsx": "MessageReactions",
  "internal/circular-photo-cropper.tsx": "CircularPhotoCropper",
};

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

it("presents a window-level Modal only from the presenter and the window-only list", () => {
  const sites = Object.fromEntries(sourceFiles(sourceRoot).flatMap((file) => {
    const source = readFileSync(file, "utf8");
    return importsModal(source) || modalElements(source) > 0
      ? [[relative(sourceRoot, file), modalElements(source)]]
      : [];
  }));
  expect(sites).toEqual(Object.fromEntries(Object.keys(allowedSites).map((file) => [file, 1])));
});

it("gives the content of every Modal a ground of its own", () => {
  for (const file of Object.keys(allowedSites)) expect(readFileSync(join(sourceRoot, file), "utf8"), file).toMatch(/<OverlayGround[\s>]/);
});

it("keeps the one Modal in overlays.tsx inside ImmersiveOverlay", () => {
  const source = readFileSync(join(sourceRoot, "overlays.tsx"), "utf8");
  const start = source.indexOf("export function ImmersiveOverlay(");
  const next = source.indexOf("\nexport function ", start + 1);
  const modal = source.search(/<Modal[\s>/]/);
  expect(start).toBeGreaterThan(-1);
  expect(modal).toBeGreaterThan(start);
  expect(next === -1 || modal < next).toBe(true);
});
