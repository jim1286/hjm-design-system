# TopBar

- 단계: 컴포넌트
- 상태: 배포
- 지원: Web · Native
- 적용: 1.12.1
- 검토일: 2026-12-07
- 근거: [화면 제목과 마지막 행동](../../screen-chrome.md), [NavigationBar](../../navigation-bar.md), `src/component-recipes.ts`(`topBarRecipe`)
- 스토리북: `배포/컴포넌트/탐색/상단 탐색 막대`, `배포/컴포넌트/탐색/검색·메뉴가 있는 상단 바`, `배포/컴포넌트/탐색/내비게이션 바`

## 언제 쓰나

2026-10-18 전사 기준: 하단 탭·상단 탐색과 중복되는 최상위 화면명은 생략한다. 탐색이 필요하면 제목 없이 `leading`에 HJM 탐색 컨트롤, `actions`에 아이콘 도구를 두고 `ScreenLayout.header`에 연결한다. 상세 대상·하위 작업 제목은 식별에 필요하고 본문과 중복되지 않을 때 유지한다. 제목만 있는 빈 행을 남기지 않으며, 내용·탐색·뒤로가기·도구가 모두 없으면 TopBar 자체를 렌더하지 않는다. [선택 기준](../SELECTION.md)을 따른다.

화면 맨 위에 붙는 **크롬**에 쓴다. 뒤로가기·닫기(`exit`), 짧은 화면 이름(`title`), 소수의 행동
(`actions`/`trailing`)을 담는다. 스크롤과 무관한 자리이며 safe area 위쪽 여백을 처리한다.

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 본문 첫 블록의 제목·설명(스크롤과 함께 움직임) | [Top](top.md) |
| 최상위 route 전환 탭 | [BottomNavigation](bottom-navigation.md) |
| 웹 사이드 탐색 | [Sidebar](sidebar.md) |
| 화면 하단 주 행동 | [BottomCTA](bottom-cta.md) |
| 행동이 많아 줄에 다 안 들어감 | 하나만 남기고 [Menu](menu.md)로 묶는다 |

Top과 TopBar의 구분: TopBar는 고정 크롬(이동·화면 이름·액션), [Top](top.md)은 그 아래 본문의 첫 제목이다.
브랜드·탐색 항목·검색/계정이 여러 개 들어가는 사이트 헤더는 TopBar가 아니라 `NavigationBar`다.

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `TopBar` | 기본 | `@hjmds/react`, `/top-bar` | `@hjmds/react-native`, `/navigation`, `/top-bar` |
| `TopBarAction` | 동반(아이콘 위 짧은 라벨 행동) | — | `@hjmds/react-native`, `/navigation`, `/top-bar` |
| `TopBarActionGroup` | 동반(끝 열 도구 2~3개를 한 알약으로 묶음, 미게시 2026-12-07) | `@hjmds/react`, `/top-bar` | `@hjmds/react-native`, `/navigation`, `/top-bar` |
| `NavigationBar` | 확장(사이트 탐색 다중 슬롯 조합) | `/navigation-bar` | `/navigation-bar` |

## 최소 사용 예

```tsx
// Web
import { TopBar } from "@hjmds/react/top-bar";

<TopBar
  title={t("settings.title")}
  exit={{ kind: "back", label: t("common.back"), onClick: goBack }}
/>
```

```tsx
// Native
import { TopBar, TopBarAction } from "@hjmds/react-native/top-bar";

<TopBar
  title={t("settings.title")}
  safeAreaTop={insets.top}
  exit={{ kind: "back", label: t("common.back"), onPress: goBack }}
  actions={<TopBarAction label={t("common.save")} onPress={save}><SaveIcon /></TopBarAction>}
/>
```

