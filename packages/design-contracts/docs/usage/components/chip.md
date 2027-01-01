# Chip

- 단계: 컴포넌트
- 상태: 배포
- 지원: Web · Native
- 적용: 1.12.1
- 검토일: 2026-10-06
- 근거: [Tag와의 경계](../../tag.md#chip과의-경계), recipe `chipRecipe`(`src/component-recipes.ts`), behavior `chip`
- 스토리북: `배포/컴포넌트/입력/선택 칩`

## 언제 쓰나

누를 수 있는 작은 pill이다. 필터 줄(여러 개 켬), 정렬·범위처럼 하나만 고르는 칩 줄, 추천 검색어처럼
누르면 바로 행동하는 칩에 쓴다. 선택 상태는 항상 제품이 들고 있다(숨은 내부 상태가 없다).

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 누를 수 없는 분류·속성 라벨 | [Tag](tag.md) |
| 개수·상태 표시 | [Badge](badge.md) |
| 줄 단위 선택지와 설명 | [CheckboxGroup](checkbox-group.md), [RadioGroup](radio-group.md) |
| 같은 폭의 구간 전환 | [SegmentedControl](segmented-control.md) |
| 사용자가 값을 입력해 칩을 만듦 | [TagsInput](tags-input.md) |
| 일반 텍스트 행동 | [Button](button.md) |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `Chip` | 기본 | `@hjmds/react`, `/selection` | `@hjmds/react-native`, `/inputs` |

## 최소 사용 예

```tsx
// Web
import { Chip } from "@hjmds/react/selection";

<Chip
  label={t("feed.filter.photo")}
  selectionMode="multiple"
  selected={filters.has("photo")}
  onSelectedChange={(next) => toggleFilter("photo", next)}
/>
```

```tsx
// Native
import { Chip } from "@hjmds/react-native/inputs";

<Chip
  label={t("feed.filter.photo")}
  selectionMode="multiple"
  selected={filters.has("photo")}
  onPress={(next) => toggleFilter("photo", next)}
/>
```

## 축과 기본값

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `selectionMode` | `action`(버튼) · `single`(radio 역할) · `multiple`(checkbox 역할) | `action` | `single`·`multiple`이면 `selected`가 필수이고, `action`이면 `selected`를 줄 수 없다 |
| `selected` | `boolean` | — | 제어 전용. Chip은 내부 선택 상태를 두지 않는다 |
| `selectionTone` | `neutral` · `brand` | `neutral` | `single`·`multiple` 전용. 호환을 위해 남긴 값으로, 고른 칩은 두 값 모두 `primary` 판에 `onPrimary` 글자다 |
| Web `onSelectedChange` | `(selected: boolean) => void` | — | 선택 칩에서 필수. 다음 상태(`!selected`)를 받는다 |
| Web `onPress` | `(event: MouseEvent<HTMLButtonElement>) => void` | — | 선택 사항. `event.preventDefault()`면 `onSelectedChange`를 부르지 않는다 |
| Native `onPress` | 행동 칩 `(event: GestureResponderEvent) => void` · 선택 칩 `(selected: boolean, event: GestureResponderEvent) => void` | — | 필수 |
| `size` | `small` · `medium` | `small` | — |
| `renderSelectionIndicator` | `(props: { selected: boolean; color: string; size: number }) => ReactNode` (Web `color`는 `"currentColor"`) | 체크 표시 | 선택되면 붙는 체크 표시를 바꾼다 |
| `leading` · `trailing` | `ReactNode` | — | 장식이다(접근성 트리에서 숨는다). 의미는 `label`에 담는다 |
| `layoutStyle` | margin·width·flex·`alignSelf` | — | 칩 배치. Native `leadingStyle`·`indicatorStyle`·`trailingStyle`도 배치 key만 받는다 |

## 배치

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 크기 | 내용 폭. 최소 높이 `small` 36 · `medium` 44(`control.chipHeight`, 두 플랫폼 모두 최소값이라 라벨이 크면 늘어난다), 모서리 `radius.full`. `small`은 위아래 4를 넓혀(Native hitSlop, Web `::after`) 터치 영역을 44에 맞춘다 | `chipRecipe.sizes`, `react-native/src/inputs.tsx` |
| 간격 | 좌우 여백 `small` `spacing.sm` 12 · `medium` `spacing.md` 16, 위아래 `spacing.xxs` 4(라벨이 두 줄일 때만 높이에 드러난다), 아이콘↔라벨 `small` `spacing.xxs` 4 · `medium` `spacing.xs` 8(두 플랫폼). 칩 사이는 부모가 정한다(`spacing.xs` 8 권장) | `chipRecipe.sizes`, `.hjm-chip` |
| 순서·정렬 | 필터 줄·태그 묶음으로 가로로 나란히 둔다. 안쪽은 [선택 표시] → [leading] → [라벨] → [trailing]. 평소에는 선 없이 옅은 브랜드 색조(`surfaceSelected`) 면에 `textMuted` 글자, 고르면 `primary` 면에 `onPrimary` 글자·체크 표시와 한 단계 굵은 글자다. 행동 버튼·입력창과 모양이 겹치지 않게 선을 없앤 2027-01-01 사용자 결정이다(미게시). 고른 칩 안의 색 없는 아이콘은 `onPrimary`를 따른다 | `chipRecipe.slots`, `.hjm-chip[data-selected]` |
| 고정·스크롤 | 고정 영역이 없다. 칩이 많으면 부모가 줄바꿈하거나 가로 스크롤 영역을 둔다. 검색 화면의 필터 칩 줄은 [SearchScreen](search-screen.md) `filtersOverflow="scroll"`이 가로 스크롤을 소유한다 | `SearchScreen` |
| 좁은 폭·큰 글자 | 라벨이 줄바꿈된다(Web `overflow-wrap: anywhere`). 높이는 최소값이라 라벨 높이만큼 늘어난다(Web `min-block-size`, Native `minHeight`) | `.hjm-chip__label`, Native `Chip` |
| 가로 스크롤 줄 안 | 줄이 폭을 정해 주지 않으므로 240에서 멈추고 라벨을 한 줄 줄임표로 끝낸다. 읽기 이름은 전체다. SearchScreen `filtersOverflow="scroll"`, ShortcutRail `leading`, CheckboxGroup·RadioGroup 칩과 SegmentedControl 알약의 `overflow="scroll"`이 같은 값을 쓴다. 제품이 만든 ScrollView 안에는 적용되지 않는다 | `chipRecipe.railMaxWidth`(2026-12-23) |

## 꼭 지킬 것

- Native의 선택 Chip은 선택이 바뀔 때 [Provider `haptics`](design-system-provider.md#진동-연결-native)로 `selection`을 울린다. 행동 Chip과 이미 고른 `single` Chip은 울리지 않는다.
- `label`은 i18n 키로 넣는다. Native는 `string`만 받고, 다른 읽기 이름이 필요하면 `accessibilityLabel`을 준다.
- `single` 줄은 제품이 하나만 `selected`가 되도록 관리한다. Chip이 형제를 해제하지 않는다.
- 색·테두리를 덮지 않는다. 배치는 두 renderer 모두 `layoutStyle`로 한다. Native `labelStyle`은 제거된 속성 —
  `size`·`selected`로 글자 모양을 정한다([이관 문서](../../migration-native-legacy-removal.md)).

### 열기와 삭제가 독립적인 가로 목록

`ShortcutRail`은 Chip의 companion이다. 최근 도시·도구처럼 열기와 기록 삭제가 각각 필요한 항목은
[바로가기 목록 구성](../compositions/shortcut-rail.md)을 쓴다. Chip.trailing에 삭제 버튼을 넣어 중첩하지 않는다.

## 플랫폼 차이

| 항목 | Web | Native |
| --- | --- | --- |
| 행동 칩 이벤트 | `onPress(event)`(선택 사항) | `onPress(event)`(필수) |
| 선택 칩 이벤트 | `onSelectedChange(next)`, `onPress(event)`는 선택 사항 | `onPress(next, event)` 하나 |
| 선택 변경 취소 | `onPress`에서 `event.preventDefault()` | 없음 |
| `label` 타입 | `ReactNode` | `string` |
| 배치 | `layoutStyle` | `layoutStyle`, 슬롯별 `leadingStyle`·`indicatorStyle`·`trailingStyle`(배치 key만) |
| 선택 표시 위치 | 표시 → leading → 라벨 | leading → 표시 → 라벨 |
| 높이 | `min-block-size` | `minHeight`(1.13.1 변경. 1.13.0 이하는 고정 `height`) |

## 함정

- 두 renderer의 선택 콜백 이름이 다르다. Web 코드를 옮기면서 `onSelectedChange`를 Native에 넘기면
  타입 오류가 나고, Native의 `onPress(next, event)`를 Web에 넘기면 첫 인자가 이벤트다.
- 1.13.0 이하 Native Chip은 높이가 고정(`height` 36)이라 큰 글자에서 라벨 아래가 잘렸다(2026-10-06 utilverse 적용, SearchScreen
  `필터` 칩·추천 검색어 칩, accessibility-large). 1.13.1부터 Button처럼 최소 높이다. 제품이 `layoutStyle`로 높이를 다시 고정하지 않는다.


### 고정 아이콘과 큰 글자

2026-10-06 최근 검색 삭제 기호가 큰 글자에서 잘린 재현에 따라 Native 내장 삭제·메뉴 기호는 고정 아이콘 틀의 크기를 유지한다. 주변 제목·라벨은 계속 확대한다. Chip의 체크와 Toast 닫기는 기존 비확대 경로를 유지하며 회귀 검사에 포함한다. 제품이 전달한 아이콘 슬롯은 제품이 같은 조건을 검증한다.
