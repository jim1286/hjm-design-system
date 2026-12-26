# Tabs

- 단계: 컴포넌트
- 상태: 배포
- 지원: Web · Native
- 적용: 1.12.1
- 검토일: 2026-10-18
- 근거: [Gooey navigation](../../gooey-navigation.md), `src/component-recipes.ts`(`tabsRecipe`), `src/behaviors.ts`(`tabsBehaviorDefaults`)
- 스토리북: `배포/컴포넌트/탐색/탭`, `배포/컴포넌트/탐색/선택 표시가 이어지는 탭`

## 언제 쓰나

같은 화면 안에서 **서로 다른 패널 여러 개 중 하나를 보여 줄 때** 쓴다. 프로필의 "게시물/좋아요",
설정의 "일반/알림"처럼 탭마다 패널이 따로 있고 화면 이동 없이 바뀌는 자리다.

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 같은 목록의 필터·보기 방식만 바꿈(패널이 하나) | [SegmentedControl](segmented-control.md) |
| 앱의 최상위 화면 이동 | [BottomNavigation](bottom-navigation.md), [Sidebar](sidebar.md) |
| 여러 개를 동시에 켜고 끔 | [ToggleGroup](toggle-group.md), [Chip](chip.md) |
| 순서가 있는 단계 진행 | [Steps](steps.md) |
| 접고 펼치는 여러 섹션 | [Accordion](accordion.md) |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `Tabs` | 기본 | `@hjmds/react`, `/navigation` | `@hjmds/react-native`, `/navigation`, `/top-bar` |
| `TabPanel` | 동반(패널을 Tabs 밖에 둘 때) | `@hjmds/react`, `/navigation` | `@hjmds/react-native`, `/navigation`, `/top-bar` |

## 최소 사용 예

```tsx
// Web
import { Tabs } from "@hjmds/react/navigation";

<Tabs
  label={t("profile.tabs")}
  value={tab}
  onValueChange={setTab}
  items={[
    { id: "posts", label: t("profile.posts"), panel: <PostList /> },
    { id: "likes", label: t("profile.likes"), panel: <LikeList /> },
  ]}
/>
```

```tsx
// Native
import { Tabs } from "@hjmds/react-native/navigation";

<Tabs
  label={t("profile.tabs")}
  defaultValue="posts"
  layout="fitted"
  items={[
    { id: "posts", label: t("profile.posts"), panel: <PostList /> },
    { id: "likes", label: t("profile.likes"), badge: "3", badgeAccessibilityLabel: t("profile.likesNew", { count: 3 }), panel: <LikeList /> },
  ]}
/>
```

