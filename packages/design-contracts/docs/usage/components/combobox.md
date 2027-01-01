# Combobox

- 단계: 컴포넌트
- 상태: 배포
- 지원: Web · Native
- 적용: 1.12.1
- 검토일: 2026-10-07
- 근거: recipe `comboboxRecipe`(`src/component-recipes.ts`), behavior `combobox`
- 스토리북: `배포/컴포넌트/입력/검색형 선택`

## 언제 쓰나

주어진 목록에서 하나를 고르는데 목록이 길어 입력으로 좁혀야 할 때 쓴다. 나라·도시·카테고리 고르기가
여기에 속한다. 입력창이 곧 검색어이고, 확정된 값은 목록 항목 하나다. Native는 서버 검색 결과
(`filtering="external"`)도 받는다.

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 항목이 짧아 입력 없이 고름 | [Select](select.md) |
| 목록 밖 값을 만들거나 여러 개를 고름 | [TagsInput](tags-input.md) ([경계](../../tags-input.md)) |
| 결과가 화면 전체를 차지하는 검색 | [SearchField](search-field.md) |
| 명령 실행 팔레트(Web) | [CommandPalette](command-palette.md) |
| 본문 중간의 `@` 언급 | [Mentions](mentions.md) |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `Combobox` | 기본 | `@hjmds/react`, `/forms` | `@hjmds/react-native`, `/forms` |

## 최소 사용 예

```tsx
// Web
import { Combobox } from "@hjmds/react/forms";

<Combobox
  label={t("profile.city")}
  items={cities.map((c) => ({ value: c.id, label: c.name }))}
  value={cityId}
  onValueChange={setCityId}
  emptyMessage={t("profile.city.empty")}
  loadingMessage={t("common.loading")}
  selectionRequiredMessage={t("profile.city.required")}
/>
```

```tsx
// Native
import { Combobox } from "@hjmds/react-native/forms";

<Combobox
  label={t("profile.city")}
  items={cities.map((c) => ({ id: c.id, label: c.name, textValue: c.name }))}
  selectedKey={cityId}
  onSelectionChange={setCityId}
  emptyMessage={t("profile.city.empty")}
  loadingMessage={t("common.loading")}
  clearLabel={t("common.clear")}
  dismissLabel={t("common.close")}
/>
```

## 축과 기본값

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| Web `items` | `readonly { value: string; label: string; keywords?: readonly string[]; disabled?: boolean }[]` | 필수 | 라벨과 `keywords`로 부분 일치 필터링한다. 빈 배열이면 `emptyMessage`, `loading`이면 `loadingMessage`를 보인다 |
| Web `value` · `defaultValue` + `onValueChange` | `string` + `(value: string) => void` | `""` | 확정 값. 입력을 고치면 `""`로 지워진다 |
| Native `items` · `sections` · `source` | `readonly { id: Key; label: string; textValue: string; description?: string; disabled?: boolean }[]` · 구획 목록 · `{ items } \| { sections }` | — | 정확히 하나만 준다 |
| Native `selectedKey` · `defaultSelectedKey` + `onSelectionChange` | `Key \| null` + `(key: Key \| null) => void` | `null` | 확정 값. 목록 밖 키는 `selectedItem` 스냅샷이 필요하다 |
| Native `onCommit` · `onCommitAfterDismiss` | `(key: Key \| null, reason: "selection" \| "clear") => void` · `(key: Key, reason: "selection") => void \| Promise<void>` | — | 시트가 닫힌 뒤 할 일은 `onCommitAfterDismiss`에서 한다. 닫히는 도중 다시 열리면 실행하지 않는다 |
| `inputValue` · `defaultInputValue` + `onInputValueChange` | `string` + `(value: string) => void` | 선택된 항목의 라벨 | 입력어를 따로 제어할 수 있다. 주지 않으면 제품이 확정 값을 바꿀 때 입력어도 그 라벨로 바뀐다(아래 「꼭 지킬 것」) |
| `open` · `defaultOpen` + `onOpenChange` | `boolean` + `(open: boolean, reason) => void` | `defaultOpen` `false` | reason: Web `"focus" \| "input" \| "keyboard" \| "selection" \| "escape" \| "blur"`, Native `"trigger" \| "keyboard" \| "selection" \| "escape" \| "outside" \| "blur" \| "programmatic"` |
| `size` | `medium` · `large` | `medium` | — |
| `density` | `comfortable` · `compact` | `comfortable` | — |
| `openOnFocus` | `boolean` | `true` | — |
| Native `filtering` | `"local"`(`label`·`textValue`) · `"external"` | `"local"` | `external`이면 제품이 `items`를 걸러 넘긴다 |
| Native `asyncState` | `{ status: "idle" }` · `{ status: "loading" \| "loadingMore" \| "empty" \| "error"; message: string }` | — | 결과 시트의 상태 문구. `error`면 `onRetry: () => void`·`retryLabel`로 다시 시도 버튼이 생긴다 |
| `layoutStyle` | margin·width·flex·`alignSelf` | — | 필드 바깥 배치 |

