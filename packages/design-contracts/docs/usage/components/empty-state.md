# EmptyState

- 단계: 컴포넌트
- 상태: 배포
- 지원: Web · Native
- 적용: 1.12.1
- 검토일: 2026-10-07
- 근거: [Result와의 경계](../../result.md#emptystate와의-경계), [ContentState 범위 축](../../content-state.md), recipe `emptyStateRecipe`(`src/component-recipes.ts`)
- 스토리북: `배포/컴포넌트/상태와 알림/빈 상태`

## 언제 쓰나

목록이 비었거나 검색 결과가 0건이라 **아직 없음**을 알릴 때 쓴다. 조건이 바뀌면 다시 채워질 자리이고,
사용자는 그 화면에 머물며 필터를 바꾸거나 첫 항목을 만든다. 상태 tone은 없고, 아이콘은 옅은 브랜드 원판 위 브랜드색이다.

처음 쓰는 사람에게는 아이콘보다 `preview`가 낫다. 이 자리에 쌓일 행을 한두 개 흐리게 보여 주면 무엇이 생길지 글 없이 안다.
검색 0건이나 이미 써 본 목록에는 쓰지 않는다. 실제 결과로 오해한다.

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 흐름이 끝남(결제 성공·실패 등) | [Result](result.md) |
| 불러오는 중 | [Skeleton](skeleton.md), [Spinner](spinner.md) |
| 화면은 그대로 두고 알릴 문제 | [Notice](notice.md) |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `EmptyState` | 기본 | `@hjmds/react`, `/feedback` | `@hjmds/react-native`, `/feedback` |

## 최소 사용 예

```tsx
// Web
import { Button } from "@hjmds/react/actions";
import { EmptyState } from "@hjmds/react/feedback";

<EmptyState
  icon={<InboxGlyph />} // 제품 소유 아이콘
  title={t("inbox.empty.title")}
  description={t("inbox.empty.description")}
  action={<Button tone="secondary" onClick={compose}>{t("inbox.empty.compose")}</Button>}
/>
```

```tsx
// Native
import { Button } from "@hjmds/react-native/actions";
import { EmptyState } from "@hjmds/react-native/feedback";

<EmptyState
  icon={glyph => <Inbox {...glyph} />} // Lucide
  title={t("inbox.empty.title")}
  description={t("inbox.empty.description")}
  action={<Button tone="secondary" onPress={compose}>{t("inbox.empty.compose")}</Button>}
/>
```

## 축과 기본값

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `density` | `compact` · `regular` | `regular` | `compact`는 세로 여백이 작고 남은 공간을 채우지 않는다 |
| `align`(Native) | `center` · `upper` | `center` | `upper`는 `regular`일 때 내용을 위쪽(1:3 여백)에 둔다 |
| `announcement`(Native) | `none` · `polite` · `assertive` | `none` | 상태가 바뀌어 빈 화면이 새로 나타날 때만 켠다 |
| `titleRole`(Native) | 접근성 role | `"header"` | Web은 항상 `role="status"`로 그린다 |
| `title` | Web `ReactNode`(필수) · Native `string` | — | — |
| `description` | Web `ReactNode` · Native `string` | — | — |
| `action` | `ReactNode`(Button 하나) | — | 콜백은 Button의 `onClick`·`onPress`가 갖는다 |
| `icon` | Web `ReactNode`(Lucide 하나) · Native `({ size, color }) => ReactNode` | — | 64 원판(`emptyStateRecipe.icon.plate`) 위 아이콘. 크기 28과 색은 HJM이 정한다. 접근성에서 숨김. Native는 미게시 |
| `preview` | `ReactNode`(예시 행 1~2개) | — | 첫 사용 안내. 불투명도 0.5, 누를 수 없고 접근성에서 숨김. 미게시 |
| `illustration` | `ReactNode` | — | 자체 크기를 가진 제품 그림(원판 없음). 아이콘 하나는 `icon`을 쓴다. Web은 2027-01-01에 더했다: `icon`에 넣은 96 캐릭터가 64 원판을 넘쳐 제목을 덮었다. Web 미게시 |
| `layoutStyle` | 배치 전용 style | — | 루트 배치. Native `style`·`illustrationStyle`·`titleStyle`·`descriptionStyle`·`actionStyle`은 제거된 속성 |

EmptyState 자체에는 콜백 prop이 없다. 2026-10-07 기존 예제의 생성 버튼에 동작이 없음을 확인해
양 기본 스토리를 예시 생성 → 검색 0건 → 검색어 지우기 → 목록 복구로 연결했다. 이 데이터는
메모리에만 존재한다. 검색·필터 화면 전체가 필요하면 [SearchScreen](../screens/common-search.md)을 쓴다.

## 배치

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 크기 | Native 그림 슬롯은 최소 `glyph.lg`(28) 폭·높이를 확보하고 큰 일러스트의 자체 크기를 존중한다. Web 그림 슬롯은 콘텐츠 크기 그대로다. 세로 여백: `compact` `spacing.xl`(24). `regular` `spacing.xxxl`(40, 두 플랫폼) | `component-recipes.ts` `emptyStateRecipe`, `styles.css` `.hjm-empty-state` |
| 간격 | 그림·제목·설명 사이 `spacing.xs`(8), 설명과 동작 버튼 사이 `actionGap` `spacing.md`(16, 2026-12-07: 8이면 버튼이 본문의 셋째 줄처럼 붙었다), 좌우 여백 `spacing.xl`(24) | `component-recipes.ts` `emptyStateRecipe` |
| 순서·정렬 | 위→아래 순서는 예시 행 또는 그림 → 제목 → 설명 → 행동이고 가운데 정렬이다. 행동은 Button 하나(`tone="secondary"` 또는 `primary`)를 내용 폭만큼 둔다 | `react-native/src/feedback.tsx` `EmptyState` |
| 고정·스크롤 | 비어 있는 목록·검색 결과 영역 **안**에 둔다. 위 TopBar·검색칸·필터는 그대로 남기고 그 아래 내용 영역만 EmptyState로 바꾼다. `regular`는 flex 부모의 남은 높이를 채우고(Web `flex-grow: 1`, Native `flexGrow: 1`) 세로 가운데에 놓는다. 높이가 내용만큼인 부모에서는 늘어나지 않는다. `align="upper"`는 위:아래 빈 공간을 1:3으로 나눠 내용이 위쪽에 온다. 화면 하단 고정 행동이 필요하면 [BottomCTA](bottom-cta.md)로 따로 둔다 | `react/src/styles.css` `.hjm-empty-state`, `react-native/src/feedback.tsx` `EmptyState` |
| 좁은 폭·큰 글자 | 카드·시트 안처럼 높이가 작은 자리는 `compact`(채우지 않음)를 쓴다 | `react-native/src/feedback.tsx` `EmptyState` |

```text
┌──────────────────────────┐
│ TopBar / 검색칸 (그대로)  │
├──────────────────────────┤
│                          │ ← flexGrow 1(upper: 위 1)
│          (그림)           │
│          제목             │  gap xs 8
│          설명             │
│        [첫 항목 만들기]    │
│                          │ ← (upper: 아래 3)
└──────────────────────────┘
```

## 꼭 지킬 것

- 외부 라이브러리가 권한·실패·성공까지 EmptyState라고 불러도 HJM의 의미 경계를 유지한다.
  부분 실패는 Notice, 끝난 결과는 Result다. 기기 권한과 서비스 접근 권한을 같은 복구 행동으로 연결하지 않는다.
  2026-10-07 Primer/PatternFly 대조에서 이름보다 사용자 다음 행동을 기준으로 흡수하기로 했다.
- 첫 표시부터 있던 빈 화면은 조용히 둔다(Web `aria-live="off"`, Native `announcement="none"`).
  검색 후 0건으로 바뀔 때는 Web 기본 status, Native `announcement="polite"`로 알리며 입력 초점을 빼앗지 않는다.

- 제목·설명·행동 문구는 i18n 키로 넣는다. "검색 0건"과 "아직 만든 것 없음"은 다른 문구로 구분한다.
- 다음 행동이 있으면 `action`에 Button 하나를 둔다. 아이콘·일러스트는 장식이라 접근성에서 숨겨진다.
- Native는 `title`·`description`·`accessibilityLabel` 중 하나는 있어야 한다. 모두 없으면 `TypeError`를 던진다.
- 일러스트·아이콘 자산과 자체 크기는 제품 소유다. 큰 그림은 `illustration` 노드 안에서 크기를 지정한다. EmptyState의 제목·설명 색은 recipe가 정하며 제거된 `illustrationStyle`로 프레임을 덮지 않는다.
- 배치는 `layoutStyle`로 한다. Native 슬롯 style(`style`·`illustrationStyle`·`titleStyle`·`descriptionStyle`·`actionStyle`)은
  제거된 속성이다 — 배치는 `layoutStyle`, 외형은 `density`·`align`으로 옮긴다.

## 플랫폼 차이

| 항목 | Web | Native |
| --- | --- | --- |
| 아이콘 | `icon`(ReactNode) | `icon`(`({ size, color }) => ReactNode`) |
| 그림 | `illustration` 자체 크기 | `illustration` 자체 크기, 최소 `glyph.lg` |
| `title` | 필수, ReactNode | 선택, string |
| `description` | ReactNode | string |
| 정렬·알림 | 없음 | `align`, `announcement`, `accessibilityLabel`, `titleRole` |
| 배치 | `layoutStyle`(그 밖에 `className`과 div 속성) | `layoutStyle`(슬롯 style 다섯 개는 제거된 속성) |

2026-10-18 사용자 결정: 제목과 보조 설명 모두 `body`(기본 14, 줄 높이 20)를 사용한다. 화면·부분 영역의 크기나 Web 부모의 큰 글자 스타일에 따라 빈 상태 문구를 키우지 않는다. 공통 화면·구성의 `empty` 상태도 같은 기준이다. Spint의 부분 빈 상태가 제목 크기로 커진 문제와 Web의 부모 글자 상속·Native 설명 12의 차이를 함께 정리했다.

2026-10-20 Native 행동 영역은 본문 폭을 확보하고 일반 버튼은 가운데에 둔다. `action`에 세로 버튼 묶음을 넣으면 묶음과 버튼에 `width: "100%"`/`fullWidth`를 사용한다. 비행중 빈 화면에서 내용 기반 부모와 백분율 자식의 순환 폭 계산으로 버튼 폭과 중앙 정렬이 달라진 문제를 수정했다(개발 소스, 미게시).