## 축과 기본값

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `value`+`onValueChange` / `defaultValue` | 항목 `id`, `(value: string) => void`(Native는 `Value`) | 첫 활성 항목 | controlled는 둘 다 필수. 비제어에서도 `onValueChange`로 바뀐 값을 받는다 |
| `items[]` | Web `{ id, label: ReactNode, panel?, renderLeading?, disabled? }`, Native는 더해 `badge?`·`badgeAccessibilityLabel?`·`panelAccessibilityLabel?`(`label`은 `string`) | — (필수) | — |
| `renderLeading`(항목) | `(state: { selected, disabled, color, size }) => ReactNode` | — | `color`는 Web `"currentColor"`, Native 색 문자열 |
| `activationMode` | `manual` · `automatic` | `manual` | `manual`은 Web에서 방향키로 포커스만 옮기고 Enter/Space로 선택 |
| `mountPolicy` | `active` · `visited` · `always` | `active` | `active`는 선택된 패널만 mount |
| `panelMode` | `keyed` · `dynamic` | `keyed` | `dynamic`은 `mountPolicy="active"`일 때만 허용 |
| `size` | `medium` · `small` | `medium` | 최소 높이 48 · 44 |
| `layout` | `content` · `fitted` | `content` | `fitted`는 폭을 나눠 채움 |
| `overflow` | `scroll` · `clip` | `scroll` | — |
| `orientation` | `horizontal` · `vertical` | `horizontal` | — |
| `loop` | `boolean` | `true` | — |
| `indicator` | `underline` · `filled` | `underline` | 1.31.0 추가. `filled`는 선택 탭 뒤에 선택 면(`selection.background`) 알약을 깔고 글자를 `selection.content`로 바꾸며 목록 구분선을 없앤다. `slide`·`gooey`·`swipePosition`과 함께 쓰면 알약이 움직인다 |
| `appearance` | `standard` · `slide` · `gooey` | 미지정 시 프로필의 selectionMotion; 없으면 `slide` | 1.15.0 변경: `slide`는 2점 표시선 이동, `gooey`는 표시선 늘어남(3점 `tabsRecipe.gooeyIndicatorHeight`, 2026-12-23 미게시. 이전 6점은 기본 2점보다 너무 무거웠다). 명시 값 우선, 세로는 standard 유지 |
| `renderPanels` | `boolean` | `true` | `false`면 패널을 그리지 않는다. 패널을 라우터·스크롤 상태와 함께 따로 둘 때 `TabPanel`에 `tabsId`(Tabs의 `id`와 같게)·`activeValue`·`value`를 넘긴다 |
| `children`(Native) | `(selectedValue: Value) => ReactNode` | — | 항목 `panel` 대신 선택 값으로 패널을 그린다 |
| `TabPanel` | `{ tabsId, activeValue, children, mode?: "keyed", value, mountPolicy? }` 또는 `{ mode: "dynamic" }`, Native는 `label` 필수 | — | — |
| `layoutStyle` | `HjmCompositionStyleProp` | — | Tabs·TabPanel 루트 배치. Web·Native 모두. Native에서 `flexGrow: 1`로 높이를 주면 가로 탭 줄은 자기 높이를 지키고 패널이 남은 높이를 받는다(미게시, 2026-12-23) |
| Native `style`·`tabListStyle`, TabPanel `style` | 지원하지 않음 | — | 제거된 속성 — `layoutStyle` 또는 `size`·`layout`·`overflow`·`appearance`. 현재 공개 props에서 제거되었다 |

## 배치

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 크기 | 탭 높이 `medium` 최소 48, `small` 최소 44(`control.minTouchTarget`). 목록 아래 구분선 1(`border` 색), 선택 밑줄 2(`stroke.strong`, 라벨과 같은 본문색 `tabsRecipe.colors.indicator`) | `tabsRecipe.sizes`·`indicatorHeight`, `styles.css` `.hjm-tabs__tab` |
| 간격 | 좌우 안쪽 여백 `medium` `spacing.md` 16 · `small` `spacing.sm` 12, 탭 사이 `spacing.xs` 8, 아이콘과 라벨 사이 `spacing.xs` 8. Web 패널 위아래 여백 `spacing.md` 16 | `tabsRecipe`, `styles.css` `.hjm-tabs__list`·`.hjm-tabs__leading`·`.hjm-tabs__panel` |
| 순서·정렬 | 화면 상단(TopBar 아래)이나 섹션 머리에 가로로 놓고 패널이 바로 아래. 탭이 적고(2~4) 폭을 꽉 채워야 하면 `layout="fitted"`, 많거나 라벨 길이가 다르면 `content`. 세로(`orientation="vertical"`)는 Web에서 왼쪽 목록(최소 8rem)과 오른쪽 패널을 `spacing.md` 16 간격으로 나란히 두고 구분선이 목록 오른쪽에 선다 | `styles.css` `.hjm-tabs[data-orientation="vertical"]`, `react-native/src/navigation.tsx` |
| 고정·스크롤 | 기본 `overflow="scroll"`로 탭 목록이 가로 스크롤한다. 목록은 스크롤 영역 안에서 고정되지 않으며 상단에 붙여야 하면 제품이 sticky 영역에 넣는다 | `tabsRecipe.overflow`, `styles.css` `.hjm-tabs__list` |
| 좁은 폭·큰 글자 | 라벨은 줄바꿈하지 않는다(`white-space: nowrap`). 좁은 폭·큰 글자에서는 가로 스크롤로 받는다 | `styles.css` `.hjm-tabs__tab` |

