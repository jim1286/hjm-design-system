import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { buildEmbeddabilityManifest } from "./embeddability-manifest.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
// TypeScript already belongs to both renderers. Resolve their tool rather than
// introducing an orchestrator dependency/lockfile change just for this projection.
const require = createRequire(path.join(root, "packages/react/package.json"));
const ts = require("typescript");
// 2026-10-18: family membership (canonical rows, companions, optional extensions) comes from the catalog rows
// (catalog.ts `companions`/`extensions`) instead of maps kept only in this script, so registering a component
// no longer repeats its public names here. The built catalog is the input; run `pnpm --filter @hjmds/design-contracts build` first.
const { componentDefinitions } = await import(pathToFileURL(path.join(root, "packages/design-contracts/dist/component-definitions.js")).href);
const canonical = new Set(componentDefinitions.map((definition) => definition.name));
const companions = {};
const extensions = {};
for (const definition of componentDefinitions) {
  for (const symbol of definition.companions) companions[symbol] = definition.name;
  for (const symbol of definition.extensions) extensions[symbol] = definition.name;
}
// These APIs solve supplemental host/interaction problems rather than another
// canonical row. A null family is explicit; never silently grow the frozen catalog.
const supplemental = new Set([
  "Rating", "ImageComparison",
  // 2026-10-23: a settings choice row composed from ListRow, Sheet and RadioGroup; it owns its own story and guide.
  "ChoiceRow",
  // 2026-10-26: link sharing composed from Sheet, ImageChoiceGroup, SearchField and IconButton (BurnTok share sheet
  // generalized); no new state axis on Sheet, so it owns its own story and guide like ChoiceRow.
  "ShareSheet",
  // Controlled collection compositions reuse FieldGroup, ActionSession and DataTable; no new canonical rows.
  "ChatRoomInvite", "ChatRoomDetails", "ChatRoomProfile", "ChatRoomMembers", "ChatRoomCreate", "ChatRoomActions",
  "StreamingAnswer", "ExpandableSearch", "ReplyMessage", "ReplyComposer", "ToggleFeedbackButton",
  "TransferTask", "BezierEditor", "ShortcutRecorder", "FollowProfileCard", "EventAttendanceCard",
  "MediaTransport",
  "SplitAction", "AccountSwitcher", "PasswordRulesField", "PricingChoice",
  "ImportFieldMapping", "ConversionFunnel", "CohortRetentionTable", "CorrelationMatrix", "TargetSummary", "HistogramExplorer",
  "InlineEdit", "RepeatableFieldGroup", "SelectionActionBar", "FilterRecovery", "TableColumnSettings",
  "CodeBlock", "ActivityHeatmap",
  // 2026-10-17 screen compositions registered: the 22 screen compositions (ScreenLayout, SettingsScreen, ChatScreen, …) are canonical
  // rows now (catalog.ts). The remaining names here are screen helpers without a contract of their own.
  "ConversationRow", "ConversationListScreen", "SavedItemsScreen", "FollowListScreen",
  "OverviewScreen",
  // 2026-10-16: the context lets ScreenLayout/Sheet skip duplicate keyboard padding inside KeyboardAvoiding.
  // KeyboardAvoidanceContext is a companion of KeyboardAvoiding with no UI semantics of its own (stays supplemental).
  // 2026-12-08: NestedKeyboardOwnersContext is the same kind of host plumbing: an OverlayRegion claims the keyboard
  // through it so the avoiding layout around the region stays put. A host that measures with useKeyboardAvoidanceHost
  // provides it, so it stays public on ./keyboard beside KeyboardAvoidanceContext, with no UI of its own.
  "KeyboardAvoiding", "KeyboardAvoidanceContext", "NestedKeyboardOwnersContext", "KeyboardMotionProvider", "KeyboardDock", "KeyboardFormScrollView",
  "SortableCollection", "SwipeActions", "ContentTransition", "TextTransition", "Celebration",
  "SharedTransitionScreen", "SharedTransitionElement", "EffectSurface", "ProgressiveBlur",
  // 2026-10-10: disclosure trigger for the panel Toast (composition activity-status). Not a Chip variant
  // (Chip carries selection roles; this carries expanded state) and not part of Toast's queue, so it keeps
  // its own usage unit instead of growing the frozen catalog.
  "ActivityChip",
  // 2026-12-07 Utilverse absorption, Beta: compositions of Avatar/Text/Pressable (IdentityLink), equal action tiles
  // (QuickActions) and a repository head (ItemSummary) with their own usage guides; the frozen catalog has no Beta
  // rows, so they stay supplemental until a stable promotion. EntryFocusBoundary is a focus-policy host with no UI.
  "IdentityLink", "QuickActions", "ItemSummary", "EntryFocusBoundary",
  // 2026-12-08 HJM extension design (Utilverse mini-app parts), Beta, own subpaths: CellGrid (fixed-column pressable
  // board/keypad; Grid follows window classes and has no press or per-cell accessibility). Same Beta registration as
  // QuickActions until a stable promotion. FlipCard (pressed two-face card; the Card + ContentTransition composition stays
  // for button-driven information cards). TimerDisplay (shows a stored countdown/stopwatch snapshot; Progress is a 0–100
  // progressbar, DurationField an input). SwipeDeck (sorts a card stack by sliding; Carousel pages without choosing,
  // SwipeActions reveals row actions).
  "CellGrid", "FlipCard", "TimerDisplay", "SwipeDeck",
  // Same design §3-2-3/4: EnterStagger (sections entering once in order) and IconTransition (glyph swap) live beside
  // ContentTransition/TextTransition in ./content-transition and are supplemental like them.
  "EnterStagger", "IconTransition",
  // 2027-01-01, Beta, own subpath: LikeButton (an icon-only red heart; ToggleFeedbackButton carries words, a count and
  // request recovery, and brings AnimatedStatistic with it).
  "LikeButton",
  // 2026-12-13 Utilverse round 17: RevealText (a drawn result flickering through candidates, then landing) joins them in
  // ./content-transition, supplemental and Beta the same way.
  "RevealText",
  // 2026-12-22 Utilverse parts loop, Beta, own subpaths: SpinWheel (named slices turning to a drawn result; RevealText
  // flickers a text), SwipeArea (a board moved by swiping; CellGrid presses cells, SwipeDeck sorts cards), DrawingPad and
  // DrawingView (a pad inside a form that keeps its strokes as a string; DrawingEditor is a full screen exporting a photo).
  "SpinWheel", "SwipeArea", "DrawingPad", "DrawingView",
  // 2026-12-25 Utilverse parts, Native Beta, own subpath: CellTrace (a finger runs over the cells of a board and the product
  // gets the path; CellGrid presses one cell and needs no gesture peer, SwipeArea reports only a direction).
  "CellTrace",
  // 2026-12-25 Utilverse parts, Native Beta, own subpath: PieceBoard (pieces covering several cells dragged between a board
  // and its tray; CellGrid presses cells, SwipeArea moves the whole board, SortableCollection has an order and no places).
  "PieceBoard",
  // 2026-12-30 Utilverse parts, Native Beta, own subpath: ScratchReveal (a cover rubbed off with a finger; FlipCard turns on a
  // press and DrawingPad keeps what was drawn).
  "ScratchReveal",
  // 2026-12-30 Utilverse parts, Native Beta, own subpath: TouchPicker (people put a finger each on one pad and one is picked;
  // SpinWheel picks from a list of names, and every other touch part follows one finger).
  "TouchPicker",
  // 2026-12-30 Utilverse parts, Native Beta, own subpath: PatternBoard (a pattern of up to 1,600 coloured cells as one picture
  // and one painted window; CellGrid and CellTrace stop at 100 cells, each a View of its own).
  "PatternBoard",
  // 2026-12-31 Utilverse parts, Native Beta, own subpath: NodeDiagram (names in boxes joined by lines and placed by the
  // component; Tree is an indented list, JourneyProgress one line).
  "NodeDiagram",
  // 2026-12-31 Utilverse parts, Native Beta, own subpath: SceneBackdrop (rain, snow, stars… behind content, chosen by name;
  // EffectSurface is a still glow).
  "SceneBackdrop",
  // 2027-01-01 Unairplane, Beta, own subpath: FlapText (a split-flap board for a time, a score or a code; AnimatedStatistic
  // rolls a number written as text). SceneBackdropCore is SceneBackdrop for a product's own scene, without Skia.
  "FlapText", "SceneBackdropCore",
  // 2026-12-31 Utilverse parts, Native Beta, own subpath: Handwriting (what a person wrote, in a 3.2 MB face only its users
  // carry; Text is the interface).
  "Handwriting",
  // 2026-12-31 Utilverse parts, Native Beta, own subpaths: Barcode (bars a till scans; QRCode is for a phone camera),
  // RulerPicker (one value slid under a needle; Slider is approximate), MarqueeText (a long line that passes).
  "Barcode",
  "MarqueeText",
  "RulerPicker",
  // 2026-12-23 redesign, Beta, own subpaths: ProportionBar (one total split into parts; Progress is one value, BarChart has
  // axes), JourneyProgress (a traveller on a line, guessed or observed), RefreshingContent, and the compositions SheetSteps,
  // CompletionScreen and ListMotion/ListMotionRow (SortableCollection owns dragging).
  "ProportionBar", "JourneyProgress", "RefreshingContent", "SheetSteps", "CompletionScreen", "ListMotion", "ListMotionRow",
  // 2026-12-30, Beta, own subpath: RangeBar (one row's low to high on a scale several rows share; ProportionBar divides one
  // total, Progress fills from zero, BarChart owns its axes and rows).
  "RangeBar",
  // 2026-12-23 LaunchScene, Native Beta, own subpath: the shell every app's launch animation shares (clock, touch to skip,
  // leaving, reduced motion). It draws only its ground; the scene is the app's brand.
  "LaunchScene",
  // 2027-01-01, Beta, own subpaths: ScriptedScene (a product's moment played once: clock, cues, skip, leaving) and PaperPiece
  // (the outline of a ticket, stamp or receipt). Both draw nothing of the product's.
  "ScriptedScene", "PaperPiece",
  // 2026-12-23, Native, own subpath: tells overlays which screen declares them, so one left behind by a navigation closes.
  // Host plumbing like EntryFocusBoundary, with no UI.
  "OverlayScopeProvider",
  // 2026-12-26, Native, own subpaths: the same parts drawn without Reanimated and Worklets, for a host that runs untrusted
  // code in a runtime of its own. Another renderer of an existing part, not another part, so each is documented in its guide.
  "SwipeActionsCore", "SwipeDeckCore", "SortableCollectionCore", "ImageViewerCore",
]);
const kebab = (name) => name.replace(/([a-z0-9])([A-Z])/g, "$1-$2").replace(/([A-Z])([A-Z][a-z])/g, "$1-$2").toLowerCase();
// A part of a supplemental component, documented in that component's own guide.
const supplementalParts = {
  ListMotionRow: "ListMotion", SwipeActionsCore: "SwipeActions", SwipeDeckCore: "SwipeDeck", SortableCollectionCore: "SortableCollection",
  ImageViewerCore: "Image", SceneBackdropCore: "SceneBackdrop",
};
const files = ["react", "react-native"].flatMap(pkg => {
  const sourceRoot = path.join(root, "packages", pkg, "src");
  return fs.readdirSync(sourceRoot, { recursive: true }).filter(file => /\.tsx?$/.test(file)).map(file => path.join(sourceRoot, file));
});
const program = ts.createProgram(files, {
  target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.NodeNext,
  moduleResolution: ts.ModuleResolutionKind.NodeNext, jsx: ts.JsxEmit.ReactJSX, skipLibCheck: true,
});
const checker = program.getTypeChecker();
const packages = {};
const generatedEntries = {};
for (const pkg of ["react", "react-native"]) {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, "packages", pkg, "package.json"), "utf8"));
  const publicValues = new Map();
  const entryOrder = [];
  const entrySize = new Map();
  for (const [entry, config] of Object.entries(manifest.exports)) {
    const target = typeof config === "string" ? config : config.import ?? config.default;
    if (!target?.endsWith(".js")) continue;
    const base = path.join(root, "packages", pkg, "src", path.basename(target, ".js"));
    const source = program.getSourceFile(`${base}.ts`) ?? program.getSourceFile(`${base}.tsx`);
    if (!source) throw new Error(`Public entry has no source: ${manifest.name}${entry}`);
    entryOrder.push(entry);
    const module = checker.getSymbolAtLocation(source);
    let count = 0;
    for (const symbol of checker.getExportsOfModule(module)) {
      if (!/^[A-Z]/.test(symbol.name)) continue;
      const resolved = symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol;
      if (!(resolved.flags & ts.SymbolFlags.Value)) continue;
      const declaration = resolved.valueDeclaration ?? resolved.declarations?.[0];
      if (!declaration) throw new Error(`Unresolved public component: ${symbol.name}`);
      const origin = path.relative(root, declaration.getSourceFile().fileName);
      const existing = publicValues.get(symbol.name);
      if (existing && existing.source !== origin) throw new Error(`Conflicting public definitions: ${symbol.name}`);
      const row = existing ?? { name: symbol.name, source: origin, entries: [] };
      row.entries.push(entry);
      publicValues.set(symbol.name, row);
      count += 1;
    }
    entrySize.set(entry, count);
  }
  // Canonical granular entry for evidence claims: the entry named after the symbol's kebab id, else the largest
  // family entry (./actions over ./bottom-cta, ./navigation over ./top-bar), else package.json order. The root
  // entry re-exports everything and is never a claim subpath.
  const rank = (name) => (entry) => [entry === `./${kebab(name)}` ? 0 : 1, -(entrySize.get(entry) ?? 0), entryOrder.indexOf(entry)];
  const compare = (name) => (a, b) => { const ra = rank(name)(a), rb = rank(name)(b); for (let index = 0; index < ra.length; index += 1) if (ra[index] !== rb[index]) return ra[index] - rb[index]; return 0; };
  packages[manifest.name] = [...publicValues.values()].sort((a, b) => a.name.localeCompare(b.name, "en")).map(row => {
    const provider = row.name === "HjmProvider" || row.name === "HjmNativeProvider";
    const family = provider ? "DesignSystemProvider" : canonical.has(row.name) ? row.name : companions[row.name] ?? extensions[row.name] ?? null;
    if (family && !canonical.has(family)) throw new Error(`Unknown canonical family: ${row.name} -> ${family}`);
    if (!family && !supplemental.has(row.name)) throw new Error(`Unclassified public component: ${row.name}`);
    return { ...row, entries: row.entries.sort(), canonicalComponent: family, ...(supplementalParts[row.name] ? { partOf: supplementalParts[row.name] } : {}),
      role: provider || canonical.has(row.name) ? "canonical" : companions[row.name] ? "companion-or-alternative" : extensions[row.name] ? "optional-extension" : "supplemental" };
  });
  generatedEntries[pkg] = Object.fromEntries(packages[manifest.name].map(row => [row.name, row.entries.filter(entry => entry !== ".").sort(compare(row.name))]));
}
const json = JSON.stringify({ schemaVersion: 1, packages }, null, 2) + "\n";
let markdown = "# HJM 공개 컴포넌트와 카탈로그 대응표\n\n카탈로그는 의미 계약, package exports는 실제 사용 가능한 API다. 2026-10-01 중복 조사에서 TextField와 Table 등 공개 이름이 카탈로그 밖이라 전체 범위를 놓칠 수 있음을 확인해 이 대응표를 추가했다. source와 manifest에서 생성하며 새로운 미분류 공개 이름은 검사에서 실패한다. 표의 역할은 stable 성숙도나 기기 검증을 뜻하지 않는다. 2026-10-18부터 companion·extension 분류는 catalog 행의 `companions`·`extensions`에서 읽는다.\n\n";
for (const [pkg, rows] of Object.entries(packages)) {
  markdown += `## ${pkg}\n\n고유 공개 컴포넌트 및 provider 이름 ${rows.length}개. 재노출된 이름은 한 번만 센다.\n\n| 공개 API | 계약 | 역할 | import 경로 |\n| --- | --- | --- | --- |\n`;
  for (const row of rows) markdown += `| ${row.name} | ${row.canonicalComponent ?? "별도 보조 기능"} | ${row.role} | ${row.entries.map(entry => entry === "." ? "root" : entry).join(", ")} |\n`;
  markdown += "\n";
}
markdown = markdown.trimEnd() + "\n";
// Per-renderer generated module: evidence.ts derives each claim's subpath and export names from it, so the
// export map is scanned once here instead of being retyped per component (2026-10-18 registration input).
const generatedModule = (pkg) => `// Generated by scripts/sync-public-component-map.mjs --write. Do not edit by hand.
// Public value exports per symbol, canonical granular entry first (the root entry is omitted).
export const publicExportEntries = ${JSON.stringify(generatedEntries[pkg], null, 2).replace(/^(\s+)"([A-Za-z0-9_]+)":/gm, '$1$2:')} as const satisfies Readonly<Record<string, readonly \`./\${string}\`[]>>;
`;
// 2026-12-08: the same export scan feeds the native embeddability manifest (scripts/embeddability-manifest.mjs), shipped
// as @hjmds/react-native/embeddability.json so embedding hosts read HJM's facts instead of hand-copied lists.
const nativeDirectory = path.join(root, "packages/react-native");
const embeddability = buildEmbeddabilityManifest({
  ts, program, packageDirectory: nativeDirectory,
  manifest: JSON.parse(fs.readFileSync(path.join(nativeDirectory, "package.json"), "utf8")),
});
let drift = false;
const outputs = [
  ["docs/generated/public-component-map.json", json],
  ["docs/generated/public-component-map.md", markdown],
  ["packages/react/src/public-exports.generated.ts", generatedModule("react")],
  ["packages/react-native/src/public-exports.generated.ts", generatedModule("react-native")],
  ["packages/react-native/docs/generated/embeddability.json", JSON.stringify(embeddability, null, 2) + "\n"],
];
for (const [file, content] of outputs) {
  const absolute = path.join(root, file);
  if (process.argv.includes("--write")) { fs.mkdirSync(path.dirname(absolute), { recursive: true }); fs.writeFileSync(absolute, content); }
  else if (!fs.existsSync(absolute) || fs.readFileSync(absolute, "utf8") !== content) { process.stderr.write(`Public component map drift: ${file}\n`); drift = true; }
}
if (drift) process.exitCode = 1;
else process.stdout.write(`Public component map ready: ${Object.values(packages).reduce((sum, rows) => sum + rows.length, 0)} platform API names\n`);
