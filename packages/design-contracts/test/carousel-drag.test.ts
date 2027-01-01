import { describe, expect, it } from "vitest";

import { carouselRecipe, projectRelease, resolveCarouselDragAxis, resolveCarouselDragOffset, resolveCarouselRelease, rubberBand } from "../src/carousel.js";

const middle = { size: 400, hasPrevious: true, hasNext: true };

describe("Carousel drag", () => {
  it("gives way less and less past an end, to the side it is pulled", () => {
    expect(rubberBand(0, 400)).toBe(0);
    expect(rubberBand(100, 400)).toBeCloseTo((100 * 400 * 0.55) / 455);
    expect(rubberBand(-100, 400)).toBeCloseTo(-rubberBand(100, 400));
    expect(rubberBand(200, 400) - rubberBand(100, 400)).toBeLessThan(rubberBand(100, 400));
    expect(rubberBand(100_000, 400)).toBeLessThan(400);
  });

  it("locks to the axis the finger took first", () => {
    expect(resolveCarouselDragAxis(9, 4)).toBeNull();
    expect(resolveCarouselDragAxis(-12, 5)).toBe("horizontal");
    expect(resolveCarouselDragAxis(5, 12)).toBe("vertical");
    expect(resolveCarouselDragAxis(12, 12)).toBe("vertical");
  });

  it("follows the finger to the neighbour and holds back where there is none", () => {
    expect(resolveCarouselDragOffset({ ...middle, distance: -120 })).toBe(-120);
    expect(resolveCarouselDragOffset({ ...middle, hasPrevious: false, distance: 120 })).toBeCloseTo(rubberBand(120, 400));
    expect(resolveCarouselDragOffset({ ...middle, distance: -500 })).toBeCloseTo(-400 + rubberBand(-100, 400));
  });

  it("decides by where the release would glide to and moves one slide at most", () => {
    const release = (distance: number, velocity: number, over = {}) => resolveCarouselRelease({ ...middle, reducedMotion: false, distance, velocity, ...over });
    expect(projectRelease(-50, -1000)).toBeCloseTo(-149);
    expect(release(-201, 0)).toBe(1);
    expect(release(-200, 0)).toBe(0);
    expect(release(-60, -2000)).toBe(1);
    expect(release(60, 2000)).toBe(-1);
    // Flung back toward where it started.
    expect(release(-260, 1500)).toBe(0);
    expect(release(-390, -20_000)).toBe(1);
    expect(release(-390, -20_000, { hasNext: false })).toBe(0);
    expect(release(390, 0, { hasPrevious: false })).toBe(0);
  });

  it("keeps the plain swipe distance under reduced motion", () => {
    const release = (distance: number) => resolveCarouselRelease({ ...middle, reducedMotion: true, distance, velocity: -9000 });
    expect(release(-carouselRecipe.drag.reducedMotionDistance)).toBe(1);
    expect(release(carouselRecipe.drag.reducedMotionDistance)).toBe(-1);
    expect(release(-43)).toBe(0);
  });
});
