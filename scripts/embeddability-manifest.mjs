// Embeddability manifest for @hjmds/react-native (2026-12-08). A host that runs someone else's UI inside part of its
// window (Utilverse mini-apps inside OverlayRegion) has to know, per public export, whether it opens a window-level
// surface, which optional native peers its subpath makes Metro load, whether it turns a caller string into a request,
// and whether it hands out a native ref. Utilverse kept those facts as hand-written lists that drifted from HJM; this
// module derives them from the source with the TypeScript checker so a new export is classified by what it does.
//
// Everything here is derived. Rules, not per-component lists, decide the classification:
// - presentation: the export's declaration is walked through every top-level HJM declaration it references. Reaching
//   OverlayPresenter (internal/overlay-containment.tsx) is `contained`; reaching a window marker below (RN Modal, the
//   system share sheet or alert, a native menu, a gorhom modal sheet) is `window`, and wins over contained. The walk
//   follows references, not render paths, so it over-approximates: a false `window` is safe for a host, a false
//   `none` is not, and the walk cannot produce one for code it can see.
// - optionalPeers: the static import graph of the subpath's entry (what Metro bundles for any name imported from it),
//   intersected with peerDependenciesMeta optional peers. Type-only imports are erased and do not count.
// - takesAddress: a parameter/prop (or a nested HJM-owned object/array prop) named uri/url/href/src (or *Uri/*Url/
//   *Href/*Src) with a string type, or typed as a React Native image source.
// - handsOutRef: a `ref` prop or `*Ref` prop of a ref type, or a function whose return type carries a ref.

/** Imports that open a surface above the whole window. Keyed by module; `true` = every value of the module. */
const windowMarkers = new Map([
  // Modal is a native window; Share/Alert/ActionSheetIOS are system sheets above the app.
  ["react-native", new Set(["Modal", "Share", "Alert", "ActionSheetIOS"])],
  // Native menus (UIMenu / PopupMenu) are drawn by the OS above the window.
  ["zeego", true],
  ["@react-native-menu/menu", true],
  ["react-native-ios-context-menu", true],
]);
// gorhom's *modal* sheets portal into the provider at the app root; its in-place views (scroll view, text input) do not.
const windowNamePatterns = new Map([["@gorhom/bottom-sheet", /^BottomSheetModal/]]);
const containedPresenter = { file: "internal/overlay-containment.tsx", name: "OverlayPresenter" };
const imageSourceTypes = new Set(["ImageSourcePropType", "ImageURISource", "ImageRequireSource", "ImageSource"]);
const refTypePattern = /\b(?:Ref|RefObject|RefCallback|MutableRefObject|ForwardedRef|LegacyRef|ComponentRef|ElementRef)\b/;

const packageOf = (specifier) => specifier.startsWith("@") ? specifier.split("/").slice(0, 2).join("/") : specifier.split("/")[0];
const isRelative = (specifier) => specifier.startsWith(".");

/**
 * @param {{ ts: typeof import("typescript"), program: import("typescript").Program, packageDirectory: string,
 *   manifest: { name: string, exports: Record<string, unknown>, peerDependencies?: Record<string, string>,
 *   peerDependenciesMeta?: Record<string, { optional?: boolean }> } }} input
 */