Web의 가로 `overflow="scroll"`은 선택 변경뿐 아니라 목록 폭·라벨 크기 변경 후에도 선택된 탭을 목록 안으로 드러낸다.
포트폴리오의 데스크톱→모바일 폭 변경에서 선택된 발전 이력 탭이 가려진 사례(2026-10-20)를 수정한 동작이다.
페이지의 세로 위치와 선택값은 바꾸지 않으며, 사용자가 다른 탭을 찾아 목록을 직접 스크롤하는 동작은 유지한다.

```text
┌────────────────────────────────────┐
│ TopBar                             │
├────────────────────────────────────┤
│ [전체] [내 글] [저장] →(스크롤)    │ ← 최소 48, 사이 8
│  ━━━━                              │ ← 선택 밑줄 2 / 구분선 1
├────────────────────────────────────┤
│ 패널(Web 위아래 16)                │
└────────────────────────────────────┘
```

### 채운 선택 표시 (`indicator="filled"`)

선택 표시를 2점 밑줄 대신 선택 탭 전체를 채우는 알약으로 그린다. 값은 `tabsRecipe.indicators.filled`다.
알약 면 `selection.background`, 선택 글자 `selection.content`, 모서리 `radius.full`, 목록 구분선 없음.
Native는 `filled`일 때 탭 사이에 `tabsRecipe.gap` 8을 두어 이웃 알약이 붙지 않게 한다(Web 목록은 원래 8 간격).
움직이는 표시(`appearance="slide"`·`"gooey"`, `swipePosition`)와 함께 쓰면 알약이 탭 높이 그대로 라벨 뒤에서 이동한다.
앱 하단 탭이 현재 위치를 연한 알약으로 표시하는 제품에서 화면 안 탭도 같은 표시를 쓰려고 고른다.

```tsx
// Native
<Tabs label={t("sent.group")} layout="fitted" indicator="filled" value={tab} onValueChange={setTab} items={items} />
```

## 꼭 지킬 것

- `label`(탭 목록 이름)은 필수이고 비어 있으면 `TypeError`다. 항목 라벨과 함께 i18n 키로 넣는다.
- `items`가 비어 있으면 탭도 패널도 그리지 않는다. 항목이 있으면 `id`는 비지 않고 겹치지 않아야 하며, 활성 항목이 하나 이상 있어야 한다(위반 시 `TypeError`).
  Web controlled `value`가 비활성·없는 항목이면 `RangeError`다.
- 아이콘은 `renderLeading`으로 넣고 받은 `color`·`size`를 쓴다. 색을 직접 정하지 않는다.
- 탭을 바꿔도 화면 이동(뒤로 가기 대상)이 아니다. 주소에 남겨야 하면 제품이 controlled 값으로 동기화한다.
- 배치는 `layoutStyle`로 한다. Web 루트 `div` 속성(`className`·`style`)과 Native에서 제거된 `style`·`tabListStyle`로
  색·높이·인디케이터를 덮지 않는다.

## 플랫폼 차이

| 항목 | Web | Native |
| --- | --- | --- |
| 항목 `label` 타입 | `ReactNode` | `string` |
| 항목 배지 | 없음 | `badge`, `badgeAccessibilityLabel` |
| 패널 접근 이름 | 탭 라벨로 연결(`aria-labelledby`) | 항목 `panelAccessibilityLabel`, `TabPanel`은 `label` 필수 |
| 패널 렌더 함수 | 없음 | `children(selectedValue)` |
| 키보드 | 방향키·Home·End로 탭을 옮긴다. Alt·Ctrl·⌘를 함께 누른 방향키·Home·End는 브라우저 몫이다(Alt+← 뒤로 가기 등) | 해당 없음 |
| 값 타입 | `string` | 제네릭 `Value extends string` |
| ref | `forwardRef`(`div`) | 없음 |
| import 경로 | `/navigation` | `/navigation`, `/top-bar` |

## 함정

