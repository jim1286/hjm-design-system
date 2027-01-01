import { describe, expect, it } from "vitest";
import { resolveSceneScript, sceneBeatsBetween, sceneBump, sceneOvershoot, sceneSeg } from "../src/scripted-scene.js";

describe("scene helpers", () => {
  it("holds a segment to 0..1 and turns a zero-length one into a step", () => {
    expect([sceneSeg(0, 100, 200), sceneSeg(150, 100, 200), sceneSeg(900, 100, 200)]).toEqual([0, 0.5, 1]);
    expect([sceneSeg(99, 100, 100), sceneSeg(100, 100, 100)]).toEqual([0, 1]);
  });
  it("starts and ends the curves at rest", () => {
    expect(sceneBump(0, 0, 100)).toBe(0);
    expect(sceneBump(50, 0, 100)).toBe(1);
    expect(sceneBump(100, 0, 100)).toBeCloseTo(0);
    expect(sceneOvershoot(0)).toBe(0);
    expect(sceneOvershoot(1)).toBe(1);
    expect(sceneOvershoot(0.8)).toBeGreaterThan(1);
  });
});

describe("beats", () => {
  const script = resolveSceneScript({ durationMs: 1000, beats: { tear: 600, open: 0, pull: 300 } });
  it("puts them in time order", () => expect(script.names).toEqual(["open", "pull", "tear"]));
  it("cues each once, several for a slow frame, and one at 0 on the first frame", () => {
    expect(sceneBeatsBetween(script, -1, 0)).toEqual(["open"]);
    expect(sceneBeatsBetween(script, 0, 300)).toEqual(["pull"]);
    expect(sceneBeatsBetween(script, 300, 590)).toEqual([]);
    expect(sceneBeatsBetween(script, 0, 1000)).toEqual(["pull", "tear"]);
  });
  it("refuses a beat outside the scene and a scene without length", () => {
    expect(() => resolveSceneScript({ durationMs: 1000, beats: { late: 1001 } })).toThrow(RangeError);
    expect(() => resolveSceneScript({ durationMs: 0 })).toThrow(RangeError);
  });
});