export function buildEmbeddabilityManifest({ ts, program, packageDirectory, manifest }) {
  const checker = program.getTypeChecker();
  const path = packageDirectory.replace(/\/$/, "");
  const sourceRoot = `${path}/src/`;
  const inSource = (file) => file.startsWith(sourceRoot) && !file.endsWith(".d.ts");
  const optionalPeers = new Set(Object.entries(manifest.peerDependenciesMeta ?? {}).filter(([, meta]) => meta.optional).map(([peer]) => peer));
  const basePeers = Object.keys(manifest.peerDependencies ?? {}).filter((peer) => !optionalPeers.has(peer)).sort();

  const sourceFileFor = (base) => program.getSourceFile(`${base}.ts`) ?? program.getSourceFile(`${base}.tsx`);
  const resolveRelative = (from, specifier) => {
    const base = `${from.fileName.slice(0, from.fileName.lastIndexOf("/"))}/${specifier}`.replace(/\.js$/, "");
    const normalized = base.split("/").reduce((parts, part) => (part === ".." ? parts.slice(0, -1) : part === "." ? parts : [...parts, part]), []).join("/");
    return sourceFileFor(normalized);
  };

  // --- optional peers: static module graph of an entry ---------------------------------------------------------
  const graphPackages = new Map();
  function packagesOf(file, seen = new Set()) {
    if (seen.has(file.fileName)) return new Set();
    seen.add(file.fileName);
    const found = new Set();
    for (const statement of file.statements) {
      const declaration = ts.isImportDeclaration(statement) || ts.isExportDeclaration(statement) ? statement : null;
      if (!declaration?.moduleSpecifier || !ts.isStringLiteral(declaration.moduleSpecifier)) continue;
      // `import type` / `export type` are erased; `import { type X }` stays as `import {}` under verbatimModuleSyntax.
      if (ts.isImportDeclaration(declaration) ? declaration.importClause?.isTypeOnly : declaration.isTypeOnly) continue;
      const specifier = declaration.moduleSpecifier.text;
      if (!isRelative(specifier)) { found.add(packageOf(specifier)); continue; }
      const target = resolveRelative(file, specifier);
      if (!target) throw new Error(`Embeddability: unresolved import ${specifier} in ${file.fileName}`);
      for (const name of packagesOf(target, seen)) found.add(name);
    }
    return found;
  }
  const entryPeers = (file) => {
    if (!graphPackages.has(file.fileName)) graphPackages.set(file.fileName, [...packagesOf(file)].filter((name) => optionalPeers.has(name)).sort());
    return graphPackages.get(file.fileName);
  };

  // --- presentation: reference walk over top-level declarations -------------------------------------------------
  const topLevel = (node) => {
    let current = node;
    while (current.parent && !ts.isSourceFile(current.parent)) current = current.parent;
    return current;
  };
  const relativeFile = (node) => node.getSourceFile().fileName.slice(sourceRoot.length);
  const isPresenter = (statement) => relativeFile(statement) === containedPresenter.file
    && ts.isFunctionDeclaration(statement) && statement.name?.text === containedPresenter.name;
  const facts = new Map();
  /** Window markers this statement references directly, and the HJM statements it references. */
  function directFacts(statement) {
    if (facts.has(statement)) return facts.get(statement);
    const result = { markers: new Set(), edges: new Set() };
    facts.set(statement, result);
    if (ts.isInterfaceDeclaration(statement) || ts.isTypeAliasDeclaration(statement) || ts.isImportDeclaration(statement)) return result;
    const visit = (node) => {
      // Types never reach the bundle; a `typeof Modal` in a type does not open anything.
      if (ts.isTypeNode(node) && !ts.isExpressionWithTypeArguments(node)) return;
      if (ts.isIdentifier(node)) record(node);
      ts.forEachChild(node, visit);
    };
    const record = (identifier) => {
      const symbol = checker.getSymbolAtLocation(identifier);
      if (!symbol) return;
      if (symbol.flags & ts.SymbolFlags.Alias) {
        const declaration = symbol.declarations?.[0];
        const importDeclaration = declaration && ts.findAncestor(declaration, ts.isImportDeclaration);
        if (importDeclaration && ts.isStringLiteral(importDeclaration.moduleSpecifier) && !isRelative(importDeclaration.moduleSpecifier.text)) {
          const moduleName = packageOf(importDeclaration.moduleSpecifier.text);
          // A namespace import (`ContextMenu.Root`) names its member at the use site.
          const imported = ts.isImportSpecifier(declaration)
            ? (declaration.propertyName ?? declaration.name).text
            : ts.isPropertyAccessExpression(identifier.parent) && identifier.parent.expression === identifier
              ? identifier.parent.name.text
              : "*";
          const marker = windowMarkers.get(moduleName);
          const pattern = windowNamePatterns.get(moduleName);
          if (marker === true || marker?.has(imported) || pattern?.test(imported)) result.markers.add(`${moduleName}:${imported}`);
          return;
        }
      }
      const resolved = symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol;
      for (const declaration of resolved.declarations ?? []) {
        if (!inSource(declaration.getSourceFile().fileName)) continue;
        const target = topLevel(declaration);
        if (target !== statement) result.edges.add(target);
      }
    };
    visit(statement);
    return result;
  }
  function presentationOf(declarations) {
    const via = new Set();
    let contained = false;
    const seen = new Set();
    const stack = declarations.map(topLevel);
    while (stack.length > 0) {
      const statement = stack.pop();
      if (seen.has(statement)) continue;
      seen.add(statement);
      if (isPresenter(statement)) { contained = true; continue; }
      const { markers, edges } = directFacts(statement);
      for (const marker of markers) via.add(`${marker} (${relativeFile(statement)})`);
      stack.push(...edges);
    }
    if (via.size > 0) return { presentation: "window", via: [...via].sort() };
    return { presentation: contained ? "contained" : "none", via: contained ? [containedPresenter.name] : [] };
  }

  // --- takesAddress / handsOutRef: parameter and return types ---------------------------------------------------
  const typeNames = (type) => [type.aliasSymbol?.name, type.getSymbol()?.name].filter(Boolean);
  const isImageSource = (type) => (type.isUnion() ? type.types : [type]).some((member) => typeNames(member).some((name) => imageSourceTypes.has(name)))
    || typeNames(type).some((name) => imageSourceTypes.has(name));
  const hasPlainString = (type) => (type.isUnion() ? type.types : [type]).some((member) => (member.flags & (ts.TypeFlags.String | ts.TypeFlags.TemplateLiteral)) !== 0);
  // Only HJM's own object shapes (and anonymous ones) are opened; React Native and React types are judged by name above.
  const ownedFile = (file) => inSource(file) || file.includes("/design-contracts/");
  const ownedShape = (type) => {
    const declaration = (type.aliasSymbol ?? type.getSymbol())?.declarations?.[0];
    if (!declaration) return true;
    // An instantiated TypeScript utility (Readonly<…>, Partial<…>, Pick<…>, Omit<…>) keeps the lib's alias even under an
    // HJM alias: `type ComparisonImage = Readonly<{ src: string … }>` reads as `Readonly` from lib.es5.d.ts, so the
    // name hid ImageComparison's before/after.src (2026-12-08). Its members are those of the shape it wraps, so judge
    // where they are declared; any owned member opens it (a false address is safe for a host, a missed one is not).
    if (program.isSourceFileDefaultLibrary(declaration.getSourceFile())) {
      return checker.getPropertiesOfType(type).some((property) => (property.declarations ?? []).some((member) => ownedFile(member.getSourceFile().fileName)));
    }
    return ownedFile(declaration.getSourceFile().fileName);
  };
  // `seen` holds the types on the path being walked (it stops a self-referencing shape), not every type met so far: a
  // shared set skipped the second prop of the same type, so ImageComparison listed before.src but not after.src.
  function addressPaths(type, at, depth, seen, out) {
    if (depth > 4 || seen.has(type)) return;
    seen.add(type);
    try { openAddressPaths(type, at, depth, seen, out); } finally { seen.delete(type); }
  }
  function openAddressPaths(type, at, depth, seen, out) {
    if (type.isUnion()) { for (const member of type.types) addressPaths(member, at, depth, seen, out); return; }
    if (checker.isArrayType(type) || checker.isTupleType(type)) {
      for (const element of checker.getTypeArguments(type)) addressPaths(element, `${at}[]`, depth + 1, seen, out);
      return;
    }
    if (!(type.flags & ts.TypeFlags.Object) && !type.isIntersection()) return;
    if (type.getCallSignatures().length > 0 && type.getProperties().length === 0) return;
    if (depth > 0 && !ownedShape(type)) return;
    for (const property of checker.getPropertiesOfType(type)) {
      const name = property.getName();
      if (name === "children" || /^(?:on|render)[A-Z]/.test(name) || /[sS]tyle$/.test(name)) continue;
      const declaration = property.valueDeclaration ?? property.declarations?.[0];
      if (!declaration) continue;
      const propertyType = checker.getTypeOfSymbolAtLocation(property, declaration);
      const path = at ? `${at}.${name}` : name;
      // `source` is not an address name: React Native's `source` is an image source object (isImageSource), and a string
      // `source` in HJM names a role, as TransferList's labels.source heading does.
      const addressName = /^(?:uri|url|href|src)$/i.test(name) || /[a-z](?:Uri|Url|Href|Src)$/.test(name);
      if (isImageSource(propertyType) || (addressName && hasPlainString(propertyType))) out.add(path);
      else addressPaths(propertyType, path, depth + 1, seen, out);
    }
  }
  function refPaths(type, out) {
    for (const property of checker.getPropertiesOfType(type)) {
      const name = property.getName();
      if (name !== "ref" && !/[a-z]Ref$/.test(name)) continue;
      const declaration = property.valueDeclaration ?? property.declarations?.[0];
      if (!declaration) continue;
      const text = checker.typeToString(checker.getTypeOfSymbolAtLocation(property, declaration), undefined, ts.TypeFormatFlags.NoTruncation);
      if (name === "ref" ? text !== "undefined" : refTypePattern.test(text)) out.add(name);
    }
  }
  function typeFacts(symbol, declaration) {
    const type = checker.getTypeOfSymbolAtLocation(symbol, declaration);
    const address = new Set();
    const refs = new Set();
    for (const signature of [...type.getCallSignatures(), ...type.getConstructSignatures()]) {
      for (const parameter of signature.getParameters()) {
        const parameterType = checker.getTypeOfSymbolAtLocation(parameter, declaration);
        const name = parameter.getName();
        if ((/^(?:uri|url|href|src)$/i.test(name) && hasPlainString(parameterType)) || isImageSource(parameterType)) address.add(name);
        addressPaths(parameterType, "", 0, new Set(), address);
        refPaths(parameterType, refs);
      }
      const returned = checker.typeToString(signature.getReturnType(), undefined, ts.TypeFormatFlags.NoTruncation);
      if (refTypePattern.test(returned)) refs.add("(return)");
    }
    return { address: [...address].sort(), refs: [...refs].sort() };
  }

  // --- hand declaration: only for values HJM re-exports from a dependency -----------------------------------------
  // The walk cannot read a dependency's code, so the HJM statement that re-exports it carries the classification in a
  // comment right above it, next to the code it describes. Anywhere else the tag is rejected: derived facts win.
  const tagPattern = /@embeddability\s+presentation=(window|contained|none):\s*\S/;
  function tagOf(statement) {
    const text = statement.getSourceFile().getFullText();
    const comments = ts.getLeadingCommentRanges(text, statement.getFullStart()) ?? [];
    return comments.map((range) => tagPattern.exec(text.slice(range.pos, range.end))?.[1]).find(Boolean) ?? null;
  }
  function declaredPresentation(symbol) {
    // Follow the alias chain to the HJM statement whose specifier is not relative (the re-export from the dependency).
    for (let current = symbol; current && current.flags & ts.SymbolFlags.Alias; current = checker.getImmediateAliasedSymbol(current)) {
      const declaration = current.declarations?.[0];
      const statement = declaration && topLevel(declaration);
      const specifier = statement && (ts.isExportDeclaration(statement) || ts.isImportDeclaration(statement)) ? statement.moduleSpecifier : null;
      if (!statement || !inSource(statement.getSourceFile().fileName) || !specifier || !ts.isStringLiteral(specifier) || isRelative(specifier.text)) continue;
      const presentation = tagOf(statement);
      return presentation ? { presentation, via: [`declared in ${relativeFile(statement)}`] } : null;
    }
    return null;
  }
  for (const file of program.getSourceFiles()) {
    if (!inSource(file.fileName)) continue;
    for (const statement of file.statements) {
      const foreignReexport = ts.isExportDeclaration(statement) && statement.moduleSpecifier
        && ts.isStringLiteral(statement.moduleSpecifier) && !isRelative(statement.moduleSpecifier.text);
      if (tagOf(statement) && !foreignReexport) {
        throw new Error(`Embeddability: ${relativeFile(statement)} declares a presentation on code the walk can read; remove the tag`);
      }
    }
  }

  // --- rows ----------------------------------------------------------------------------------------------------
  const rows = [];
  for (const [subpath, config] of Object.entries(manifest.exports)) {
    const target = typeof config === "string" ? config : config.import ?? config.default;
    if (!target?.endsWith(".js")) continue;
    const entry = sourceFileFor(`${path}/src/${target.replace(/^\.\/dist\//, "").replace(/\.js$/, "")}`);
    if (!entry) throw new Error(`Embeddability: public entry has no source: ${manifest.name}${subpath}`);
    const peers = entryPeers(entry);
    for (const symbol of checker.getExportsOfModule(checker.getSymbolAtLocation(entry))) {
      const resolved = symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol;
      if (!(resolved.flags & ts.SymbolFlags.Value)) continue;
      const all = resolved.declarations ?? [];
      const declarations = all.filter((declaration) => inSource(declaration.getSourceFile().fileName));
      // Re-exported contract helpers: @hjmds/design-contracts has no dependencies and imports neither React nor React
      // Native, so nothing it declares can open a surface. Any other foreign value would be classified by code this walk
      // cannot see, so it fails instead of passing as `none`.
      const contract = declarations.length === 0 && all.length > 0
        && all.every((declaration) => /\/design-contracts\/(?:dist|src)\//.test(declaration.getSourceFile().fileName));
      const declared = declarations.length === 0 && !contract ? declaredPresentation(symbol) : null;
      if (declarations.length === 0 && !contract && !declared) {
        throw new Error(`Embeddability: cannot classify ${manifest.name}${subpath} ${symbol.name}: it is re-exported from a dependency the walk cannot see. `
          + `Put "// @embeddability presentation=<window|contained|none>: <reason>" on the line above the HJM re-export.`);
      }
      const { presentation, via } = contract ? { presentation: "none", via: [] } : declared ?? presentationOf(declarations);
      const { address, refs } = typeFacts(resolved, resolved.valueDeclaration ?? all[0]);
      rows.push({
        subpath, name: symbol.name, presentation, optionalPeers: peers,
        takesAddress: address.length > 0, handsOutRef: refs.length > 0,
        evidence: { presentation: via, address, ref: refs },
      });
    }
  }
  rows.sort((a, b) => a.subpath.localeCompare(b.subpath, "en") || a.name.localeCompare(b.name, "en"));
  return { schemaVersion: 1, package: manifest.name, basePeers, exports: rows };
}
