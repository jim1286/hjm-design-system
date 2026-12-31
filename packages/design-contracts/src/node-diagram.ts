// NodeDiagram (Native beta, 2026-12-31): who is under whom, or what comes after what (a family, a club, steps that fork
// and meet). The product gives names and links; nobody gives places.
//
// The two layouts come from d3-hierarchy and dagre. As with QRCode, the renderer hands them in, so this package keeps no
// dependency. A tree goes to the first (even rows, a parent over the middle of its children), anything where one node has
// two above it or the links go round goes to the second.
import { control, opacity, spacing, stroke } from "./foundations.js";
import { semanticColors } from "./semantic-colors.js";

export type DiagramNode = Readonly<{
  id: string;
  /** At most two lines are drawn; the whole text is spoken. */
  label: string;
  /** One smaller line under the label (a role, a year). */
  detail?: string | undefined;
}>;
/** From the upper (or earlier) node to the lower (or later) one. */
export type DiagramLink = Readonly<{ from: string; to: string }>;
export type DiagramDirection = "down" | "right";
export type DiagramPoint = Readonly<{ x: number; y: number }>;

export type DiagramEngines = Readonly<{
  /** Centres of a forest's nodes, `along` counted in rows. `step` is the distance between the centres of neighbours. */
  tree(rows: readonly Readonly<{ id: string; parent: string | null }>[], step: Readonly<{ across: number; along: number }>): readonly Readonly<{ id: string; across: number; along: number }>[];
  /** Centres and bends of any graph. */
  layered(input: Readonly<{
    boxes: readonly Readonly<{ id: string; width: number; height: number }>[];
    /** `rows` is how many rows lower the end must be at least. */
    links: readonly (DiagramLink & Readonly<{ rows: number }>)[];
    direction: DiagramDirection; gapAcross: number; gapAlong: number;
  }>): Readonly<{ centres: ReadonlyMap<string, DiagramPoint>; bends: readonly (readonly DiagramPoint[])[] }>;
}>;

export type ResolvedNodeDiagram = Readonly<{
  width: number;
  height: number;
  /** Top-left corners, in the order the nodes were given. */
  nodes: readonly (DiagramNode & DiagramPoint)[];
  links: readonly (DiagramLink & Readonly<{ path: string; end: DiagramPoint; /** It runs against the direction (a loop). */ back: boolean }>)[];
}>;

export const nodeDiagramRecipe = {
  /** Every box has one size, so rows line up and a long name does not push its cousins apart. Three fit a phone's width. */
  node: { width: 100, height: control.minTouchTarget, detailHeight: 64, paddingX: spacing.xs, radius: "md", border: stroke.subtle, selectedBorder: stroke.strong },
  /** `layered` is wider: two bars and the drop between them have to fit. */
  gap: { across: spacing.md, along: spacing.xxl, layered: spacing.xxxl },
  line: { width: stroke.strong, color: semanticColors.border.control, corner: spacing.sm, arrow: spacing.xs },
  surface: semanticColors.canvas,
  border: semanticColors.border.default,
  selected: semanticColors.border.focus,
  pressedOpacity: opacity.pressed,
  /** Beyond this nobody reads it on a phone, and the layered layout starts to hold up the first frame. */
  maxNodes: 60,
} as const;

const at = (value: number) => Math.round(value * 100) / 100;

/** The parent of each node when the links make a forest, or null when they do not. */
function parentsOf(ids: readonly string[], links: readonly DiagramLink[]): ReadonlyMap<string, string> | null {
  const parents = new Map<string, string>();
  for (const { from, to } of links) {
    if (parents.has(to)) return null;
    parents.set(to, from);
  }
  // One parent each and still no forest: the links go round.
  for (const id of ids) {
    let above = parents.get(id);
    for (let steps = 0; above !== undefined; steps += 1) {
      if (steps > ids.length) return null;
      above = parents.get(above);
    }
  }
  return parents;
}

/** A place counted along the direction (down, or to the right) and across it, so both directions share one drawing. */
type Place = readonly [along: number, across: number];
type Write = (place: Place) => string;

