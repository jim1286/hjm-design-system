// 2026-12-07 Utilverse product patterns absorbed into HJM: Web parity in markup and stylesheet rules (paint is not
// measured here; overlays render through a portal, so their rules are checked in the stylesheet).
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Link } from "../src/actions.js";
import { StatisticGroup } from "../src/advanced-display.js";
import { ListRow } from "../src/display.js";
import { CounterBadge } from "../src/supplemental-display.js";
import { IdentityLink } from "../src/identity-link.js";
import { ItemSummary } from "../src/item-summary.js";
import { NotificationBell } from "../src/notification-bell.js";
import { HjmProvider } from "../src/provider.js";
import { QuickActions } from "../src/quick-actions.js";
import { EntryFocusBoundary } from "../src/screens.js";
import { FollowListScreen } from "../src/follow-list.js";
import { ChoiceRow } from "../src/choice-row.js";

const css = readFileSync(new URL("../src/styles.css", import.meta.url), "utf8");

describe("Web parity for the 2026-12-07 absorption", () => {
  it("ToastProvider topOffset and the dot offset are theme/viewport variables", () => {
    expect(css).toContain('.hjm-toast-viewport[data-placement^="top"] { inset-block-start: calc(max(var(--hjm-space-md), env(safe-area-inset-top)) + var(--hjm-toast-top-offset, 0px)); }');
    const provider = renderToStaticMarkup(<HjmProvider systemTheme="light"><span /></HjmProvider>);
    expect(provider).toContain("--hjm-icon-button-dot-block-start-small:");
  });

  it("NotificationBell indicator=dot draws an unnumbered dot on the glyph corner", () => {
    const markup = renderToStaticMarkup(<HjmProvider><NotificationBell label="알림, 읽지 않음" count={5} indicator="dot" icon={<svg />} onPress={() => {}} /></HjmProvider>);
    expect(markup).toContain('data-indicator="dot"');
    expect(markup).toContain("data-dot=\"true\"");
    expect(markup).not.toContain(">5<");
    expect(css).toContain('.hjm-notification-bell[data-indicator="dot"] .hjm-notification-bell__badge');
    expect(renderToStaticMarkup(<CounterBadge count={0} dot accessibilityLabel="새 알림" />)).toBe("");
  });

  it("Link size=small steps down to the label size", () => {
    const markup = renderToStaticMarkup(<Link href="/x" tone="neutral" size="small">원본</Link>);
    expect(markup).toContain('data-size="small"');
    expect(markup).toContain('data-tone="neutral"');
    expect(renderToStaticMarkup(<Link href="/x">원본</Link>)).not.toContain("data-size");
  });

  it("ListRow leadingIcon draws a flat colour plate or a bare glyph and refuses leading together", () => {
    const plate = renderToStaticMarkup(<ListRow title="알림" leadingIcon={{ color: "#3478F6", render: ({ size }) => <svg data-size={size} /> }} />);
    expect(plate).toContain('data-presentation="plate"');
    expect(plate).toContain("background:#3478F6");
    expect(plate).toContain('data-size="18"');
    const glyph = renderToStaticMarkup(<ListRow title="신고하기" tone="danger" leadingIcon={{ presentation: "glyph", render: () => <svg /> }} />);
    expect(glyph).toContain('data-presentation="glyph"');
    expect(css).toContain('.hjm-list-row[data-tone="danger"] .hjm-list-row__icon[data-presentation="glyph"] { color: var(--hjm-color-danger); }');
    expect(() => renderToStaticMarkup(<ListRow title="x" leading={<span />} leadingIcon={{ render: () => null }} />)).toThrow(TypeError);
  });

  it("StatisticGroup inline renders value before label; an action becomes a named button", () => {
    const markup = renderToStaticMarkup(<StatisticGroup label="프로필" arrangement="inline" descriptor={{ items: [
      { id: "users", label: "써본 사람", value: "7" }, { id: "followers", label: "팔로워", value: "5" },
    ] }} getItemAction={(item) => item.id === "followers" ? { onPress() {}, accessibilityLabel: "팔로워 5명 보기" } : undefined} />);
    expect(markup).toContain('data-arrangement="inline"');
    expect(markup).toContain('data-actionable=""');
    expect(markup).toContain('aria-label="팔로워 5명 보기"');
    expect(markup.indexOf("hjm-statistic-inline__value")).toBeLessThan(markup.indexOf("hjm-statistic-inline__label"));
    expect(markup).toContain("써본 사람, 7");
    expect(() => renderToStaticMarkup(<StatisticGroup label="x" descriptor={{ items: [{ id: "a", label: "A", value: "1" }] }} getItemAction={() => undefined} />)).toThrow(TypeError);
  });

  it("IdentityLink, QuickActions and ItemSummary keep one target each and the recipe sizes", () => {
    const sizes: number[] = [];
    const identity = renderToStaticMarkup(<IdentityLink name="지민" suffix="2일 전" action={{ label: "지민 프로필 보기", onPress() {} }} renderAvatar={({ size }) => { sizes.push(size); return <span />; }} />);
    expect(identity).toContain('aria-label="지민 프로필 보기"');
    expect(identity).toContain("· 2일 전");
    expect(sizes).toEqual([22]);
    const actions = renderToStaticMarkup(<QuickActions label="미니앱 동작" actions={[
      { id: "like", label: "좋아요", accessibilityLabel: "좋아요 취소", selected: true, onPress() {}, renderIcon: () => <svg /> },
      { id: "home", label: "홈에 추가", loading: true, onPress() {}, renderIcon: () => <svg /> },
    ]} />);
    expect(actions).toContain('role="toolbar"');
    expect(actions).toContain('aria-pressed="true"');
    expect(actions).toContain('aria-busy="true"');
    const summary = renderToStaticMarkup(<ItemSummary title="물 마시기" description="하루 물 기록" renderArtwork={() => <span />}
      origin={{ label: "지민의 물 기록에서 리믹스", onPress() {}, renderIcon: () => <svg /> }} />);
    expect(summary).toContain('<h1 class="hjm-item-summary__title">물 마시기</h1>');
    expect(summary).toContain('aria-label="지민의 물 기록에서 리믹스"');
  });

  it("overlay surface, sheet title and filled choice rows have stylesheet rules", () => {
    expect(css).toContain('.hjm-sheet[data-surface="elevated"] { background: var(--hjm-color-surface); --hjm-fade-background: var(--hjm-color-surface); }');
    // 2026-12-08 no grey fill (C13 H1): surface + hairline on an elevated overlay, for filled lists and QuickActions tiles.
    expect(css).toContain('[data-surface="elevated"] .hjm-list[data-appearance="filled"] { background: var(--hjm-color-surface); border: 1px solid var(--hjm-color-border); }');
    expect(css).toContain('[data-surface="elevated"] .hjm-quick-actions__tile { border-color: var(--hjm-color-border); }');
    expect(css).toMatch(/\.hjm-sheet \.hjm-sheet__title \{[^}]*color: var\(--hjm-color-text-muted\)/);
    expect(renderToStaticMarkup(<EntryFocusBoundary><span>미리보기</span></EntryFocusBoundary>)).toBe("<span>미리보기</span>");
  });

  it("FollowListScreen density=compact uses compact rows with the default leading frame", () => {
    const labels = { followers: "팔로워", following: "팔로잉", tabs: "목록", search: "검색", clearSearch: "지우기", searching: "찾는 중", empty: "없음", follow: "팔로우", followed: "팔로잉", pending: "처리 중", failed: "실패" };
    const markup = renderToStaticMarkup(<HjmProvider><FollowListScreen title="팔로워" tab="followers" labels={labels} query="" density="compact"
      people={[{ id: "a", username: "jimin", following: false }]} onTabChange={() => {}} onQueryChange={() => {}} onOpenProfile={() => {}} onFollowChange={() => {}} /></HjmProvider>);
    expect(markup).toMatch(/class="hjm-list-row[^"]*"[^>]*data-density="compact"/);
    expect(markup).toMatch(/hjm-list-row__leading" data-shape="circle" data-size="default"/);
  });
  it("ChoiceRow open/onOpenChange let the host own the sheet state, both or neither", () => {
    const items = [{ value: "ko", label: "한국어" }, { value: "en", label: "English" }];
    const markup = renderToStaticMarkup(<HjmProvider><ChoiceRow title="언어" items={items} value="ko" onValueChange={() => {}} closeLabel="닫기" open onOpenChange={() => {}} /></HjmProvider>);
    expect(markup).toContain('aria-expanded="true"');
    expect(() => renderToStaticMarkup(<ChoiceRow title="언어" items={items} value="ko" onValueChange={() => {}} closeLabel="닫기" open />)).toThrow(TypeError);
  });
});
