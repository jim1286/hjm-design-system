# Select

- 단계: 컴포넌트
- 상태: 배포
- 지원: Web · Native
- 적용: 1.12.1
- 검토일: 2026-10-06
- 근거: [cross-platform core](../../cross-platform-core-normalization.md), [Native legacy 제거](../../migration-native-legacy-removal.md), `src/component-recipes.ts`(`selectRecipe`)
- 스토리북: `배포/컴포넌트/입력/목록에서 선택`, `배포/컴포넌트/입력/단계별 선택`

## 언제 쓰나

폼 한 칸에서 여러 선택지 중 하나를 고르게 할 때 쓴다. 선택지가 많거나(대략 7개 이상),
섹션으로 나뉘거나, 서버에서 비동기로 오거나, 화면에 펼쳐 둘 공간이 없을 때 맞다.
Web은 popover listbox, Native는 modal sheet로 목록을 연다.

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 2~6개 선택지를 펼쳐서 비교, 항목마다 설명 | [RadioGroup](radio-group.md) |
| 2~4개 짧은 보기 즉시 전환 | [SegmentedControl](segmented-control.md) |
| 입력하며 후보를 거름 | [Combobox](combobox.md) |
| 설정 화면의 즉시 저장 한 값 선택(언어·화면 테마) | [ChoiceRow](choice-row.md) |
| 행동 목록(편집·삭제) | [Menu](menu.md) |
| 여러 개를 펼쳐 보이며 선택 | [CheckboxGroup](checkbox-group.md), [TransferList](transfer-list.md). 접힌 필드 하나에서 고르면 아래 [여러 개 선택](#여러-개-선택-selectionmodemultiple) |
| Web 폼 제출·자동완성·모바일 브라우저 picker가 중요 | `NativeSelect`(아래) |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `Select` | 기본(커스텀 listbox / modal sheet) | `@hjmds/react`, `/forms` | `@hjmds/react-native`, `/forms` |
| `NativeSelect` | 동반(브라우저 `<select>` 대안) | `@hjmds/react`, `/forms` | — |

## 최소 사용 예

```tsx
// Web
import { Select } from "@hjmds/react/forms";

<Select
  label={t("profile.country.label")}
  placeholder={t("profile.country.placeholder")}
  emptySelectionLabel={t("profile.country.none")}
  items={countries.map((c) => ({ id: c.code, label: t(c.nameKey), textValue: t(c.nameKey) }))}
  selectedKey={country}
  onSelectionChange={setCountry}
/>
```

```tsx
// Native
import { Select } from "@hjmds/react-native/forms";

<Select
  label={t("profile.country.label")}
  placeholder={t("profile.country.placeholder")}
  dismissLabel={t("common.close")}
  items={countries.map((c) => ({ id: c.code, label: t(c.nameKey), textValue: t(c.nameKey) }))}
  selectedKey={country}
  onSelectionChange={setCountry}
/>
```

```tsx
// Web
// 대안 — 브라우저 기본 select
import { NativeSelect } from "@hjmds/react/forms";

<NativeSelect name="country" label={t("profile.country.label")}
  options={[{ value: "kr", label: t("country.kr") }]} value={code} onValueChange={setCode} />
```

## 여러 개 선택 (`selectionMode="multiple"`)

2026-11-04 오늘야구 선수 기록 그래프에서 「지표」와 「비교 안 함」 두 필드로 나눠 고르던 것을 필드 하나에서 개수 제한 없이
고르자는 사용자 요청으로 추가했다. 양 renderer 공통이다.

- `selectedKeys`·`defaultSelectedKeys`(`ReadonlySet`)와 `onSelectedKeysChange`를 쓴다. `selectedKey` 계열과 함께 주면 오류다.
- 항목을 누르면 체크만 바뀌고 목록은 열린 채로 남는다. 닫기·바깥 누름·Escape로 닫는다.
- 필드에는 고른 항목의 `selectedLabel ?? label`을 **목록 순서대로** `, `로 이어 한 줄로 보인다(누른 순서 아님).
  다른 형식이 필요하면 `formatSelectedLabels`로 지역화한다. 아무것도 고르지 않으면 `placeholder`다.
- 빈 선택 항목(`emptySelectionLabel`)은 나오지 않는다. 체크를 모두 끄면 빈 선택이다.
- Web listbox는 `aria-multiselectable`, Native 항목은 `checkbox` 역할이다. `name`이 있으면 고른 값마다 hidden input을 둔다.
- 개수 상한은 제품이 정한다. HJM은 제한하지 않는다.

```tsx
<Select label="지표" placeholder="지표" dismissLabel="닫기" selectionMode="multiple"
  selectedKeys={metrics} onSelectedKeysChange={setMetrics} items={metricItems} />
```

## 축과 기본값

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `items` / `sections` | `readonly { id, label: string, textValue: string, description?, selectedLabel?, disabled? }[]` / 섹션 `{ id, label?, accessibilityLabel?, items }` | — | 항목 필수 필드는 `id`·`label`·`textValue`. Native는 `source`도 가능. `selectedLabel`은 고른 뒤 닫힌 선택 창에만 보이는 짧은 이름(목록·접근성 값은 `label`). 목록은 「도루저지율 (CSP)」, 선택 창은 「도루저지율」처럼 반폭 창이 두 줄로 넘치지 않게 할 때 쓴다(2026-11-04) |
| `size` | `medium` · `large` | `medium` | 보이는 라벨이 있으면 트리거 높이 56(좌우 여백 14 · 20), 없으면 44 · 56 |
| `density` | `compact` · `comfortable` | `comfortable` | 선택지 행 44 · Web 48, Native 56 |
| `selectedKey` · `defaultSelectedKey` | 키 · `null` | 비제어 `null` | 제어하면 Web은 `onSelectionChange` 필수 |
| `onSelectionChange` | `(key: Key \| null) => void` | — | 선택 해제 허용이 기본이라 `null`이 올 수 있다 |
| `onSelectionAfterDismiss`(Native) | `(value: Key) => void \| Promise<void>` | — | sheet가 실제로 닫힌 뒤. 화면 이동·다른 modal은 여기서. 닫히는 도중 다시 열리면 실행하지 않는다 |
| `disallowEmptySelection` | `boolean` | `false` | — |
| `asyncState` | `{ status: "idle" }` · `{ status: "loading" \| "loadingMore" \| "empty" \| "error", message: string }` | `{ status: "idle" }` | 비동기 상태를 그린다. 목록이 아직 없는 동안 선택된 항목은 `selectedItem` |
| `open` · `defaultOpen` | `boolean` | 비제어 `false` | 제어하면 Web은 `onOpenChange` 필수 |
| `onOpenChange` | `(open: boolean, reason) => void` | — | `reason`: `trigger` · `keyboard` · `selection` · `escape` · `outside` · `blur` · `programmatic` |
| `renderLeading` | `(item \| null, appearance: { color, size }) => ReactNode` | — | 트리거 앞 아이콘(선택 없으면 `item`이 `null`). Web `color`는 `"currentColor"` |
| `renderOptionLeading` | `(item, appearance: { color, size, selected, highlighted, disabled }) => ReactNode` | — | 선택지 앞 아이콘 |
| `busy`, `readOnly`, `required`, `disabled` | `boolean` | `false` | `busy`는 포커스 순서를 유지한 채 조작을 막는다. `disabled`는 라벨과 트리거만 `selectRecipe.states.disabledOpacity`(0.5)로 흐리고 도움말·오류는 그대로 둔다([Field](field.md)). NativeSelect는 Field 기본값 0.6 |
| `label` / `accessibilityLabel` | 문자열 | — | 둘 중 하나 필수 |
| `layoutStyle` | 배치 전용 style 객체 | — | 필드 전체(라벨·트리거·설명) 배치. Web `style`은 트리거 버튼에 붙는다 |
| `options`(NativeSelect) | `readonly { value: string; label: string; disabled? }[]` | 필수 | 브라우저 `<select>` 대안 |
| `onValueChange`(NativeSelect) | `(value: string) => void` | — | 원시 `onChange`도 받는다 |

### 디자인 프로필 상속

2026-10-07 테마 소비 경로 점검에서 고정 foundation/recipe 값이 남은 곳을 보완했다.
모서리의 recipe 역할은 유지하고 값은 가장 가까운 Provider의 `designProfile.tokens.radius`를
읽는다. Dialog/AlertDialog/Sheet/일반 Toast의 그림자는 `tokens.shadow.floating`을 읽으며
프로필 없는 소비자의 기본값은 유지한다. 상태·초안·선택·Modal teardown은 이 축의 소유가 아니다.
플랫폼 근사와 미검증 범위는 [프로필 계약](../../design-profile.md#오버레이선택-입력의-프로필-연결-보완)을 따른다.


## 배치

2026-10-20 언어 선택 화면에서 자체 모달에 옛 ×·여백이 남은 문제를 해결하기 위해 Native는 공통 Sheet를 직접 사용한다. 닫기 제스처·안전 영역·높이·키보드 대응·teardown은 Sheet가 소유하고, 선택 목록과 확정 콜백은 입력 컴포넌트가 소유한다.

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 크기 | 트리거 최소 높이는 보이는 라벨이 틀 안에 서면 56([Field](field.md) 「보이는 라벨」, 2027-01-01), 라벨이 없으면 `medium` 44 · `large` 56. 폼 열 폭을 채운다(Web `inline-size: 100%`). 선택지 행 `comfortable` Web 48(`menuRecipe.presentations.anchored.rowHeight`, 메뉴와 같다) · Native 56, `compact` 44. Web 목록 최대 폭 420(`min(26.25rem, 100vw − 2×spacing.md)`)·최대 높이 360. Native는 공통 Sheet의 `auto` 높이·가용 영역 상한을 따른다 | `fieldFrameContract.minHeight`, `control.buttonHeight.large`, `selectRecipe.density`·`popover`, `.hjm-select__listbox`, Native `forms.tsx` |
| 간격 | 트리거 좌우 `medium` 14(라벨 없으면 `spacing.md` 16) · `large` `spacing.lg` 20(recipe), 안쪽 요소 사이 `spacing.sm` 12. 설명·오류와 `spacing.xs` 8. Web 목록은 트리거에서 8 떨어지고 안쪽 여백 `spacing.xs` 8(`selectRecipe.popover.padding`; 2026-10-06까지 4, 1.13.0 변경), 화면 가장자리에서 8(`selectRecipe.popover.collisionPadding`). Native 시트 여백·안전 영역·손잡이와 본문 간격은 [Sheet](sheet.md)의 공통 recipe를 따른다 | `selectRecipe.sizes`·`value.gap`, `formSupportContract.gap`, `selectRecipe.popover`(sideOffset 8, collisionPadding 8, padding 8), Native `forms.tsx` |
| 순서·정렬 | 트리거: 앞 아이콘 → 라벨 위·값 아래(넘치면 말줄임) → 펼침 표시. `busy`는 값 자리에만 표시하고 라벨은 남긴다. Web 목록은 트리거 아래·트리거와 같은 폭, 공간이 없으면 위로 뒤집힌다. Native는 공통 Sheet의 상단 손잡이를 쓰며 제목은 접근성 이름으로만 남기고 ×는 기본으로 숨긴다. 확인 버튼은 없고 항목을 누르면 선택하고 닫힌다 | `.hjm-select__trigger`, `select.tsx`(`matchAnchorWidth`), Native `Sheet` |
| 선택 표현 | 고른 옵션은 `chosen`: 행 끝 브랜드색 Lucide `check`(`glyph.sm` 20, 굵기 2.5, `content.brand`)만 그린다. 면·굵기 변화 없음, 고르지 않은 옵션도 같은 빈 상자를 둔다(단일·다중 같음). 키보드·호버 위치는 `active`(Web 브랜드 1px 안쪽 테두리, Native 누름 면)이고 고른 값과 합치지 않는다. 2026-12-08 사용자 결정: 회색 면·굵은 글자를 없애고 ListRow와 같은 체크로 통일 | `selectionTreatmentContract`, `selectRecipe.selectionIndicator`, `.hjm-selection-check`·`.hjm-selection-row[data-active]` |
| 고정·스크롤 | Web 목록은 `position: fixed` popover(z-index `layer.dropdown` 400), 넘치면 목록 안에서 스크롤. Native는 화면 아래에서 올라오는 modal sheet로 목록만 스크롤되고, 아래 여백에 안전 영역(`safeArea.bottom`)을 더한다. 배경(scrim)을 누르면 닫힌다 | `.hjm-select__listbox`, Native `Select`(Sheet·ScrollView) |
| 좁은 폭·큰 글자 | 트리거 높이는 최소값이라 큰 글자에서 늘어나고 값은 한 줄 말줄임이다. Web 목록 폭은 화면 폭 − 32를 넘지 않는다 | `.hjm-select__value`, `.hjm-select__listbox` |

```text
Web popover                         Native sheet
┌──────────────────────┐            ┌──────── scrim (누르면 닫힘) ────────┐
│ 라벨               ⌄ │            │                                     │
│ 선택된 값            │ 56         ├─────────────────────────────────────┤ radius.lg 16
└──────────────────────┘            │                ━━━                  │ ← 손잡이
  ↓ 8                               │   gap sheetRecipe.body.gap           │
┌──────────────────────┐            │ ┌─────────────────────────────────┐ │
│ 최신순             ✓ │ 56         │ │ 최신순                        ✓ │ │ 56 ↕ 스크롤
│ 인기순               │            │ │ 인기순                          │ │
└──────────────────────┘ max 360    │ └─────────────────────────────────┘ │
 트리거 폭, max 420                  │ Sheet 공통 여백 + 안전 영역          │ auto
                                    └─────────────────────────────────────┘
```

## 꼭 지킬 것

- Web 트리거(`Select`·`NativeSelect`)는 키보드 포커스(`:focus-visible`)일 때만 [Field 상태별 틀](field.md#상태별-틀)을 그린다(NativeSelect는 그전까지 포커스 표시가 없었다). 목록이 열린 상태(`data-state="focused"`)는 2026-12-13부터 틀을 칠하지 않는다. Native 트리거는 누름 대상이라 포커스 모양을 더하지 않는다.
- 모든 문구(`placeholder`, Web `emptySelectionLabel`, Native `dismissLabel`)는 i18n 키로 넣는다. 비면 `TypeError`.
- 항목이 0개인데 `asyncState`가 `idle`이면 오류를 던진다. 로딩·빈 결과는 `asyncState`로 알린다.
  선택 키(controlled·uncontrolled)가 목록에 없으면(그리고 `selectedItem`도 아니면) Web·Native 모두 던지지 않고 선택 없음으로 그리며(`disallowEmptySelection`이면 첫 활성 항목) 그 값을 `onSelectionChange`로 한 번 알린다(`reconcileSelectSelection`). Native는 controlled 키일 때 개발 모드에서 경고를 남긴다. 2026-12-19까지 Native는 controlled 키에 `RangeError`를 던졌다: 유틸버스 30회차 QA(독서 모임)에서 고른 회원을 저장하자 그 기록이 "이미 고른 사람 빼기" 목록에서 그 회원을 빼고, 화면이 떠나기 전 한 번 더 그려지며 화면 전체가 죽었다. 데이터가 바뀌는 한 프레임의 어긋남으로 화면이 죽는 피해가 계약 위반 신호의 이득보다 커서 Web의 규칙에 맞췄다.
- 옛 Native `options`·`value`·`onValueChange`는 1.11에서 제거됐다. `items`/`selectedKey`/`onSelectionChange`를 쓴다.
- Native 선택 후 화면 이동·다른 modal 열기는 `onSelectionAfterDismiss`에서 한다. sheet가 닫히기 전에
  다음 modal을 띄우지 않는다.
- 배치는 `layoutStyle`로 한다. Web `className`·`style`은 트리거 버튼에 붙는다. Native `style`은 제거된 속성이다.

## 플랫폼 차이

| 항목 | Web | Native |
| --- | --- | --- |
| 목록 표면 | anchored popover(`align`, `portalContainer`) | modal sheet(`dismissLabel` 필수) |
| 컬렉션 입력 | `items` 또는 `sections` | `source`·`items`·`sections` 중 정확히 하나 |
| 선택 해제 항목 문구 | `emptySelectionLabel` 필수 | 없음 |
| 재시도 | 없음 | `onRetry`, `retryLabel` |
| 낭독 보조 | 없음 | `readOnlyLabel`, `openHint`, `optionsAccessibilityLabel` |
| 키보드 | `loop`, typeahead(`locale`). 친 글자는 `locale`의 대소문자 규칙으로 견준다(터키어 I와 İ는 다른 글자). 이어 친 글자는 지금 항목부터 맞춰 보고, 같은 글자를 되풀이하면 다음 항목으로 간다. Alt+↓·↑는 목록을 열고, Ctrl·⌘와 함께 누른 방향키·Home·End는 브라우저 몫이다 | 해당 없음 |
| `description`·`error` 타입 | `ReactNode` | `string` |

Native는 목록을 열 때 선택 항목(없으면 첫 활성 항목)을 실제 행·섹션 높이로 측정해 보이는 목록 안으로 이동한다. 접근성 포커스만 이동하면 현재 시각이 화면 밖에 남았던 선택의창 점검을 반영했다(2026-10-18, 미게시). 최초 위치를 맞춘 뒤 사용자의 스크롤을 유지하며, 다시 열 때 새 선택 위치를 맞춘다. Web은 기존 활성 항목 `scrollIntoView` 동작을 유지한다.