## 축과 기본값

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `safeAreaTop` | 0 이상 유한수 | 0 | Web은 `env(safe-area-inset-top)`과 큰 값을 쓴다 |
| `headingLevel` | 1~6 | 1 | Web만. 페이지 구조에 맞춘다 |
| `onTitleClick`(Web) | `(event: MouseEvent<HTMLButtonElement>) => void` | — | 제목을 버튼으로 만든다 |
| `onTitlePress`(Native) | `(event: GestureResponderEvent) => void` | — | 제목을 버튼으로 만든다 |
| `subtitle` | `string` | — | 2026-10-18 사용자 결정으로 표시하지 않는다. 기존 호출의 타입 호환용으로만 유지하며 다음 major 정리에서 제거한다. 필요한 문맥은 본문에 둔다 |
| `titleLeading` | `ReactNode` | — | 제목 앞 작은 시각 요소 |
| `centered` | `boolean` | `true` | 제목 가운데 정렬(기본). `false`면 왼쪽 정렬 |
| `exit` | `{ kind: "back" \| "close"; label; onClick(Web) \| onPress(Native); disabled? }` | — | 화면 나가기를 시작 쪽 아이콘 버튼으로 고정한다(글자 없음, `label`은 보조기술 이름). `leading`과 함께 주면 `TypeError`. [ScreenLayout `exit`](screen-layout.md)과 같은 버튼. 2026-10-17 추가, 미게시 |
| `leading` / `actions`(별칭 `trailing`) | `ReactNode` | — | `actions`·`trailing`은 둘 중 한 이름만 쓴다. 뒤로·닫기는 `leading`으로 만들지 않고 `exit`을 쓴다 |
| `layoutStyle` | `HjmCompositionStyleProp` | — | 루트 배치. Web·Native 모두 |
| Native `style`·`leadingStyle`·`titleStyle`·`trailingStyle` | 지원하지 않음 | — | 제거된 속성 — `layoutStyle` 또는 `centered`. 현재 공개 props에서 제거되었다 |
| `TopBarAction` `intent` | `button` · `link` | `button` | `button`은 `onPress: (event) => void`, `link`는 `destination` + `onNavigate?: (destination: LinkDestination) => void \| Promise<void>` 또는 `renderLink` |
| `TopBarAction` `labelVisibility` | `visible` · `accessibility-only` | `visible` | — |
| `TopBarAction` `layoutStyle` | `HjmCompositionStyleProp` | — | `style`·`labelStyle`은 제거된 속성 |
| Native `TopBarAction` `renderAction`·`renderLink` | 렌더 콜백 | — | 전달받은 control props의 `style`·접근성·동작은 정식 host 입력이다. 이를 host에 그대로 연결하며 제거된 소비자 override prop과 구분한다 |
| `NavigationBar` | `label`·`brand`·`children` 필수, `actions` 선택 | — | Web만 `layoutStyle`도 받는다 |

## 배치

NavigationBar의 Native 프레임 모서리는 Provider의 `tokens.radius.xl`을 읽는다. 기존 불투명 semantic 표면과 목적지·행동 슬롯을 유지한다.

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 크기 | 최소 높이 `control.barHeight` 52 + 위쪽 안전 영역. Web은 `max(env(safe-area-inset-top), safeAreaTop)`을 위 여백으로, Native는 `safeAreaTop`을 `paddingTop`과 `minHeight`(52 + `safeAreaTop`)에 더한다. 좌우 열 최소 폭 `control.buttonHeight.small` 36, Native `TopBarAction` 최소 36×36 | `topBarRecipe.minHeight`·`sideMinWidth`·`action`, `.hjm-top-bar` |
| 간격 | 좌우 여백 `spacing.md` 16, 슬롯 사이·슬롯 안 행동 사이 `spacing.xxs` 4. `NavigationBar`는 바 안쪽 여백 `spacing.sm` 12를 브랜드 시작과 끝 행동에 똑같이 쓰고 브랜드에 별도 inset을 두지 않는다(Web·Native). `TopBarAction` 아이콘–라벨 `spacing.xxs` 4, 좌우 여백 4. 배경 `canvas` | `topBarRecipe.paddingHorizontal`·`gap`·`action` |
| 순서·정렬 | 세 열: `leading`(뒤로·닫기) · 제목 · `actions`(끝 정렬). `centered`(기본 `true`)는 남은 제목 영역 안에서 가운데 정렬. 왼쪽 정렬은 `centered={false}`로 고른다. 행동은 1~2개만 끝 열에, 넘치면 하나만 남기고 [Menu](menu.md)로 묶는다. 주 행동(저장·완료)은 끝 열의 마지막 | `.hjm-top-bar` grid, Native `TopBar` |
| 고정·스크롤 | 화면 맨 위, 스크롤 영역 **밖**에 둔다. TopBar 자체는 `position: sticky`/고정을 걸지 않으므로 화면 골격이 그 아래에 스크롤 영역을 둬야 고정된다. 바로 아래 본문 첫 블록은 [Top](top.md) | `.hjm-top-bar`(position 없음) |
| 좁은 폭·큰 글자 | 글자 배율 ≥ `largeTextThreshold` 1.6: Web은 첫 행 leading·행동, 둘째 행 제목(시작 정렬, 위아래 `spacing.xs` 8). Native는 첫 행 leading+제목, 둘째 행 행동(끝 정렬, 줄바꿈 허용) | `.hjm-top-bar[data-large-text]`, `react-native/src/navigation.tsx` `TopBar` |

