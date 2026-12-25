import { accentTint } from "./colors.js";
import { isCellGridCategoryTone, type CellGridCategoryTone } from "./cell-grid.js";
import { control, opacity, spacing, stroke } from "./foundations.js";
import { semanticColors } from "./semantic-colors.js";

/**
 * PieceBoard (2026-12-25 Utilverse parts: block puzzles, sliding cars, formations and room plans were drawn with buttons,
 * because a mini-app may not read a touch). A board of square cells with pieces dragged on it, and a tray of pieces not
 * on it yet. A free board is the same board with many small cells: one coordinate, one callback, one stored form. The
 * product owns the rules and the state; this file only turns points into cells.
 */
export const pieceBoardRecipe = {
  /** Beyond 40 a cell on a phone is under 9pt, which a finger cannot choose. */
  cells: { min: 1, max: 40 },
  /** Cells narrower than this are not drawn one by one: the gaps would be as strong as the cells. */
  minDrawnCell: 16,
  maxWidth: 520,
  /** A finger that moved less than this pressed the piece. */
  slop: 6,
  lift: {
    /** The piece stands this far above the finger, so the finger never covers where it lands. */
    clearance: spacing.xl,
    /** A board piece at least this tall shows around the finger and keeps the point it was held by. */
    belowHeight: control.minTouchTarget * 2,
    /** Lift and growth finish over this much travel. Driven by the finger, not a clock, so nothing plays under it. */
    travel: 24,
  },
  /** How far off, in cells, a place may be and still be chosen when the nearest one is taken. */
  reach: 0.75,
  /** An arrow press crosses the board in about this many presses; a fine board moves several cells at once. */
  arrowPresses: 12,
  tray: { piece: 72, minSlot: control.minTouchTarget, padding: spacing.xs, gap: spacing.xs, offset: spacing.sm },
  /** Between the board and the buttons that stand in for a drag. */
  controlsGap: spacing.sm,
  touch: control.minTouchTarget,
  frame: { background: semanticColors.surface.sunken, plain: semanticColors.surface.default, border: semanticColors.border.default, radius: "lg", gap: "xxs" },
  cell: { background: semanticColors.surface.default },
  /** Largest corner as a share of a cell: one tile, or a piece drawn whole. The frame's inner radius caps both. */
  corner: { tile: 1 / 4, whole: 1 / 2 },
  neutral: { background: semanticColors.surface.default, content: semanticColors.content.primary, border: semanticColors.border.control },
  brand: { background: semanticColors.action.brand.background, content: semanticColors.action.brand.content },
  text: { regular: "bodyLarge", compact: "label", compactBelow: 36 },
  marked: { opacity: accentTint.strong, content: semanticColors.content.primary },
  /**
   * Two lines, ink outside and surface inside: the place can lie on a piece of any tone (`allowOverlap`), and one line of
   * the brand colour fell to 1.0:1 on a category fill. Whatever is below, one of the two stands out.
   */
  landing: { border: semanticColors.content.primary, width: stroke.strong, inner: semanticColors.surface.default, innerWidth: stroke.default },
  /** The arrow buttons' place when the piece may not go there. Dashed, so the difference is not a colour. */
  blocked: { line: "dashed" },
  picked: { border: semanticColors.content.primary, width: stroke.strong },
  dragged: { elevation: "floating" },
  disabled: { opacity: opacity.disabled },
  settle: "settle",
} as const;

export type PieceBoardTone = "neutral" | "brand" | CellGridCategoryTone;
/** Zero-based, from the top left. */
export type PieceBoardPlace = Readonly<{ column: number; row: number }>;