### 디자인 프로필 상속

2026-10-07 테마 소비 경로 점검에서 고정 foundation/recipe 값이 남은 곳을 보완했다.
모서리의 recipe 역할은 유지하고 값은 가장 가까운 Provider의 `designProfile.tokens.radius`를
읽는다. Dialog/AlertDialog/Sheet/일반 Toast의 그림자는 `tokens.shadow.floating`을 읽으며
프로필 없는 소비자의 기본값은 유지한다. 상태·초안·선택·Modal teardown은 이 축의 소유가 아니다.
플랫폼 근사와 미검증 범위는 [프로필 계약](../../design-profile.md#오버레이선택-입력의-프로필-연결-보완)을 따른다.


## 배치

2026-10-20 언어 선택 화면에서 자체 모달에 옛 ×·여백이 남은 문제를 해결하기 위해 Native는 공통 Sheet를 직접 사용한다. 닫기 제스처·안전 영역·높이·키보드 대응·teardown은 Sheet가 소유하고, 선택 목록과 확정 콜백은 입력 컴포넌트가 소유한다.

Native는 제품 프로필의 `tokens.fontFamily.ui`를 실제 텍스트/입력 host에 연결한다. 기본 UI stack은 OS 서체를 유지하고, 제품이 지정한 첫 named font의 등록·글리프 확인은 제품이 맡는다.

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 크기 | 입력 높이는 보이는 라벨이 틀 안에 서면 56([Field](field.md) 「보이는 라벨」, 2027-01-01), 라벨이 없으면 `medium` 44(`fieldFrameContract`) · `large` 56(`control.buttonHeight.large`). Native 시트 안의 검색 입력은 라벨이 없어 44 · 56이다. 폭은 폼 열을 채운다. Web 목록 최대 높이 22.5rem(360, recipe `popover.maxHeight`), 선택지 최소 높이 `compact` 44 · `comfortable` Web 48(메뉴와 같은 행) · Native 56. Native는 공통 Sheet의 `auto` 높이·가용 영역 상한을 따른다 | `selectRecipe.sizes`·`popover`, `.hjm-combobox__listbox`·`__option`, `react-native/src/forms.tsx` |
| 간격 | 설명·오류는 [Field](field.md) 규칙(`formSupportContract.gap` `spacing.xs` 8). Web 목록 안쪽 `spacing.xs` 8(`comboboxRecipe.popover.padding` = Select와 같은 표면. 2026-10-06까지 4, 1.13.0 변경), 선택지 안쪽 위아래 `spacing.xs` 8 · 좌우 `spacing.sm` 12. Native 시트의 선택지와 구역 이름 글자는 시트 입력칸의 글자와 같은 선에서 시작하고 끝의 체크도 입력칸의 끝 아이콘 선에 온다(좌우 = `sizes[size].paddingHorizontal` + 테두리, medium 17). 입력칸이 없는 [Select](select.md) 시트는 `spacing.sm` 12 그대로다. 입력칸과 목록 사이는 Sheet 본문 간격(`sheetRecipe.body.gap`)만 둔다(2026-12-23, 전에는 8이 더 있었다). Native 시트 여백·안전 영역·손잡이와 본문 간격은 [Sheet](sheet.md)의 공통 recipe를 따른다 | `.hjm-combobox__option`, `react-native/src/forms.tsx` |
| 순서·정렬 | 폼 안에서 다른 입력과 같은 열에 둔다. Web은 입력 바로 아래(공간이 없으면 위, `data-placement`)에 목록이 붙는다. Native는 공통 Sheet의 손잡이 → 검색 입력(필드와 같은 검색어) → 상태 문구 또는 선택지 목록 순서다. 제목은 접근성 이름으로만 남기고 ×는 기본으로 숨긴다 | `react/src/advanced-forms.tsx`(`AnchoredPortal`), Native `Sheet` |
| 선택 표현 | 확정 값 옵션은 `chosen`: 행 끝 브랜드색 `check`(`glyph.sm` 20, 굵기 2.5)만. 글자색·굵기·면은 바꾸지 않는다(Native의 브랜드색 글자는 2026-12-08 제거). 입력 중 가상 위치(active descendant)는 `active`(Web 브랜드 1px 안쪽 테두리, Native 누름 면) | `selectionTreatmentContract`, `comboboxRecipe.selectionIndicator`, `.hjm-selection-check`·`.hjm-selection-row[data-active]` |
| 고정·스크롤 | 목록은 그 안에서 스크롤한다. Web은 키보드로 옮긴 줄을 따라가고, 검색어를 입력하면 맨 위부터 보여 준다. Web 목록은 `position: fixed`(z-index `layer.dropdown` 400)로 떠서 화면 스크롤과 무관하다. Native 시트는 배경막(`backdrop.modal`)과 함께 모달로 뜬다 | `.hjm-combobox__listbox`, `react-native/src/forms.tsx` |
| 좁은 폭·큰 글자 | 선택지 문구는 줄바꿈되고(`overflow-wrap: anywhere`) 높이가 늘어난다. 좁은 폭에서도 Web 목록은 입력에 붙는다 | `.hjm-combobox__option` |

```text
Web                                   Native
┌──────────────────────────┐          ┌──────────────────────────┐
│ [ 라벨                   ]│          │ [ 라벨                   ]│
│ [ 입력어 _____________ ▾ ]│          │ [ 입력어 _____________ ▾ ]│
│ ┌──────────────────────┐ │          │ ▒▒▒▒ 배경막 ▒▒▒▒▒▒▒▒▒▒▒▒ │
│ │ 선택지 1 (44/56)     │ │ ← fixed  │ ┌──────────────────────┐ │
│ │ 선택지 2             │ │   스크롤 │ │         ━━━          │ │
│ │                      │ │          │ │ [ 입력어 ________ ]  │ │
│ └──────────────────────┘ │          │ │ 선택지 목록(스크롤)  │ │ ← Sheet 가용 높이
│ 설명·오류                 │          │ │ ░ 하단 안전 영역 ░   │ │
└──────────────────────────┘          └─┴──────────────────────┴─┘
```

## 꼭 지킬 것

- 검색어 칸이 포커스되면 [Field 상태별 틀](field.md#상태별-틀)을 그린다(Web·Native). 2026-12-13 전에는 두 renderer 모두 칸 자체에 포커스 모양이 없었다(Web 입력의 기본 외곽선도 꺼져 있었다).
- 상태 문구는 필수이고 i18n 키로 넣는다. Web은 `emptyMessage`·`loadingMessage`·`selectionRequiredMessage`,
  Native는 `emptyMessage`·`loadingMessage`·`clearLabel`·`dismissLabel`. Native는 빈 문자열이면 `TypeError`다.
- 선택 값은 목록에 있는 항목이어야 한다. Web은 없는 값이나 `disabled` 항목이면 `RangeError`, Native는
  목록에 없는 `selectedKey`에 `selectedItem` 스냅샷이 없으면 `RangeError`다. 한 번 목록에서 확인한 값은 목록을 새로
  받아 그 항목이 빠져도 값과 라벨을 그대로 둔다(고르는 순간 목록이 비거나 바뀌어도 같다. Web·Native, 2026-12-23). 지울지는 제품이 정한다. Web은 목록이
  비었거나 `loading`인 동안에는 값을 거부하지 않고, 항목이 오면 라벨을 채운다.
- 입력어를 제어하지 않으면 제품이 바꾼 확정 값의 라벨을 입력어가 따라간다(빈 값이면 비운다). 번역처럼 라벨만 바뀌면
  입력어가 옛 라벨 그대로일 때만 바꾼다. Web에서 사용자가 입력해 값이 지워진 경우에는 입력 중인 글자를 둔다. 값은 `onValueChange`에서
  바로 반영한다. 칸을 떠난 뒤에 빈 값이 도착하면 제품의 초기화로 보고 비운다. 글자 조합 중(Web)이나 검색 중(Native, 시트를 닫고
  입력칸을 떠날 때까지)에는 끝난 뒤에 맞춘다. 이 맞춤은 `onInputValueChange`를 부르지 않는다(2026-12-23,
  `resolveComboboxInputSync`).
- Native 시트는 화면의 입력을 가리므로 같은 검색어를 고치는 입력을 시트 맨 위에 둔다. 입력을 눌러 열면 초점이 시트 입력으로 옮겨 가고, 글자를 쳐서 열리면 한글 조합이 끊기지 않게 초점을 옮기지 않는다(2026-12-23).
- Native는 빈 칸 끝에 Select와 같은 아래 화살표를 둔다. 누르면 시트가 열리고, 글자가 있으면 그 자리에 지우기 버튼이 온다(2026-12-23).
- Native는 `items`·`sections`·`source` 중 정확히 하나만 준다.
- 입력을 고치면 확정 값이 지워진다(Web은 `""`, Native는 결과 sheet에서 다시 골라야 확정). 확정 값을 서버로
  보낼 때는 입력어가 아니라 `value`/`selectedKey`를 쓴다.
- 배치는 `layoutStyle`(필드 바깥)로 한다. Web `style`·`className`은 input에, `fieldClassName`은 필드 바깥에 붙는다.
  Native `style`은 제거된 속성 — `layoutStyle` 또는 `density`를 쓴다.

## 플랫폼 차이

| 항목 | Web | Native |
| --- | --- | --- |
| 항목 형태 | `{ value, label, keywords?, disabled? }` | `{ id, label, textValue, description?, disabled? }`, `sections` 가능 |
| 선택 값 | `value`·`onValueChange(string)`, 빈 값은 `""` | `selectedKey`·`onSelectionChange(key \| null)` |
| 결과 표시 | 입력 아래 listbox(포털, `align`, `portalContainer`) | `Modal` 결과 sheet(`sheetTitle`) |
| 비동기 결과 | `loading`만 | `asyncState`, `queryValue`/`resultQuery`, `minimumQueryLength`, `onRetry` |
| 확정 콜백 | `onValueChange` | `onCommit(key, reason)`, sheet가 닫힌 뒤 `onCommitAfterDismiss` |
| 폼 제출 | `name`이면 hidden input에 값 | 없음 |
| 키보드 | ↑·↓와 Home·End로 목록을 옮긴다. 고른 줄이 없을 때 ↑는 마지막 줄이다. Shift·Ctrl·⌘와 함께 누르면 입력칸의 글자 선택·커서 이동이다(Alt+↑·↓는 목록) | 해당 없음 |
| 항목 leading | 없음 | `renderLeading(item, props)` |

## 함정

- Native의 `onSelectionChange`·`onCommit`은 결과 `Modal`이 닫히기 전에 불린다. 닫힌 뒤에 해야 하는
  후속 작업은 `onCommitAfterDismiss`로 받는다(Modal이 닫힌 다음 실행된다). 선택 뒤 iOS가 입력에 초점을
  되돌려 키보드·결과가 다시 열리던 문제는 renderer가 막는다(2026-09-30 감사, 소스 주석).
- Web은 `style`이 보이는 필드가 아니라 안쪽 input에 붙는다. 배치용 margin·width를 `style`로 주면 필드 틀과 어긋나므로
  `layoutStyle`을 쓴다.
