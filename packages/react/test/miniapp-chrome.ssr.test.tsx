// 2026-12-07 Utilverse mini-app launcher: Web parity for the capsule leading/inline actions and grouped TopBar
// tools. Markup only; layout and paint are not measured here.
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { BottomNavigation, HjmProvider, TopBar, TopBarActionGroup } from "../src/index.js";

const descriptor = {
  accessibilityLabel: "주요 탐색",
  selectedKey: "feed",
  items: [
    { id: "feed", label: "번뚝", icon: { name: "home" } },
    { id: "chat", label: "채팅", icon: { name: "search" } },
    { id: "me", label: "나", icon: { name: "notifications" } },
  ],
} as const;

describe("Web mini-app chrome", () => {
  it("renders the leading frame before the capsule and the inline action inside the destination list", () => {
    const markup = renderToStaticMarkup(
      <HjmProvider systemTheme="light">
        <BottomNavigation
          descriptor={descriptor}
          configuration={{ presentation: "capsule", labels: "hidden", primaryActionPlacement: "inline" }}
          getHref={(item) => `/${item.id}`}
          renderIcon={({ name }) => <span data-icon={name} />}
          leadingAction={<a href="/" aria-label="홈으로">home</a>}
          primaryAction={<button type="button" aria-label="만들기">+</button>}
        />
      </HjmProvider>,
    );
    expect(markup).toMatch(/hjm-bottom-navigation__surface"><div class="hjm-bottom-navigation__leading-action"><a href="\/" aria-label="홈으로">/u);
    const list = markup.slice(markup.indexOf("<ul"), markup.indexOf("</ul>"));
    expect(list.indexOf('aria-label="만들기"')).toBeGreaterThan(list.indexOf('href="/feed"'));
    expect(list.indexOf('aria-label="만들기"')).toBeLessThan(list.indexOf('href="/chat"'));
    expect(list).toContain('<li class="hjm-bottom-navigation__primary-action" data-placement="inline">');
    expect(markup.match(/aria-label="만들기"/gu)).toHaveLength(1);
    expect(() => renderToStaticMarkup(
      <BottomNavigation descriptor={descriptor} configuration={{ presentation: "bar" }} getHref={(item) => `/${item.id}`} renderIcon={() => null} leadingAction={<span />} />,
    )).toThrow("leadingAction requires capsule presentation");
  });

  it("groups TopBar tools as named buttons with hidden dividers", () => {
    const markup = renderToStaticMarkup(
      <TopBar
        title="더치페이"
        actions={(
          <TopBarActionGroup
            aria-label="미니앱 메뉴"
            actions={[
              { id: "more", accessibilityLabel: "더보기", onClick: () => undefined, renderIcon: ({ size }) => <svg data-size={size} /> },
              { id: "close", accessibilityLabel: "닫기", onClick: () => undefined, renderIcon: ({ size }) => <svg data-size={size} /> },
            ]}
          />
        )}
      />,
    );
    expect(markup).toMatch(/<div aria-label="미니앱 메뉴"[^>]*role="group"[^>]*class="hjm-top-bar-action-group"/u);
    expect(markup.match(/<button type="button" class="hjm-top-bar-action-group__action" aria-label="(더보기|닫기)"/gu)).toHaveLength(2);
    expect(markup.match(/<span aria-hidden="true" class="hjm-top-bar-action-group__divider"><\/span>/gu)).toHaveLength(1);
    expect(markup).toContain('data-size="20"');
  });
});