export type PieceBoardPiece = Readonly<{
  id: string;
  /** Screen-reader name ("red car", "goalkeeper Kim"). The board adds where it stands. */
  accessibilityLabel: string;
  /** Top-left cell of the piece on the board, or `null` in the tray. */
  at: PieceBoardPlace | null;
  /** Cells it covers. Default 1 × 1. Swap them to turn a piece. */
  width?: number;
  height?: number;
  /** A piece made of tiles, one string a row, `#` a tile and anything else empty: `["#.", "##"]`. Replaces width/height. */
  shape?: readonly string[];
  /** Default `"brand"`. */
  tone?: PieceBoardTone;
  /** Short text on the piece. `renderPiece` can draw an icon instead. */
  text?: string;
  /** A disc: a player, a counter. */
  round?: boolean;
  /** Slides along one line only and stops at whatever stands in the way. */
  axis?: "x" | "y";
  /** Cannot be moved. It is not dimmed, unlike a `disabled` board. */
  locked?: boolean;
}>;

export type PieceBoardCell = Readonly<{ column: number; row: number; tone?: PieceBoardTone; text?: string }>;

export type PieceBoardInput = Readonly<{
  columns: number;
  rows: number;
  pieces: readonly PieceBoardPiece[];
  filled?: readonly PieceBoardCell[] | undefined;
  marked?: readonly PieceBoardCell[] | undefined;
  allowOverlap?: boolean | undefined;
}>;

type Point = Readonly<{ x: number; y: number }>;
type Box = Readonly<{ x: number; y: number; width: number; height: number }>;
type PieceSize = Pick<PieceBoardPiece, "shape" | "width" | "height">;

export type ResolvedPieceBoardPiece = Readonly<{
  id: string;
  accessibilityLabel: string;
  at: PieceBoardPlace | null;
  width: number;
  height: number;
  tone: PieceBoardTone;
  text: string | undefined;
  round: boolean;
  axis: "x" | "y" | null;
  locked: boolean;
  /** Offsets of the covered cells. */
  tiles: readonly PieceBoardPlace[];
  /** Drawn as separate tiles, the way `filled` cells are, so a placed block does not change its look. */
  tiled: boolean;
  source: PieceBoardPiece;
}>;
export type ResolvedPieceBoardCell = PieceBoardCell & Readonly<{ tone: PieceBoardTone }>;
export type ResolvedPieceBoard = Readonly<{
  columns: number;
  rows: number;
  allowOverlap: boolean;
  pieces: readonly ResolvedPieceBoardPiece[];
  filled: readonly ResolvedPieceBoardCell[];
  marked: readonly ResolvedPieceBoardCell[];
  /** What was corrected, for a development warning. */
  problems: readonly string[];
}>;

const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(Math.max(low, high), value));
const isPlace = (at: unknown): at is PieceBoardPlace =>
  typeof at === "object" && at !== null && Number.isFinite((at as PieceBoardPlace).column) && Number.isFinite((at as PieceBoardPlace).row);
const isTone = (tone: unknown): tone is PieceBoardTone =>
  tone === "neutral" || tone === "brand" || isCellGridCategoryTone(tone as CellGridCategoryTone);
const sideOf = (value: number | undefined): number =>
  typeof value === "number" && Number.isFinite(value) ? clamp(Math.round(value), 1, pieceBoardRecipe.cells.max) : 1;
export const samePieceBoardPlace = (a: PieceBoardPlace | null, b: PieceBoardPlace | null): boolean =>
  a === b || (a !== null && b !== null && a.column === b.column && a.row === b.row);

function tilesOf(piece: PieceSize): Readonly<{ width: number; height: number; tiles: readonly PieceBoardPlace[]; tiled: boolean }> {
  const found = (piece.shape ?? []).flatMap((line, row) => [...line].flatMap((mark, column) => (mark === "#" ? [{ column, row }] : [])));
  if (found.length > 0) {
    // Empty rows and columns around the tiles go: with them the piece could not reach the edge it touches.
    const left = Math.min(...found.map((tile) => tile.column)), top = Math.min(...found.map((tile) => tile.row));
    const tiles = found.map((tile) => ({ column: tile.column - left, row: tile.row - top }));
    return { tiles, tiled: true, width: Math.max(...tiles.map((tile) => tile.column)) + 1, height: Math.max(...tiles.map((tile) => tile.row)) + 1 };
  }
  const width = sideOf(piece.width), height = sideOf(piece.height);
  return { width, height, tiled: false, tiles: Array.from({ length: width * height }, (_, index) => ({ column: index % width, row: Math.floor(index / width) })) };
}