/** Straight stretches with round corners. */
function bent(places: readonly Place[], write: Write): string {
  const path = places.filter((place, index) => index === 0 || Math.abs(place[0] - places[index - 1]![0]) + Math.abs(place[1] - places[index - 1]![1]) >= 0.5);
  const toward = (from: Place, to: Place, by: number): Place => {
    const length = Math.abs(to[0] - from[0]) + Math.abs(to[1] - from[1]);
    return [from[0] + (to[0] - from[0]) * by / length, from[1] + (to[1] - from[1]) * by / length];
  };
  const length = (index: number) => Math.abs(path[index]![0] - path[index - 1]![0]) + Math.abs(path[index]![1] - path[index - 1]![1]);
  return path.map((place, index) => {
    if (index === 0) return `M${write(place)}`;
    if (index === path.length - 1) return `L${write(place)}`;
    const round = Math.min(nodeDiagramRecipe.line.corner, length(index) / 2, length(index + 1) / 2);
    return `L${write(toward(place, path[index - 1]!, round))}Q${write(place)} ${write(toward(place, path[index + 1]!, round))}`;
  }).join("");
}

/** A curve that leaves and arrives along the direction. Lines of different parents never share a stretch, as bent ones would. */
function curved(places: readonly Place[], write: Write): string {
  return places.slice(1).reduce((path, to, index) => {
    const from = places[index]!, half = (from[0] + to[0]) / 2;
    return `${path}C${write([half, from[1]])} ${write([half, to[1]])} ${write(to)}`;
  }, `M${write(places[0]!)}`);
}

/**
 * Children with the same two or more parents hang from one point between them, as a family is drawn: without it each
 * parent sends its own line to each child, and dagre sets the couple apart. Not where the links go round, because there
 * the "parent" is also below.
 */
function familiesOf(ids: readonly string[], links: readonly DiagramLink[]): ReadonlyMap<string, string> {
  const above = new Map<string, string[]>(ids.map(id => [id, []]));
  for (const { from, to } of links) above.get(to)!.push(from);
  const waiting = new Map(ids.map(id => [id, above.get(id)!.length]));
  const open = ids.filter(id => waiting.get(id) === 0);
  for (const id of open) for (const { from, to } of links) if (from === id) { waiting.set(to, waiting.get(to)! - 1); if (waiting.get(to) === 0) open.push(to); }
  if (open.length < ids.length) return new Map();
  return new Map(ids.filter(id => above.get(id)!.length > 1).map(id => [id, `\u0000${JSON.stringify([...above.get(id)!].sort())}`]));
}

