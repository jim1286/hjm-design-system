import { gzipSync } from "node:zlib";
import {
  mkdtemp,
  readFile,
  rm,
  stat,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { performance } from "node:perf_hooks";

const require = createRequire(import.meta.url);
const { runBuild } = require("metro");
const metroConfig = require("../metro.config.cjs");

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const packageRoot = path.resolve(scriptDirectory, "..");
const entryFile = path.join(packageRoot, "test/metro-entry/index.js");
const packageJson = JSON.parse(
  await readFile(path.join(packageRoot, "package.json"), "utf8"),
);

// This is minified production JavaScript before Hermes bytecode compilation.
// Budgets include React Native itself so the fixture catches resolver/runtime drift.
// Historical measurements are informational; size alone must not block a valid bundle.
const budget = Object.freeze({
  rawBytes: 1_660_000,
  gzipBytes: 410_000,
});

function getNativeRuntimeTarget(definition) {
  if (typeof definition === "string") return definition;
  if (definition === null || typeof definition !== "object") return undefined;
  if (typeof definition["react-native"] === "string") return definition["react-native"];
  if (typeof definition.import === "string") return definition.import;
  if (typeof definition.default === "string") return definition.default;
  return undefined;
}

const executableFamilyExports = Object.entries(packageJson.exports)
  .map(([exportPath, definition]) => [exportPath, getNativeRuntimeTarget(definition)])
  .filter(
    ([exportPath, target]) =>
      // Blobatar, QR, motion and gesture effects (2026-10-14) use the complete Expo showcase export; this baseline must
      // resolve without their optional peers. react-native-svg and lucide-react-native are required peers since Lucide
      // became the only icon source (user instruction 2026-11-05), so SVG-only families (design-profile, effect-surface,
      // chart, icon-svg, media-transport, toggle-feedback, authoring-tools, data-workflows) belong to the baseline.
      // ./qr-code also needs qrcode-generator; ./sheet-panel requires Gesture Handler, Reanimated and Worklets, like ./sheet-gesture.
      // ./overlay-region needs react-native-teleport (contained overlays, 2026-12-08). ./swipe-deck needs Gesture Handler,
      // Reanimated and Worklets like ./sheet-panel (HJM extension design §1-2, 2026-12-08). ./launch-scene needs Reanimated and Worklets (2026-12-23), and so does ./scripted-scene (2027-01-01).
      // The *-core entries need Gesture Handler only (2026-12-25), and so do ./swipe-area, ./drawing-pad, ./cell-trace,
      // ./piece-board, ./pattern-board, ./scratch-reveal and ./touch-picker, whose touch has to beat a scroll view's (internal/owned-touch.tsx,
      // internal/owned-touches.tsx).
      exportPath !== "." && exportPath !== "./toast-liquid" && !(["./avatar-blobatar", "./avatar-blobatar-motion", "./sortable", "./swipe-actions", "./swipe-actions-core", "./swipe-deck-core", "./sortable-core", "./image-viewer-core", "./swipe-area", "./drawing-pad", "./cell-trace", "./piece-board", "./pattern-board", "./scratch-reveal", "./touch-picker", "./carousel-motion", "./celebration", "./screen-transition", "./qr-code", "./barcode", "./node-diagram", "./scene-backdrop", "./scene-backdrop-core", "./flap-text", "./thinking-orb", "./image-viewer", "./keyboard-controller", "./sheet-gesture", "./sheet-panel", "./swipe-deck", "./launch-scene", "./scripted-scene", "./context-menu-native", "./overlay-region"].includes(exportPath)) && typeof target === "string" && target.endsWith(".js"),
  );

const requiredRendererSources = executableFamilyExports.map(([, target]) =>
  `packages/react-native/${target.replace(/^\.\//u, "")}`,
);

const forbiddenSourcePatterns = [
  { label: "optional effect runtime", pattern: /(?:@shopify[\/]react-native-skia|react-native-reanimated|react-native-worklets|qrcode-generator)/u },
  { label: "Expo", pattern: /(?:^|\/)node_modules\/expo(?:\/|$)/u },
  { label: "react-dom", pattern: /(?:^|\/)node_modules\/react-dom(?:\/|$)/u },
  {
    label: "@hjmds/react",
    pattern: /(?:^|\/)(?:packages\/react|node_modules\/@hjmds\/react)(?:\/|$)/u,
  },
];

function normalizeSource(source) {
  return source.replaceAll("\\", "/");
}

function formatBytes(bytes) {
  return `${(bytes / 1024).toFixed(1)} KiB`;
}

function formatHeadroom(measured, limit) {
  return `${((limit / measured - 1) * 100).toFixed(1)}%`;
}

function fail(message) {
  throw new Error(`Metro bundle check failed: ${message}`);
}

const outputDirectory = await mkdtemp(path.join(tmpdir(), "hjm-rn-metro-"));
const bundleFile = path.join(outputDirectory, "index.android.bundle");
const sourceMapFile = `${bundleFile}.map`;
const startedAt = performance.now();

try {
  const entrySource = await readFile(entryFile, "utf8");
  const directPackageImports = new Set(
    [...entrySource.matchAll(/\bfrom\s+["'](@hjmds\/react-native(?:\/[^"']+)?)['"]/gu)].map(
      (match) => match[1],
    ),
  );
  if (directPackageImports.has(packageJson.name)) {
    fail("the fixture imports the root renderer barrel");
  }
  for (const [exportPath] of executableFamilyExports) {
    const specifier = `${packageJson.name}${exportPath.slice(1)}`;
    if (!directPackageImports.has(specifier)) {
      fail(`fixture does not directly import public executable family: ${specifier}`);
    }
  }

  await runBuild(metroConfig, {
    assets: false,
    bundleOut: bundleFile,
    dev: false,
    entry: entryFile,
    minify: true,
    platform: "android",
    sourceMap: true,
    sourceMapOut: sourceMapFile,
    sourceMapUrl: path.basename(sourceMapFile),
  });

  const [bundle, mapText, bundleStats] = await Promise.all([
    readFile(bundleFile),
    readFile(sourceMapFile, "utf8"),
    stat(bundleFile),
  ]);
  const sourceMap = JSON.parse(mapText);
  // Metro 0.87 emits an indexed map; inspect every section as well as flat maps.
  function collectSources(map) {
    if (Array.isArray(map.sources)) return map.sources;
    if (Array.isArray(map.sections)) return map.sections.flatMap(section => collectSources(section.map));
    fail("source map does not expose its module graph");
  }
  const sources = collectSources(sourceMap).map(normalizeSource);

  for (const requiredSource of requiredRendererSources) {
    if (!sources.some((source) => source.endsWith(requiredSource))) {
      fail(`granular renderer source was not bundled: ${requiredSource}`);
    }
  }
  if (sources.some((source) => source.endsWith("packages/react-native/dist/index.js"))) {
    fail("the root renderer barrel entered a granular-import fixture");
  }
  for (const { label, pattern } of forbiddenSourcePatterns) {
    const contaminatedSource = sources.find((source) => pattern.test(source));
    if (contaminatedSource) fail(`${label} contamination: ${contaminatedSource}`);
  }

  const rawBytes = bundleStats.size;
  const gzipBytes = gzipSync(bundle, { level: 9 }).byteLength;
  // Oct 12 owner request: retain measurements, remove raw/gzip hard caps.

  const elapsedSeconds = (performance.now() - startedAt) / 1000;
  console.log(
    [
      "Metro Android production bundle OK",
      `families=${executableFamilyExports.length}`,
      `modules=${sources.length}`,
      `raw=${formatBytes(rawBytes)}/${formatBytes(budget.rawBytes)}`,
      `gzip=${formatBytes(gzipBytes)}/${formatBytes(budget.gzipBytes)}`,
      `headroom=${formatHeadroom(rawBytes, budget.rawBytes)} raw/` +
        `${formatHeadroom(gzipBytes, budget.gzipBytes)} gzip`,
      `preHermes=true`,
      `time=${elapsedSeconds.toFixed(2)}s`,
    ].join(" | "),
  );
} finally {
  await rm(outputDirectory, { recursive: true, force: true });
}