/** The cells a piece covers with its top left at `at`: what a product adds to `filled` once a block is placed. */
export function pieceBoardCells(piece: PieceSize, at: PieceBoardPlace): PieceBoardPlace[] {
  return tilesOf(piece).tiles.map((tile) => ({ column: at.column + tile.column, row: at.row + tile.row }));
}

/**
 * Throws where a number or an id would come to mean something else (another column count, two pieces with one id: `onMove`
 * could not say which). Anything that only misplaces or miscolours one thing is corrected and reported in `problems`.
 */
export function resolvePieceBoard(input: PieceBoardInput): ResolvedPieceBoard {
  const { min, max } = pieceBoardRecipe.cells;
  const { columns, rows } = input;
  for (const [name, value] of [["columns", columns], ["rows", rows]] as const) {
    if (!Number.isInteger(value) || value < min || value > max) throw new RangeError(`PieceBoard ${name} must be an integer from ${min} to ${max}`);
  }
  const problems: string[] = [];
  const toneOf = (tone: PieceBoardTone | undefined, owner: string): PieceBoardTone => {
    if (tone === undefined || isTone(tone)) return tone ?? "brand";
    problems.push(`${owner} has an unknown tone "${String(tone)}"; drawn as brand`);
    return "brand";
  };
  const seen = new Set<string>();
  const pieces = input.pieces.map((piece): ResolvedPieceBoardPiece => {
    if (!piece.id.trim()) throw new TypeError("PieceBoard pieces require a non-empty id");
    if (seen.has(piece.id)) throw new TypeError(`PieceBoard piece ids must be unique: ${piece.id}`);
    seen.add(piece.id);
    const owner = `piece "${piece.id}"`;
    const { width, height, tiles, tiled } = tilesOf(piece);
    if (piece.shape && !tiled) problems.push(`${owner} has a shape without "#"; drawn ${width} × ${height}`);
    if (!tiled && ((piece.width ?? 1) !== width || (piece.height ?? 1) !== height)) problems.push(`${owner} width and height are whole numbers from ${min} to ${max}; drawn ${width} × ${height}`);
    if (!piece.accessibilityLabel?.trim()) problems.push(`${owner} has no accessibilityLabel; a screen reader hears only where it stands`);
    let at: PieceBoardPlace | null = null;
    if (isPlace(piece.at) && width <= columns && height <= rows) {
      at = { column: clamp(Math.round(piece.at.column), 0, columns - width), row: clamp(Math.round(piece.at.row), 0, rows - height) };
      if (!samePieceBoardPlace(at, piece.at)) problems.push(`${owner} stood outside the cells; drawn at column ${at.column}, row ${at.row}`);
    } else if (piece.at) problems.push(`${owner} does not fit the board; drawn in the tray`);
    return {
      id: piece.id, accessibilityLabel: piece.accessibilityLabel, at, width, height, tiles, tiled, tone: toneOf(piece.tone, owner), text: piece.text,
      round: piece.round === true, axis: piece.axis === "x" || piece.axis === "y" ? piece.axis : null, locked: piece.locked === true, source: piece,
    };
  });
  const cellsOf = (name: "filled" | "marked") => (input[name] ?? []).flatMap((cell): ResolvedPieceBoardCell[] => {
    const column = Math.round(cell.column), row = Math.round(cell.row), owner = `${name} cell ${cell.column}, ${cell.row}`;
    if (!(column >= 0 && column < columns && row >= 0 && row < rows)) { problems.push(`${owner} is off the board; not drawn`); return []; }
    return [{ ...cell, column, row, tone: toneOf(cell.tone, owner) }];
  });
  return { columns, rows, allowOverlap: input.allowOverlap === true, pieces, filled: cellsOf("filled"), marked: cellsOf("marked"), problems };
}

