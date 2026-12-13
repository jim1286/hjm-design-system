// 2026-12-07 Utilverse mini-app UI: Web parity for Surface tone "filled", List appearance "filled" and Statistic
// density "hero". Markup and stylesheet rules only; paint is not measured here.
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { HjmProvider, List, ListRow, Statistic, StatisticGroup, Surface } from "../src/index.js";

const css = readFileSync(new URL("../src/styles.css", import.meta.url), "utf8");

describe("Web filled surface and hero number", () => {
  // 2026-12-09: the filled card's border is drawn only on a ground of its own colour (--hjm-card-edge from cardEdge).
  it("marks a filled Surface with its xl corner and a ground-matched edge, and paints it with the surface role", () => {
    const markup = renderToStaticMarkup(<Surface tone="filled">본문</Surface>);
    expect(markup).toContain('data-tone="filled"');
    expect(markup).toContain('data-bordered="matching-ground"');
    expect(renderToStaticMarkup(<Surface tone="filled" bordered={false}>본문</Surface>)).toContain('data-bordered="false"');
    expect(css).toContain('.hjm-surface[data-bordered="matching-ground"] { border-color: var(--hjm-card-edge, transparent); }');
    expect(markup).toContain("border-radius:var(--hjm-radius-xl)");
    expect(css).toMatch(/\.hjm-surface\[data-tone="filled"\] \{ background: var\(--hjm-color-surface\); \}/);
    // Other tones keep the lg corner when radius is omitted.
    expect(renderToStaticMarkup(<Surface>본문</Surface>)).toContain("border-radius:var(--hjm-radius-lg)");
  });

  it("marks a filled List and paints its card with the surface role at the xl radius", () => {
    const markup = renderToStaticMarkup(<List label="목록" appearance="filled"><ListRow title="하나" /></List>);
    expect(markup).toContain('data-appearance="filled"');
    expect(css).toMatch(/\.hjm-list\[data-appearance="filled"\] \{[^}]*border-radius: var\(--hjm-radius-xl\);[^}]*background: var\(--hjm-color-surface\);/);
  });

  it("sizes the hero value from the heroNumeric variable and rejects it in a group", () => {
    const markup = renderToStaticMarkup(<Statistic density="hero" descriptor={{ id: "share", label: "한 사람당", value: "12,500", suffix: "원" }} />);
    expect(markup).toContain('data-density="hero"');
    expect(css).toMatch(/\.hjm-statistic\[data-density="hero"\] \.hjm-statistic__value \{ font-size: var\(--hjm-type-hero-numeric-size\);/);
    const provider = renderToStaticMarkup(<HjmProvider systemTheme="light"><span /></HjmProvider>);
    expect(provider).toContain("--hjm-type-hero-numeric-size:calc(2.75rem * var(--hjm-text-scale))");
    expect(() => renderToStaticMarkup(
      // @ts-expect-error a group of values cannot use the single-result hero density
      <StatisticGroup label="합계" density="hero" descriptor={{ items: [{ id: "a", label: "A", value: "1" }] }} />,
    )).toThrow(/hero density/);
  });
});
