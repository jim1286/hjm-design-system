import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { HjmProvider } from "../src/provider.js";
import { SearchScreen } from "../src/screen-flows.js";

it("keeps the search name accessible after the placeholder is replaced by a value", () => {
  const render = (query: string) => renderToStaticMarkup(<HjmProvider><SearchScreen title="장소 검색" titleVisibility="hidden" queryLabel="장소명 또는 주소" queryClearLabel="지우기" query={query} onQueryChange={() => {}} onSearch={() => {}} exit={{ kind: "back", label: "뒤로", onClick: () => {} }} actions={<button aria-label="지도 보기" />}>{null}</SearchScreen></HjmProvider>);
  for (const query of ["", "서울역"]) {
    const html = render(query);
    expect(html).toContain('placeholder="장소명 또는 주소"');
    expect(html).toContain('aria-label="장소명 또는 주소"');
    expect(html).toContain(`value="${query}"`);
    expect(html).not.toMatch(/<label[^>]*>장소명 또는 주소/);
    expect(html).toContain('aria-label="뒤로"');
    expect(html).toContain('aria-label="지도 보기"');
  }
});

it("hides only the visual count and retains announcements and body states", () => {
  const render = (count: number | null, hidden = true) => renderToStaticMarkup(<HjmProvider><SearchScreen title="검색" queryLabel="검색어" queryClearLabel="지우기" query="구" committedQuery="구" onSubmit={() => {}} onQueryChange={() => {}} onSearch={() => {}} resultSummary={{ count, countVisibility: hidden ? "hidden" : "visible", countLabel: n => `total:${n}`, loadingLabel: "검색 로딩", empty: { title: "결과 없음" } }}><span>선수 결과</span></SearchScreen></HjmProvider>);
  // The hidden status announces the total; only the visible text disappears.
  expect(render(24)).not.toMatch(/<span class="hjm-text"[^>]*>total:24<\/span>/);
  expect(render(24)).toContain("total:24");
  expect(render(24)).toContain("선수 결과");
  expect(render(24, false)).toMatch(/<span class="hjm-text"[^>]*>total:24<\/span>/);
  expect(render(0)).toContain("결과 없음");
  // The body centres an empty result under the applied filters, so the screen itself stays at the start.
  expect(render(0)).toContain('data-empty="true"');
  expect(render(24)).not.toContain("data-empty");
  expect(render(0)).toContain('data-content-alignment="start"');
  expect(render(24)).toContain('data-content-alignment="start"');
  expect(render(null)).toContain("검색 로딩");
  expect(render(null)).not.toContain("선수 결과");
});