// ---- Rules the board itself keeps: inside the edges, never on a filled cell, and not on another piece unless overlap is allowed. ----

const keyOf = (column: number, row: number) => row * 1000 + column;

function taken(board: ResolvedPieceBoard, exceptId: string): ReadonlySet<number> {
  const keys = new Set<number>();
  for (const cell of board.filled) keys.add(keyOf(cell.column, cell.row));
  if (board.allowOverlap) return keys;
  for (const piece of board.pieces) if (piece.at && piece.id !== exceptId) for (const tile of piece.tiles) keys.add(keyOf(piece.at.column + tile.column, piece.at.row + tile.row));
  return keys;
}

const fitsAmong = (board: ResolvedPieceBoard, piece: ResolvedPieceBoardPiece, at: PieceBoardPlace, keys: ReadonlySet<number>) =>
  at.column >= 0 && at.row >= 0 && at.column + piece.width <= board.columns && at.row + piece.height <= board.rows
  && piece.tiles.every((tile) => !keys.has(keyOf(at.column + tile.column, at.row + tile.row)));

export function pieceBoardFits(board: ResolvedPieceBoard, piece: ResolvedPieceBoardPiece, at: PieceBoardPlace): boolean {
  return fitsAmong(board, piece, at, taken(board, piece.id));
}

/** First and last cell a sliding piece reaches without passing over anything. Walked cell by cell, so speed cannot skip one. */
export function pieceBoardSlideRange(board: ResolvedPieceBoard, piece: ResolvedPieceBoardPiece): readonly [number, number] | null {
  if (!piece.at || !piece.axis) return null;
  const home = piece.at, along = piece.axis === "x" ? home.column : home.row, keys = taken(board, piece.id);
  const open = (value: number) => fitsAmong(board, piece, piece.axis === "x" ? { column: value, row: home.row } : { column: home.column, row: value }, keys);
  let low = along, high = along;
  while (open(low - 1)) low -= 1;
  while (open(high + 1)) high += 1;
  return [low, high];
}

// ---- Tray: a piece keeps its slot while others leave, so nothing moves under a finger about to take it. ----

export type PieceBoardTray = Readonly<{ slots: readonly (string | null)[]; /** Longest side in cells: of this deal, and ever. */ deal: number; most: number }>;
export const emptyPieceBoardTray: PieceBoardTray = { slots: [], deal: 0, most: 0 };

/** Answers `previous` itself when nothing changed, so a renderer may keep the answer while rendering. */
export function resolvePieceBoardTray(previous: PieceBoardTray, board: ResolvedPieceBoard, reserve = 0): PieceBoardTray {
  const waiting = board.pieces.filter((piece) => piece.at === null);
  const ids = new Set(waiting.map((piece) => piece.id));
  const slots = previous.slots.map((id) => (id !== null && ids.has(id) ? id : null));
  const kept = slots.some((id) => id !== null);
  for (const { id } of waiting) {
    if (slots.includes(id)) continue;
    const free = slots.indexOf(null);
    if (free < 0) slots.push(id); else slots[free] = id;
  }
  const size = clamp(Math.round(Number.isFinite(reserve) ? reserve : 0), 0, pieceBoardRecipe.cells.max);
  while (slots.length > size && slots[slots.length - 1] === null) slots.pop();
  while (slots.length < size) slots.push(null);
  const longest = waiting.reduce((most, piece) => Math.max(most, piece.width, piece.height), 0);
  const deal = longest === 0 ? previous.deal : kept ? Math.max(previous.deal, longest) : longest;
  const most = Math.max(previous.most, longest);
  const same = deal === previous.deal && most === previous.most && slots.length === previous.slots.length && slots.every((id, index) => id === previous.slots[index]);
  return same ? previous : { slots, deal, most };
}