```text
기본                                   큰 글자 Web               큰 글자 Native
┌──────────── safe area ───────────┐   ┌──────────────────────┐   ┌──────────────────────┐
│ [<]        화면 이름       [⋯][✓]│   │ [<]           [⋯][✓] │   │ [<] 화면 이름        │
└──────────────────────────────────┘   │ 화면 이름            │   │          [⋯][✓]      │
  leading 36+  title(1fr)  actions 36+ └──────────────────────┘   └──────────────────────┘
───────────── 아래부터 스크롤 영역 ─────────────
```

## 묶은 끝 도구 (`TopBarActionGroup`, 미게시)

2026-12-07 유틸버스 미니앱 실행 화면: 끝 열의 "더보기 | 닫기"가 한 알약 안에 구분선으로 나뉘어 있다.
낱개 IconButton 둘로는 이 묶음을 표현할 수 없어 제품이 알약을 직접 그리던 자리를 HJM이 소유한다.

```text
┌──────────────────────────────────────────────┐
│ [▣] 더치페이                    ( ⋯ │ ✕ )    │   ← actions 슬롯, 끝 정렬
└──────────────────────────────────────────────┘
                                   ↑ 높이 36 · radius.full · 각 칸 최소 폭 44 · 구분선 1×16
```

| 영역 | 값 | 근거 |
| --- | --- | --- |
| 알약 | 높이 `control.buttonHeight.small` 36, `radius.full`, 좌우 `spacing.xxs` 4, `surface.default` 면 + `border.default` hairline. 회색 채움이 아니라 canvas 면+테두리다(2026-09-29 canvas 토큰 결정) | `topBarRecipe.actionGroup` |
| 칸 | 최소 폭 `control.minTouchTarget` 44, 터치 확장 0(2026-10-21 상단 도구 기준과 같음), 아이콘 `glyph.sm` 20 · 선 굵기 2 · `content.primary` | `actionGroup.segmentMinWidth`·`hitSlop`·`glyph`·`iconStrokeWidth` |
| 구분선 | `border.default` 1×16, 보조기기에서 숨김 | `actionGroup.divider` |
| 개수 | 2~3개, id 중복 금지, 칸마다 `accessibilityLabel` 필수. 1개면 일반 IconButton, 4개 이상이면 Menu로 묶는다 | `validateTopBarActionGroup` |
| 보이는 값 | 선택 `label`: 아이콘 뒤의 짧은 값(잔액 "9,999" 등). 그 칸만 좌우 `spacing.sm` 8, 아이콘과 간격 `spacing.xxs` 4, `label` 글자·고정폭 숫자. 보조기기는 `accessibilityLabel`을 읽으므로 그 안에 값을 문장으로 넣는다. 2026-12-17 유틸버스: 뚝딱권 개수와 ✕를 실행 화면의 "··· │ ✕"처럼 한 알약으로 묶었다 | `actionGroup.labeledSegment` |

```tsx
// Native
import { TopBar, TopBarActionGroup } from "@hjmds/react-native/top-bar";
import { Ellipsis, X } from "lucide-react-native";

<TopBar
  centered={false}
  title={app.name}
  titleLeading={<AppIconTile app={app} />}
  safeAreaTop={insets.top}
  actions={(
    <TopBarActionGroup
      accessibilityLabel={t("miniapp.menu")}
      actions={[
        { id: "more", accessibilityLabel: t("common.more"), onPress: openMore, renderIcon: ({ color, size, strokeWidth }) => <Ellipsis color={color} size={size} strokeWidth={strokeWidth} /> },
        { id: "close", accessibilityLabel: t("common.close"), onPress: close, renderIcon: ({ color, size, strokeWidth }) => <X color={color} size={size} strokeWidth={strokeWidth} /> },
      ]}
    />
  )}
/>
```

Web은 같은 `actions`에 `onPress` 대신 `onClick`을 주고 그룹 이름은 `aria-label`로 준다. 루트는 `role="group"`, 각 칸은
`<button aria-label>`이다. 뒤로·닫기만 있는 화면은 이 묶음 대신 `exit`을 쓴다. 이 묶음의 닫기는 화면 나가기가 아니라
미니앱 같은 실행 중인 내용 닫기처럼 다른 도구와 한 묶음일 때만 쓴다.

## 상단 도구의 공통 크기

2026-10-21 오늘야구 홈의 축소 시안 승인에 따라, 상단 도구는 Web·Native 모두 `size="small"`(36), `hitSlop={0}`을 명시한다. 아이콘은 36×36, 글자 버튼은 높이 36과 문구 폭을 사용한다. 인접 도구는 `Stack gap="xxs"`(4)로 묶고 `edge` 음수 여백을 주지 않는다. Native `TopBarAction`은 recipe에서 최소 36과 확장 0을 직접 읽는다. 명시적으로 표시하는 라벨 등 콘텐츠가 크면 필요한 만큼 높이가 늘어난다. 나가기(`exit`)만은 2027-01-01부터 그림이 화면 여백에서 시작하도록 HJM이 스스로 맞추므로 제품은 여백을 주지 않는다.