export function resolveNodeDiagram(nodes: readonly DiagramNode[], links: readonly DiagramLink[], direction: DiagramDirection, engines: DiagramEngines): ResolvedNodeDiagram {
  const { node: box, gap, maxNodes } = nodeDiagramRecipe;
  if (nodes.length > maxNodes) throw new RangeError(`NodeDiagram draws up to ${maxNodes} nodes`);
  const ids = nodes.map(node => node.id);
  const known = new Set(ids);
  if (known.size !== ids.length) throw new TypeError("NodeDiagram node ids must be unique");
  if (nodes.some(node => !node.label.trim())) throw new TypeError("NodeDiagram node labels must not be empty");
  const seen = new Set<string>();
  const distinct = links.filter(({ from, to }) => {
    if (!known.has(from) || !known.has(to)) throw new TypeError("NodeDiagram links must join given nodes");
    if (from === to) throw new TypeError("NodeDiagram links must join two different nodes");
    const key = JSON.stringify([from, to]);
    return seen.has(key) ? false : (seen.add(key), true);
  });
  const width = box.width;
  const height = nodes.some(node => node.detail) ? box.detailHeight : box.height;
  const down = direction === "down";
  const parents = parentsOf(ids, distinct);
  if (!nodes.length) return { width: 0, height: 0, nodes: [], links: [] };
  // Half the box along the direction.
  const half = (down ? height : width) / 2;
  const place = ({ x, y }: DiagramPoint): Place => down ? [y, x] : [x, y];
  let centres: ReadonlyMap<string, DiagramPoint>;
  let drawn: readonly Readonly<{ places: readonly Place[]; draw: typeof bent }>[];
  if (parents) {
    const step = { across: (down ? width : height) + gap.across, along: (down ? height : width) + gap.along };
    centres = new Map(engines.tree(ids.map(id => ({ id, parent: parents.get(id) ?? null })), step).map(({ id, across, along }) => [id, down ? { x: across, y: along } : { x: along, y: across }]));
    drawn = distinct.map(({ from, to }) => {
      const [a, b] = place(centres.get(from)!), [c, d] = place(centres.get(to)!), middle = (a + c) / 2;
      return { places: [[a + half, b], [middle, b], [middle, d], [c - half, d]], draw: bent };
    });
  } else {
    const families = familiesOf(ids, distinct);
    const points = [...new Set(families.values())];
    // With points between the rows, a row of boxes is two steps down, each half the gap.
    const rows = points.length ? 2 : 1;
    const joined = new Map<string, DiagramLink & Readonly<{ rows: number }>>();
    for (const { from, to } of distinct) {
      const family = families.get(to);
      for (const link of family ? [{ from, to: family, rows: 1 }, { from: family, to, rows: 1 }] : [{ from, to, rows }]) joined.set(JSON.stringify([link.from, link.to]), link);
    }
    const all = [...joined.values()];
    const placed = engines.layered({ boxes: [...ids.map(id => ({ id, width, height })), ...points.map(id => ({ id, width: 1, height: 1 }))], links: all, direction, gapAcross: gap.across, gapAlong: gap.layered / rows });
    const spots = new Map(placed.centres);
    centres = spots;
    const levels = [...new Set(ids.map(id => at(place(centres.get(id)!)[0])))];
    // dagre also bends a line between the rows. Only the bends beside a row it passes are needed to go round the boxes.
    const passing = (from: string, to: string, low: number, high: number) => placed.bends[all.findIndex(link => link.from === from && link.to === to)]!.map(place)
      .filter(([along]) => along > low + half && along < high - half && levels.some(level => Math.abs(level - along) < half));
    // dagre's order is a guess and can stand a twice-married parent beside both partners instead of between them. The boxes
    // have one size, so two neighbours may trade places wherever fewer lines cross.
    const short = all.filter(({ from, to }) => !passing(from, to, ...[place(spots.get(from)!)[0], place(spots.get(to)!)[0]].sort((a, b) => a - b) as [number, number]).length);
    const fixed = new Set(all.filter(link => !short.includes(link)).flatMap(({ from, to }) => [from, to]));
    const alongOf = new Map([...spots].map(([id, spot]) => [id, at(place(spot)[0])]));
    const across = new Map([...spots].map(([id, spot]) => [id, place(spot)[1]]));
    // Only the lines of the two boxes move, so only those are counted, against the lines between the same rows.
    const between = new Map<string, DiagramLink[]>(), near = new Map<string, DiagramLink[]>();
    const add = (map: Map<string, DiagramLink[]>, key: string, link: DiagramLink) => { const list = map.get(key); if (list) list.push(link); else map.set(key, [link]); };
    const rowsOf = ({ from, to }: DiagramLink) => `${alongOf.get(from)} ${alongOf.get(to)}`;
    for (const link of short) { add(between, rowsOf(link), link); add(near, link.from, link); add(near, link.to, link); }
    const crossings = (one: string, other: string) => {
      let sum = 0;
      for (const link of [...near.get(one) ?? [], ...near.get(other) ?? []]) {
        const start = across.get(link.from)!, end = across.get(link.to)!;
        for (const { from, to } of between.get(rowsOf(link))!) if ((start - across.get(from)!) * (end - across.get(to)!) < 0) sum += 1;
      }
      return sum;
    };
    const trade = (one: string, other: string) => { const kept = across.get(one)!; across.set(one, across.get(other)!); across.set(other, kept); };
    // Every trade removes a crossing, so this ends; the bound keeps a tangle nobody could read from holding up the screen.
    for (let round = 0, better = true; better && round < 4; round += 1) {
      better = false;
      for (const level of levels) {
        const row = ids.filter(id => alongOf.get(id) === level && !fixed.has(id)).sort((one, other) => across.get(one)! - across.get(other)!);
        for (let index = 1; index < row.length; index += 1) {
          const one = row[index - 1]!, other = row[index]!, before = crossings(one, other);
          if (!before) continue;
          trade(one, other);
          if (crossings(one, other) < before) { better = true; row[index - 1] = other; row[index] = one; } else trade(one, other);
        }
      }
    }
    for (const id of ids) spots.set(id, down ? { x: across.get(id)!, y: spots.get(id)!.y } : { x: spots.get(id)!.x, y: across.get(id)! });
    // Two families side by side may need the same stretch (a second marriage). Each then draws its bars at its own height,
    // or everyone on the stretch would read as one couple.
    const lanes = new Map<string, number>();
    const spans = points.map(id => {
      const own = distinct.filter(({ to }) => families.get(to) === id).flatMap(({ from, to }) => [from, to]).map(one => place(centres.get(one)!)[1]);
      return { id, along: at(place(centres.get(id)!)[0]), low: Math.min(...own), high: Math.max(...own) };
    }).sort((one, other) => one.low - other.low);
    for (const span of spans) {
      const taken = spans.filter(other => lanes.has(other.id) && other.along === span.along && other.high >= span.low).map(other => lanes.get(other.id)!);
      let lane = 0;
      while (taken.includes(lane)) lane += 1;
      lanes.set(span.id, lane);
    }
    const laneCount = Math.max(0, ...lanes.values()) + 1;
    const twins = new Set(distinct.map(({ from, to }) => JSON.stringify([to, from])));
    drawn = distinct.map(({ from, to }) => {
      const [a, b] = place(centres.get(from)!), [c, d] = place(centres.get(to)!);
      const family = families.get(to);
      if (family) {
        const [, across] = place(centres.get(family)!);
        const lane = gap.layered / 2 * (lanes.get(family)! + 1) / (laneCount + 1);
        const next = Math.min(...levels.filter(level => level > a + half));
        const first = Math.min(c, next) - half - gap.layered + lane;
        const bar = c - half - gap.layered + lane, last = c - half - lane;
        const around = passing(from, family, a, c);
        // The couple's bar, the drop, the children's bar. A parent some rows higher comes down beside the rows between.
        const drop: Place[] = around.length ? [...around.flatMap(([, side], index): Place[] => { const y = index ? bar : first; return [[y, index ? around[index - 1]![1] : b], [y, side]]; }), [bar, around.at(-1)![1]]] : [[bar, b]];
        return { places: [[a + half, b], ...drop, [bar, across], [last, across], [last, d], [c - half, d]], draw: bent };
      }
      // A link back up (a loop) leaves from the other side, and stands beside the one it answers.
      const side = c < a ? -1 : 1, shift = twins.has(JSON.stringify([from, to])) ? side * nodeDiagramRecipe.line.corner : 0;
      const around = passing(from, to, Math.min(a, c), Math.max(a, c));
      return { places: [[a + side * half, b + shift], ...around, [c - side * half, d + shift]], draw: curved };
    });
  }
  const point = ([along, across]: Place): DiagramPoint => down ? { x: across, y: along } : { x: along, y: across };
  const boxes = ids.map(id => centres.get(id)!);
  const bends = drawn.flatMap(({ places }) => places.map(point));
  // Room for the thicker border of the selected box and for half a line.
  const edge = box.selectedBorder;
  const left = Math.min(...boxes.map(({ x }) => x - width / 2), ...bends.map(({ x }) => x)) - edge;
  const top = Math.min(...boxes.map(({ y }) => y - height / 2), ...bends.map(({ y }) => y)) - edge;
  const right = Math.max(...boxes.map(({ x }) => x + width / 2), ...bends.map(({ x }) => x)) + edge;
  const bottom = Math.max(...boxes.map(({ y }) => y + height / 2), ...bends.map(({ y }) => y)) + edge;
  const write: Write = (one) => { const { x, y } = point(one); return `${at(x - left)} ${at(y - top)}`; };
  return {
    width: at(right - left),
    height: at(bottom - top),
    nodes: nodes.map((node, index) => ({ ...node, x: at(boxes[index]!.x - width / 2 - left), y: at(boxes[index]!.y - height / 2 - top) })),
    links: distinct.map((link, index) => {
      const { places, draw } = drawn[index]!, last = places.at(-1)!, end = point(last);
      return { ...link, path: draw(places, write), end: { x: at(end.x - left), y: at(end.y - top) }, back: place(centres.get(link.to)!)[0] < place(centres.get(link.from)!)[0] };
    }),
  };
}