// ---- Geometry ----

export type PieceBoardLayout = Readonly<{
  cell: number;
  gap: number;
  pitch: number;
  padding: number;
  /** Whether each cell is drawn as its own plate. */
  drawsCells: boolean;
  board: Box;
  tray: Box | null;
  slotBoxes: readonly Box[];
  trayScale: number;
  height: number;
}>;

const spanOf = (cells: number, layout: Readonly<{ pitch: number; gap: number }>) => cells * layout.pitch - layout.gap;

/** Everything is placed in one area `width` wide: the board on top, centred, and the tray under it. Null until measured. */
export function resolvePieceBoardLayout(input: Readonly<{
  board: ResolvedPieceBoard; tray: PieceBoardTray; showTray: boolean; surface: "cells" | "plain"; width: number; height?: number | undefined;
}>): PieceBoardLayout | null {
  const { board, tray, width } = input;
  if (!Number.isFinite(width) || width <= 0) return null;
  const room = Math.min(width, pieceBoardRecipe.maxWidth);
  const fit = (space: number, cells: number, gap: number) => Math.floor((space - gap * 2 - gap * (cells - 1)) / cells);
  const wanted = spacing[pieceBoardRecipe.frame.gap];
  const build = (limit: number): PieceBoardLayout => {
    let gap: number = input.surface === "cells" ? wanted : 0;
    let cell = Math.min(limit, fit(room, board.columns, gap));
    if (gap > 0 && cell < pieceBoardRecipe.minDrawnCell) { gap = 0; cell = Math.min(limit, fit(room, board.columns, 0)); }
    cell = Math.max(1, cell);
    const pitch = cell + gap, boardWidth = board.columns * pitch + gap, boardHeight = board.rows * pitch + gap;
    const box = { x: Math.floor((width - boardWidth) / 2), y: 0, width: boardWidth, height: boardHeight };
    const common = { cell, gap, pitch, padding: gap, drawsCells: gap > 0, board: box };
    if (!input.showTray) return { ...common, tray: null, slotBoxes: [], trayScale: 1, height: boardHeight };
    const { piece, minSlot, padding, gap: between, offset } = pieceBoardRecipe.tray;
    const slots = Math.max(1, tray.slots.length), rowHeight = Math.max(minSlot, Math.min(piece, spanOf(Math.max(1, tray.most), common)));
    const inner = room - padding * 2;
    const perRow = Math.min(slots, Math.max(1, Math.floor((inner + between) / (rowHeight + between))));
    const slotWidth = (inner - between * (perRow - 1)) / perRow, lines = Math.ceil(slots / perRow);
    const left = Math.floor((width - room) / 2), top = boardHeight + offset;
    const long = spanOf(Math.max(1, tray.deal), common);
    const frame = { x: left, y: top, width: room, height: lines * rowHeight + between * (lines - 1) + padding * 2 };
    return {
      ...common, tray: frame, trayScale: Math.min(1, rowHeight / long, slotWidth / long), height: top + frame.height,
      slotBoxes: tray.slots.map((_, index) => ({
        x: left + padding + (index % perRow) * (slotWidth + between), y: top + padding + Math.floor(index / perRow) * (rowHeight + between), width: slotWidth, height: rowHeight,
      })),
    };
  };
  let layout = build(Number.POSITIVE_INFINITY);
  const height = input.height;
  // A smaller cell never makes the tray taller, so stepping down ends at the largest board that fits.
  while (height !== undefined && height > 0 && layout.height > height && layout.cell > 1) {
    layout = build(layout.cell - Math.max(1, Math.floor((layout.height - height) / (board.rows + 2))));
  }
  return layout;
}

export type PieceBoardRest = Readonly<{ x: number; y: number; scale: number; width: number; height: number }>;

