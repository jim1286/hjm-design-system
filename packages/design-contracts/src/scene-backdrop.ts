// SceneBackdrop (Native beta, 2026-12-31): rain, snow, a night of stars… behind a screen's content. EffectSurface is a
// still glow; this moves, and is chosen by name, so nobody writes a shader or brings a file of unknown licence.
import { accentColor, themeColor, type ColorReference } from "./color-references.js";

export type SceneBackdropName = "rain" | "snow" | "stars" | "waves" | "bubbles" | "leaves" | "petals";
export type SceneBackdropStrength = "soft" | "strong";
export type SceneBackdropDescriptor = Readonly<{ scene: SceneBackdropName; strength?: SceneBackdropStrength | undefined; color?: ColorReference | undefined }>;

/** Seconds after which the clock starts over: phones lose the fraction of a larger number and the motion would stutter. */
const period = 1800;
const displayFrame = 1000 / 60;
/** A screen's frames do not land on the millisecond: without this, every third one at 60 Hz would sometimes miss 50 ms. */
const frameSlack = 2;

/** Whether a scene drawn every `frameIntervalMs` draws on this frame. 0 draws on every one. */
export function sceneFrameDue(passedMs: number, frameIntervalMs: number): boolean {
  "worklet";
  return passedMs >= frameIntervalMs - frameSlack;
}
/** The clock, in seconds, after one frame. It moves on by three frames at most, so the first one after a pause does not leap. */
export function advanceSceneTime(time: number, passedMs: number, frameIntervalMs: number): number {
  "worklet";
  const step = Math.min(Math.max(0, passedMs), 3 * Math.max(frameIntervalMs, displayFrame));
  return (time + step / 1000) % period;
}

export const sceneBackdropRecipe = {
  /** What a scene is drawn in, unless the product names a color. The ground is always the theme's own. */
  colors: {
    rain: accentColor("info"), snow: accentColor("info"), stars: accentColor("warning"),
    waves: themeColor("contentBrand"), bubbles: accentColor("info"), leaves: accentColor("attention"), petals: themeColor("danger"),
  } satisfies Readonly<Record<SceneBackdropName, ColorReference>>,
  /** `soft` leaves body text on it readable; `strong` is for a scene with little or large text over it. */
  strengths: { soft: 0.4, strong: 0.85 } satisfies Readonly<Record<SceneBackdropStrength, number>>,
  defaults: { strength: "soft" as SceneBackdropStrength },
  /** Seconds. The picture shown when motion is reduced: every scene has all its parts in view here. */
  stillTime: 4,
  period,
  /** Milliseconds a product's own scene takes to come in over the one it follows. */
  crossfade: 420,
} as const;

// `size` in points, `t` in seconds. A scene gives how much of the color stands at a point, 0–1.
const head = `
uniform float2 size;
uniform float t;
uniform float3 color;
uniform float strength;
float hash(float2 p) { p = fract(p * float2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float dotAt(float2 d, float r) { return 1.0 - smoothstep(r - 0.6, r + 0.6, length(d)); }
`;
const tail = `
half4 main(float2 xy) { float a = clamp(scene(xy), 0.0, 1.0) * strength; return half4(half3(color * a), half(a)); }
`;

// An ellipse that narrows and widens reads as a leaf turning over. Leaves and petals differ in color alone.
const falling = `float scene(float2 xy) {
  float sum = 0.0;
  for (int i = 0; i < 3; i++) {
    float n = float(i), cell = 70.0 + 34.0 * n;
    float2 p = float2(xy.x - 14.0 * t, xy.y) / cell;
    p.y -= t * (0.32 + 0.05 * n);
    float2 id = floor(p);
    float a = hash(id + n * 23.0), b = hash(id + n * 23.0 + 4.9);
    float2 d = (fract(p) - float2(0.5 + 0.2 * sin(t * (0.6 + 0.5 * b) + 6.28 * a), 0.35 + 0.3 * b)) * cell;
    float turn = 6.28 * a + t * (0.5 + 0.8 * b), c = cos(turn), s = sin(turn);
    d = float2(c * d.x + s * d.y, c * d.y - s * d.x);
    float r = 4.0 + 1.6 * n, wide = 0.3 + 0.5 * abs(sin(t * (0.7 + b) + 6.28 * b));
    d.y /= wide * (1.0 - 0.45 * d.x / r);
    sum += step(0.45, b) * dotAt(d, r) * (0.55 + 0.2 * n);
  }
  return sum;
}`;