제품 앱·웹 Provider는 `minimumVisualTarget={false}`로 설정해 작은 버튼이 44로 다시 커지는 것을 막는다. HJM의 선택 가능한 Provider 기능은 유지한다. 일반 본문·하단 행동 묶음의 8 간격과 작은 버튼 기본 터치 확장은 유지하며, 상단의 탭·필터·입력칸·내비게이션 링크는 각자의 계약을 따른다.

## 꼭 지킬 것

- `actions`와 `trailing`은 같은 슬롯의 두 이름이다. 둘을 함께 주면 `TypeError`다.
- `title` 없이 `titleLeading`·`onTitleClick`/`onTitlePress`·`titleAccessibilityLabel`을 주면 `TypeError`다.
- 이동은 슬롯 안의 Link(Native는 `intent="link"`)로, 제목 클릭은 실제 버튼으로 표현한다.
- 화면 이름·행동 라벨은 i18n 키로, 아이콘은 제품 소유다. 높이·간격·제목 색은 recipe가 정한다.
  배치는 `layoutStyle`로만 하고 Native에서 제거된 슬롯 스타일로 덮지 않는다.
- 큰 글자에서 Native는 슬롯 구조를 다시 만들어 슬롯 안 로컬 상태·포커스가 초기화될 수 있다.
  유지할 상태는 TopBar 밖에 둔다.
- `NavigationBar`는 `label`(빈 문자열이면 throw)·`brand`·`children` 필수, `actions` 선택이다.
  메뉴·검색 동작은 그 안의 [Menu](menu.md)·[SearchField](search-field.md)가 소유한다.

## 플랫폼 차이

| 항목 | Web | Native |
| --- | --- | --- |
| 루트 | `div`(Dialog 안에서도 landmark를 추가하지 않음), ref·HTML 속성 전달 | `accessibilityRole="toolbar"` `View`, ref 없음 |
| 제목 접근성 | `h1`~`h6` | `accessibilityRole="header"`, `titleAccessibilityHint`(`onTitlePress` 필수) |
| 슬롯 스타일 | `className`·`style`, 배치는 `layoutStyle` | 배치는 `layoutStyle`(`style`·`leadingStyle`·`titleStyle`·`trailingStyle`은 제거된 속성) |
| 큰 글자 | CSS가 제목을 다음 행으로 | 글자 배율이 `largeTextThreshold` 이상이면 leading+제목 행 아래에 행동 행 |
| 행동 컴포넌트 | 일반 `IconButton`·`Link` | `TopBarAction`(아이콘 + 선택적 마이크로 라벨, 최소 36pt) |
| 묶은 도구 | `TopBarActionGroup`(`onClick`, `aria-label`) | `TopBarActionGroup`(`onPress`, `accessibilityLabel`) |
| `NavigationBar` 배경 | 지원 시 blur + 92% 불투명 | 불투명 surface(blur 없음) |

### 제품 제어를 중앙에 넣기

`titleContent`는 제목 자리에 제품 상태 칩 같은 독립 제어를 넣는 공개 슬롯이다.
배치·중앙 정렬은 TopBar가 맡고 제품은 제어의 데이터·접근성 이름·행동만 연결한다.
`title`, `subtitle`, `titleLeading`, 제목 클릭/접근성 props와 함께 쓰지 않는다.
실행 미리보기의 펼침 칩을 앱이 자체 헤더로 다시 조립하던 문제를 없애기 위해 추가했다.
색은 기존 provider의 브랜드/semantic palette 범위로 연결한다.

## 근거

- NavigationBar 양끝 여백: 2026-10-17 정렬 실측(Web 1280). 브랜드에 `spacing.xs` 8이 더해져 시작 21, 끝 행동 13으로 비대칭이었다. Native 브랜드에는 추가 inset이 없었다. Web 브랜드 inset을 없앤 뒤 양끝 13/13으로 측정됐다.

### 장면과 배경 연결 (checkout 변경·미게시)

`surface="transparent"`는 Web/Native에서 상단 바의 배경만 투명하게 한다. 기본값 `default`는 기존 canvas 배경이다.
상태바와 본문 장면 사이에 별도 색 띠가 생기는 경우 부모가 같은 장면의 윗색/배경을 제공하고 `ScreenLayout.header`에 연결한다.
바의 배치·높이·행동·터치 영역은 HJM을 유지한다. 제품별 배경색을 layoutStyle로 덮지 않는다.
다에리 둥지의 하늘색 상태바와 장면 사이에 짙은 헤더 띠가 생긴 2026-10-20 사용자 지적을 반영했다.