/** Where a piece stands when nobody holds it. `width`/`height` are full size; `scale` shrinks it from its top left. */
export function resolvePieceBoardRest(layout: PieceBoardLayout, tray: PieceBoardTray, piece: ResolvedPieceBoardPiece): PieceBoardRest {
  const width = spanOf(piece.width, layout), height = spanOf(piece.height, layout);
  if (piece.at) {
    return { x: layout.board.x + layout.padding + piece.at.column * layout.pitch, y: layout.board.y + layout.padding + piece.at.row * layout.pitch, scale: 1, width, height };
  }
  const slot = layout.slotBoxes[tray.slots.indexOf(piece.id)] ?? { x: layout.board.x, y: layout.board.height, width, height };
  const scale = layout.trayScale;
  return { x: slot.x + (slot.width - width * scale) / 2, y: slot.y + (slot.height - height * scale) / 2, scale, width, height };
}

const distanceTo = (box: Box, at: Point) => Math.hypot(Math.max(box.x - at.x, 0, at.x - box.x - box.width), Math.max(box.y - at.y, 0, at.y - box.y - box.height));

/**
 * The piece under a finger, the last drawn first. `near` also takes the closest movable piece whose 44pt target the finger
 * is in, and a whole tray slot; a locked piece exactly under the finger still answers for itself. `exact` is for a second
 * tap, which says where the picked piece goes: on a fine board the 44pt target of the next piece covers the free cells
 * around it.
 */
export function findPieceBoardPiece(board: ResolvedPieceBoard, layout: PieceBoardLayout, tray: PieceBoardTray, at: Point, reach: "near" | "exact"): ResolvedPieceBoardPiece | null {
  let close: ResolvedPieceBoardPiece | null = null, nearest = Number.POSITIVE_INFINITY;
  for (const piece of [...board.pieces].reverse()) {
    // A waiting piece owns its whole place in the tray, always: it is drawn small there and no board cell lies beneath.
    if (!piece.at) {
      const slot = layout.slotBoxes[tray.slots.indexOf(piece.id)];
      if (slot && distanceTo(slot, at) === 0) return piece;
      continue;
    }
    const rest = resolvePieceBoardRest(layout, tray, piece), { scale } = rest;
    // Half the gap on every side belongs to the cell, so no point between two tiles of a piece is outside it.
    const boxOf = (tile: PieceBoardPlace, columns: number, rows: number): Box => ({
      x: rest.x + (tile.column * layout.pitch - layout.gap / 2) * scale, y: rest.y + (tile.row * layout.pitch - layout.gap / 2) * scale,
      width: columns * layout.pitch * scale, height: rows * layout.pitch * scale,
    });
    const distance = Math.min(...(piece.tiled ? piece.tiles.map((tile) => distanceTo(boxOf(tile, 1, 1), at)) : [distanceTo(boxOf({ column: 0, row: 0 }, piece.width, piece.height), at)]));
    if (distance === 0) return piece;
    const slack = Math.max(0, (pieceBoardRecipe.touch - Math.min(rest.width, rest.height)) / 2);
    if (reach === "near" && !piece.locked && distance <= slack && distance < nearest) { close = piece; nearest = distance; }
  }
  return close;
}

export type PieceBoardGrab = Readonly<{ /** Held point as a share of the piece. */ x: number; y: number; scale: number; lifts: boolean }>;

export function grabPieceBoardPiece(piece: ResolvedPieceBoardPiece, rest: PieceBoardRest, at: Point): PieceBoardGrab {
  return {
    x: clamp((at.x - rest.x) / (rest.width * rest.scale), 0, 1), y: clamp((at.y - rest.y) / (rest.height * rest.scale), 0, 1), scale: rest.scale,
    lifts: piece.at === null || (piece.axis === null && rest.height < pieceBoardRecipe.lift.belowHeight),
  };
}

export type PieceBoardDrag = Readonly<{ /** Drawn top left. */ x: number; y: number; scale: number; /** Top left at full size, which the landing is read from. */ origin: Point }>;