- `indicator="filled"`는 선택 표시만 바꾼다. 같은 목록의 필터처럼 패널이 하나뿐이면 Tabs가 아니라 [SegmentedControl](segmented-control.md)(`pills`)이다.

- 2026-10-07 [Animated Tabs 대조](../../../../../docs/plans/aceternity-interaction-adoption-2026-10-07.md)에서
  선택 표시의 이동과 겹친 패널의 이동을 구분했다. 현재 `appearance="gooey"`는 표시선만 늘어나며,
  패널을 겹쳐 복제하거나 순서를 바꾸지 않는다. 1.15.0 변경 후속 구현에서
  `appearance`를 생략하면 `designProfile.interactions.selectionMotion="slide"`가 일반 이동선으로
  연결된다. 명시 `standard`는 이동을 끄고 명시 `gooey`만 늘어남을 고른다. `slide`와 `gooey`를
  같은 의미로 간주하지 않는다. 전환 표현이 필요하면 [ContentTransition](content-transition.md)의
  단일 콘텐츠 전환과 Tabs의 `mountPolicy`·`panelMode`를 함께 검토한다. 프로필이 탭·패널 수명을
  자동 결정하거나 active 패널의 unmount 후 로컬 초안을 보존한다고 안내하지 않는다.

- Native `Tabs`는 예전 `options` prop을 받으면 `TypeError`("options was removed")를 던진다. `items`로 옮긴다.
- 외부 `TabPanel`을 쓸 때 Tabs에 `id`를 주지 않으면 Web은 생성 id를 써서 `tabsId`를 맞출 수 없다.
  `id`를 명시하고 같은 값을 `TabPanel tabsId`에 넘긴다.

## 가로 페이저와 연속 밑줄 연결 (npm 1.21.0)

실제 페이저의 소수 index를 `swipePosition`에 발행한다. 별도 state 갱신 없이 기존
측정된 탭 밑줄만 따라간다. 첫 항목은 0, 두 번째로 절반 이동하면 0.5다. 패널 선택은
페이지가 정착했을 때 `onValueChange`와 동일한 제품 상태로 확정하고, 탭 활성화에서는
제품 페이저를 해당 index로 이동한다. 이 옵션은 페이지 제스처를 가로채지 않는다.
세로 Tabs는 무시한다. source의 `subscribe`는 반드시 unsubscribe 함수를 반환한다.

```tsx
// Web
<Tabs label={t("pages")} items={items} value={selected} onValueChange={selectAndScrollPager}
  swipePosition={{ get: () => pager.index, subscribe: listener => pager.onPosition(listener) }}
  renderPanels={false} />
```

```tsx
// Native: pager.onScroll/position 이벤트를 같은 source에 연결한다.
<Tabs label={t("pages")} items={items} value={selected} onValueChange={selectAndScrollPager}
  swipePosition={{ get: () => pager.index, subscribe: listener => pager.onPosition(listener) }}
  renderPanels={false} />
```

source 객체는 렌더마다 바꾸지 않도록 `useMemo` 또는 제품 어댑터의 안정 인스턴스를
사용한다. source는 시각적 위치만 전달하므로 접근성·키보드 선택을 대신하지 않는다.

## 근거

- 채운 선택 표시: 2026-10-18 다에리 둥지 화면의 보낸 편지·모음 탭. 앱 하단 탭은 현재 위치를 연한 알약으로 보이는데 화면 안 탭만 밑줄이라 다른 제품처럼 보였다.

### 진한 브랜드 선택 — 개발 소스, 미게시 (2026-10-21)

다에리·스핀트의 선택 배경이 너무 옅다는 사용자 피드백에 따라 `indicator="solid"`로 선택 탭을 `primary`로 채우고 글자·아이콘에 `onPrimary`를 쓴다. 기존 `filled`는 옅은 선택을 유지한다.

### 기본 선택 면

`indicator="filled"`는 neutral `selection.background`/`selection.content`를 쓴다.
정적·slide·gooey의 이동 배경도 같은 역할이며 `solid`는 명시적 `primary`/`onPrimary` 강조다.