const scenes: Readonly<Record<SceneBackdropName, string>> = {
  // Streaks, brightest at the lower end. Nearer layers are longer and faster.
  rain: `float scene(float2 xy) {
  float sum = 0.0;
  for (int i = 0; i < 3; i++) {
    float n = float(i), scale = 0.7 + 0.35 * n;
    float2 cell = float2(26.0, 150.0) * scale;
    float2 p = float2(xy.x + xy.y * 0.1, xy.y) / cell;
    float lane = floor(p.x);
    p.y -= t * (2.2 + hash(float2(lane, n))) - hash(float2(lane, n + 7.0)) * 9.0;
    float2 f = fract(p);
    float on = step(0.45, hash(float2(lane, floor(p.y) + n * 31.0)));
    float along = smoothstep(0.55, 0.9, f.y) * (1.0 - smoothstep(0.9, 0.915, f.y));
    sum += on * along * (1.0 - smoothstep(0.3, 1.1, abs(f.x - 0.5) * cell.x)) * (0.35 + 0.25 * n);
  }
  return sum;
}`,
  snow: `float scene(float2 xy) {
  float sum = 0.0;
  for (int i = 0; i < 3; i++) {
    float n = float(i), cell = 40.0 + 22.0 * n;
    float2 p = xy / cell;
    p.y -= t * (0.55 + 0.1 * n);
    float2 id = floor(p);
    float a = hash(id + n * 17.0), b = hash(id + n * 17.0 + 5.3);
    float2 at = float2(0.5 + 0.22 * (a - 0.5) + 0.2 * sin(t * (0.5 + 0.5 * b) + 6.28 * a), 0.3 + 0.4 * b);
    sum += step(0.35, b) * dotAt((fract(p) - at) * cell, 1.3 + 1.1 * n + a) * (0.45 + 0.2 * n);
  }
  return sum;
}`,
  stars: `float scene(float2 xy) {
  float sum = 0.0;
  for (int i = 0; i < 2; i++) {
    float n = float(i), cell = 34.0 + 44.0 * n;
    float2 p = xy / cell, id = floor(p);
    float a = hash(id + n * 13.0), b = hash(id + n * 13.0 + 3.7);
    float2 d = (fract(p) - (0.2 + 0.6 * float2(a, b))) * cell;
    float light = 0.45 + 0.55 * sin(t * (0.5 + 1.4 * b) + 6.28 * a);
    float cross = n * exp(-0.22 * length(d)) * (exp(-1.4 * abs(d.x)) + exp(-1.4 * abs(d.y)));
    sum += step(0.4, b) * (dotAt(d, 0.9 + 0.7 * a + 0.9 * n) + 1.2 * cross) * (0.35 + 0.65 * light * light);
  }
  float turn = floor(t / 7.0), at = fract(t / 7.0) * 7.0;
  float2 from = size * float2(0.25 + 0.7 * hash(float2(turn, 1.0)), 0.05 + 0.3 * hash(float2(turn, 2.0)));
  float2 way = normalize(float2(-1.0, 0.45)), d = xy - (from + way * at * 420.0);
  float back = -dot(d, way), side = abs(dot(d, float2(-way.y, way.x)));
  float shot = step(0.0, back) * (1.0 - smoothstep(0.0, 90.0, back)) * (1.0 - smoothstep(0.3, 1.2, side));
  return sum + shot * (1.0 - smoothstep(0.5, 0.9, at));
}`,
  waves: `float scene(float2 xy) {
  float sum = 0.0;
  for (int i = 0; i < 4; i++) {
    float n = float(i);
    float top = size.y * (0.6 + 0.09 * n) + (11.0 - n) * sin(xy.x * (0.011 + 0.003 * n) + t * (0.35 + 0.12 * n) + n * 1.9) + 5.0 * sin(xy.x * 0.023 - t * 0.3 + n);
    sum += smoothstep(-0.7, 0.7, xy.y - top) * 0.13;
  }
  return sum;
}`,
  bubbles: `float scene(float2 xy) {
  float sum = 0.0;
  for (int i = 0; i < 3; i++) {
    float n = float(i), cell = 64.0 + 38.0 * n;
    float2 p = xy / cell;
    p.y += t * (0.16 + 0.05 * n);
    float2 id = floor(p);
    float a = hash(id + n * 19.0), b = hash(id + n * 19.0 + 2.1), r = cell * (0.08 + 0.14 * a);
    float2 d = (fract(p) - float2(0.5 + 0.18 * sin(t * (0.4 + 0.4 * b) + 6.28 * a), 0.35 + 0.3 * b)) * cell;
    float ring = 1.0 - smoothstep(0.5, 1.4, abs(length(d) - r));
    sum += step(0.5, b) * (0.7 * ring + 0.16 * dotAt(d, r) + 0.7 * dotAt(d + float2(0.4, 0.4) * r, 0.14 * r));
  }
  return sum;
}`,
  leaves: falling,
  petals: falling,
};

export function resolveSceneBackdrop({ scene, strength = sceneBackdropRecipe.defaults.strength, color }: SceneBackdropDescriptor) {
  if (!Object.hasOwn(scenes, scene)) throw new TypeError(`Unknown SceneBackdrop scene "${String(scene)}"`);
  if (!Object.hasOwn(sceneBackdropRecipe.strengths, strength)) throw new TypeError("SceneBackdrop strength must be soft or strong");
  return { shader: `${head}${scenes[scene]}${tail}`, strength: sceneBackdropRecipe.strengths[strength], color: color ?? sceneBackdropRecipe.colors[scene] } as const;
}