/** Where the held piece is drawn. `travel` is the farthest the finger has been from its start, so coming back does not drop the lift. */
export function resolvePieceBoardDrag(input: Readonly<{
  board: ResolvedPieceBoard; layout: PieceBoardLayout; piece: ResolvedPieceBoardPiece; rest: PieceBoardRest; grab: PieceBoardGrab; start: Point; finger: Point; travel: number;
}>): PieceBoardDrag {
  const { board, layout, piece, rest, grab, start, finger, travel } = input;
  const range = pieceBoardSlideRange(board, piece);
  if (range) {
    // Held to its line and to the free stretch of it: the piece stops at the car in front however far the finger goes.
    const horizontal = piece.axis === "x", edge = horizontal ? layout.board.x + layout.padding : layout.board.y + layout.padding;
    const wished = horizontal ? rest.x + finger.x - start.x : rest.y + finger.y - start.y;
    const held = clamp(wished, edge + range[0] * layout.pitch, edge + range[1] * layout.pitch);
    const origin = horizontal ? { x: held, y: rest.y } : { x: rest.x, y: held };
    return { ...origin, scale: 1, origin };
  }
  const part = clamp((travel - pieceBoardRecipe.slop) / pieceBoardRecipe.lift.travel, 0, 1);
  const scale = grab.scale + (1 - grab.scale) * part;
  const raised = finger.y - pieceBoardRecipe.lift.clearance - rest.height;
  const at = (size: number) => {
    const held = finger.y - grab.y * rest.height * size;
    return { x: finger.x - grab.x * rest.width * size, y: grab.lifts ? held + (raised - held) * part : held };
  };
  return { ...at(scale), scale, origin: at(1) };
}

export type PieceBoardCanPlace = (id: string, at: PieceBoardPlace) => boolean;

/** Places to try for a piece drawn at `origin`, nearest first. Empty when its middle is off the board. */
export function pieceBoardCandidates(board: ResolvedPieceBoard, layout: PieceBoardLayout, piece: ResolvedPieceBoardPiece, origin: Point): PieceBoardPlace[] {
  const x = (origin.x - layout.board.x - layout.padding) / layout.pitch, y = (origin.y - layout.board.y - layout.padding) / layout.pitch;
  const range = pieceBoardSlideRange(board, piece);
  if (range && piece.at) {
    return [piece.axis === "x" ? { column: clamp(Math.round(x), range[0], range[1]), row: piece.at.row } : { column: piece.at.column, row: clamp(Math.round(y), range[0], range[1]) }];
  }
  if (piece.width > board.columns || piece.height > board.rows) return [];
  const middle = { x: x + piece.width / 2, y: y + piece.height / 2 };
  // Half a cell past the edge still counts: the person is aiming at the edge row.
  if (middle.x < -0.5 || middle.y < -0.5 || middle.x > board.columns + 0.5 || middle.y > board.rows + 0.5) return [];
  const across = clamp(x, 0, board.columns - piece.width), down = clamp(y, 0, board.rows - piece.height);
  return [Math.floor(across), Math.ceil(across)].flatMap((column) => [Math.floor(down), Math.ceil(down)].map((row) => ({ column, row })))
    .filter((place, index, all) => all.findIndex((other) => samePieceBoardPlace(other, place)) === index)
    .map((place) => ({ place, away: Math.hypot(place.column - across, place.row - down) }))
    .filter(({ away }) => away <= pieceBoardRecipe.reach)
    .sort((a, b) => a.away - b.away || a.place.row - b.place.row || a.place.column - b.place.column)
    .map(({ place }) => place);
}

const allowed = (board: ResolvedPieceBoard, piece: ResolvedPieceBoardPiece, at: PieceBoardPlace, keys: ReadonlySet<number>, canPlace: PieceBoardCanPlace | undefined) =>
  fitsAmong(board, piece, at, keys) && (canPlace === undefined || canPlace(piece.id, at));

/** Its own place always counts as open: a piece put back is not a move. */
export function choosePieceBoardPlace(board: ResolvedPieceBoard, piece: ResolvedPieceBoardPiece, candidates: readonly PieceBoardPlace[], canPlace?: PieceBoardCanPlace): PieceBoardPlace | null {
  const keys = taken(board, piece.id);
  return candidates.find((at) => samePieceBoardPlace(piece.at, at) || allowed(board, piece, at, keys, canPlace)) ?? null;
}

/**
 * Where a picked piece goes for a tap: centred on the tap and always over the tapped cell. A drag shows its landing before
 * the finger lifts and may slip to the next cell; a tap shows nothing first, so a tap on a refused cell moves nothing.
 */
export function pieceBoardTapPlace(board: ResolvedPieceBoard, layout: PieceBoardLayout, piece: ResolvedPieceBoardPiece, at: Point, canPlace?: PieceBoardCanPlace): PieceBoardPlace | null {
  const cellAt = (value: number, start: number, cells: number) => clamp(Math.floor((value - start - layout.padding + layout.gap / 2) / layout.pitch), 0, cells - 1);
  const column = cellAt(at.x, layout.board.x, board.columns), row = cellAt(at.y, layout.board.y, board.rows);
  const origin = { x: at.x - spanOf(piece.width, layout) / 2, y: at.y - spanOf(piece.height, layout) / 2 };
  const over = pieceBoardCandidates(board, layout, piece, origin)
    .filter((place) => column >= place.column && column < place.column + piece.width && row >= place.row && row < place.row + piece.height);
  return choosePieceBoardPlace(board, piece, over, canPlace);
}

/** Where the arrow buttons start: the piece's own place, or the first open one from the top left. */
export function firstPieceBoardPlace(board: ResolvedPieceBoard, piece: ResolvedPieceBoardPiece, canPlace?: PieceBoardCanPlace): PieceBoardPlace {
  if (piece.at) return piece.at;
  const keys = taken(board, piece.id);
  for (let row = 0; row + piece.height <= board.rows; row += 1) {
    for (let column = 0; column + piece.width <= board.columns; column += 1) if (allowed(board, piece, { column, row }, keys, canPlace)) return { column, row };
  }
  return { column: 0, row: 0 };
}

export type PieceBoardStep = "up" | "left" | "down" | "right";

/** One press of an arrow. A fine board moves several cells a press, or crossing it would take forty. */
export function stepPieceBoardPlace(board: ResolvedPieceBoard, piece: ResolvedPieceBoardPiece, from: PieceBoardPlace, step: PieceBoardStep): PieceBoardPlace {
  const range = pieceBoardSlideRange(board, piece), horizontal = step === "left" || step === "right";
  if (range && (piece.axis === "x") !== horizontal) return from;
  const cells = Math.max(1, Math.floor((horizontal ? board.columns : board.rows) / pieceBoardRecipe.arrowPresses)) * (step === "left" || step === "up" ? -1 : 1);
  const [low, high] = range ?? [0, horizontal ? board.columns - piece.width : board.rows - piece.height];
  return horizontal ? { column: clamp(from.column + cells, low, high), row: from.row } : { column: from.column, row: clamp(from.row + cells, low, high) };
}

/** Texts of the filled and marked cells a piece would cover at `at` ("exit"), for whoever moves it by ear. */
export function pieceBoardPlaceTexts(board: ResolvedPieceBoard, piece: ResolvedPieceBoardPiece, at: PieceBoardPlace): string[] {
  const covered = new Set(piece.tiles.map((tile) => keyOf(at.column + tile.column, at.row + tile.row)));
  return [...new Set([...board.filled, ...board.marked].flatMap((cell) => (cell.text && covered.has(keyOf(cell.column, cell.row)) ? [cell.text] : [])))];
}
