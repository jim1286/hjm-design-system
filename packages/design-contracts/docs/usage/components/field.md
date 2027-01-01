# Field

- 단계: 컴포넌트
- 상태: 배포
- 지원: Web · Native
- 적용: 1.12.1
- 검토일: 2026-12-16
- 근거: recipe `fieldRecipe`(`src/base-recipes.ts`), GestureSheetInput: [Optional presentation adapters](../../optional-adapters.md)
- 스토리북: `배포/컴포넌트/입력/입력 필드`

## 언제 쓰나

라벨·도움말·오류를 가진 입력 칸에 쓴다. 한 줄 텍스트 입력은 `TextField`를 쓰고, `Field`는 HJM에 없는
제품 고유 컨트롤(예: 직접 만든 선택기)에 같은 라벨·도움말·오류 틀과 접근성 연결을 씌울 때 쓴다.

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 여러 줄 입력 | [TextArea](text-area.md) |
| 비밀번호·인증 코드·숫자 | [PasswordField](password-field.md), [OtpField](otp-field.md), [NumberField](number-field.md) |
| 검색어 입력 | [SearchField](search-field.md) |
| 목록에서 고르기·날짜 | [Select](select.md), [Combobox](combobox.md), [DatePicker](date-picker.md) |
| 입력 묶음의 submit·오류 포커스 | [Form](form.md) |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `Field` | 기본 — 커스텀 컨트롤용 틀 | `@hjmds/react`, `/forms` | `@hjmds/react-native`, `/forms` |
| `TextField` | 동반 — 한 줄 텍스트 입력 | `@hjmds/react`, `/forms` | `@hjmds/react-native`, `/inputs` |
| `GestureSheetInput` | 확장 — GestureSheet 안의 키보드 추적 입력 | 없음 | `/sheet-gesture` |
| `DateEntry` | 확장 — 날짜 조각 직접 입력([구성 지침](../compositions/date-entry.md)) | `/date-entry` | `/date-entry` |
| `FieldGroup` | 확장 — 관련 입력의 그룹 안내·오류([구성 지침](../compositions/field-group.md)) | `/field-group` | `/field-group` |

## 최소 사용 예

```tsx
// Web
import { TextField, Field } from "@hjmds/react/forms";

<TextField
  label={t("profile.nickname")}
  description={t("profile.nicknameHint")}
  error={nicknameError ? t(nicknameError) : undefined}
  required
  value={nickname}
  onValueChange={setNickname}
/>

<Field controlId="profile-color" label={t("profile.color")} error={colorError}>
  {(control) => <ProductColorPicker {...control} value={color} onChange={setColor} />}
</Field>
```

```tsx
// Native
import { TextField } from "@hjmds/react-native/inputs";
import { Field } from "@hjmds/react-native/forms";

<TextField label={t("profile.nickname")} description={t("profile.nicknameHint")} required
  value={nickname} onValueChange={setNickname} {...(nicknameError ? { error: t(nicknameError) } : {})} />

<Field label={t("profile.color")} {...(colorError ? { error: t(colorError) } : {})}>
  {(control) => <ProductColorPicker {...control} value={color} onChange={setColor} />}
</Field>
```

## 축과 기본값

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `initialFocusTarget` | `boolean` | — | 페이지 진입 시 `true`인 칸을 우선 선택하며 `false`인 칸은 제외한다. 생략하면 첫 유효 입력을 고른다. 비활성·읽기 전용은 제외한다. 1.33.0 정책 변경: 진입 종료 뒤 새로 나타난 칸과 하단 시트 입력은 자동 포커스하지 않는다([진입 포커스](screen-layout.md#진입-포커스)). TextField·TextArea·SearchField·PasswordField 공통 |
| `variant`(`TextField`) | `surface` · `inset` | `surface` | — |
| `shape`(`TextField`) | `medium` · `large` · `full` | `medium` | — |
| `align`(`TextField`) | `start` · `center` | `start` | `center`는 닉네임·코드처럼 짧은 한 값 |
| `contentFontFamily`(`TextField`·`TextArea`) | 글꼴 이름 | UI 기본 글꼴 | 제품이 불러온 필체를 입력값에만 적용한다. 라벨·도움말은 UI 글꼴을 유지한다 |
| `onValueChange`(`TextField`) | `(value: string) => void` | — | Web·Native 같은 이름·모양. Web은 DOM `onChange`(이벤트)도 함께 불린다. 공용 폼 코드는 `onValueChange`를 쓴다 |
| `children`(`Field` render-prop) | `(control: FieldControlProps) => ReactNode` 또는 `ReactNode` | — | Web `FieldControlProps`는 `{ id, required, disabled, "aria-invalid"?: true, "aria-describedby"? }`, Native는 `{ accessibilityLabel, accessibilityHint?, accessibilityState: { disabled } }`(hint는 오류 우선) |
| `busy`(Native `TextField`) | `boolean` | `false` | 편집을 막고 접근성 busy를 싣는다 |
| `characterCount`(`TextField`·`TextArea`) | `CharacterCountOptions` | — | 미게시. 틀 아래 `n/max`와 상태 문장. [글자 수 표시](#글자-수-표시-미게시) |

- 상태 테두리는 recipe가 정한다. 아래 [상태별 틀](#상태별-틀)을 따른다.
- 도움말은 오류가 생겨도 사라지지 않고 둘 다 보인다(Web은 `aria-describedby`로 둘 다 연결).
- 비활성(`disabled`)은 라벨과 컨트롤만 흐리고 도움말·오류는 원래 대비 그대로 둔다(`fieldRecipe.disabledScope`).

### 상태별 틀

`resolveFieldFrameState`(`@hjmds/design-contracts/recipes/base`)가 두 renderer의 한 해석이다. 제품은 틀 색·두께·그림자를 덮지 않는다.

| 상태 | 테두리 색 | 보이는 두께 | 바깥 후광 | 근거 |
| --- | --- | --- | --- | --- |
| 기본 | `borderControl`(`border.control`) | 1 | 없음 | `fieldRecipe.states.idle`. 바탕·안쪽 면 대비 3:1 이상이어야 칸이 보인다 |
| 포커스 | `contentBrand`(`border.focus`) | 2(`stroke.focus`) | 같은 색 20%(`accentTint.strong`), 3 | `fieldRecipe.states.focused`, `fieldRecipe.focusHalo` |
| 오류 | `danger` | 2 | 없음 | `fieldRecipe.states.invalid` |
| 오류 + 포커스 | `danger` | 2 | `danger` 20%, 3 | 오류가 포커스보다 우선한다. 후광은 입력 중인 칸을 계속 알린다 |
| 비활성·읽기 전용 | 기존 상태 그대로 | — | — | 비활성은 `disabledScope`로 흐린다. 비활성 칸은 포커스되지 않는다 |

- **크기는 바뀌지 않는다.** 틀 자신의 테두리는 모든 상태에서 1이고, 2까지의 나머지는 안쪽(여백 위)에, 후광은 바깥에 그린다.
  Native는 틀 안의 겹침 View(`FieldStateRing`, 테두리 + `outline` 후광), Web은 테두리 안쪽 1px `outline`(offset −2)과 `box-shadow` 후광이다.
  Native 틀 자신의 테두리는 항상 쉬는 색이고 겹침이 120ms로 나타나고 사라진다(처음부터 활성이면 바로). `Field`의 `error`는
  안쪽 HJM 입력의 틀에도 전달된다(2026-12-23). RN `TextInput`을 직접 넣은 칸에는 전달되지 않는다.
  포커스·오류가 바뀌어도 글자와 이웃 칸이 1px도 움직이지 않는다. 2026-12-13 전에는 Native 오류(와 NumberField 포커스)가 틀
  테두리를 키워 한 줄 칸이 2pt 커지고 글자가 1pt 밀렸다.
- **포커스 색은 제품 브랜드다.** `border.focus`는 HJM의 모든 포커스 링과 같은 `contentBrand`라 제품 테마와 범위별 `brandPalette`(예: 미니앱 강조색)를
  그대로 따른다. 1px 색만 바뀌던 이전 포커스는 기본 테두리와의 명도 대비가 1.3~1.6:1이라 알아보기 어려웠다(2026-12-13 Utilverse 기기 점검).
  포커스 테두리는 안쪽 면·후광 대비 3:1 이상이다(`test/field-frame-state.test.ts`).
- **캐럿·선택 영역도 같은 색이다**(`fieldRecipe.caret`). Android는 선택 영역을 글자 위에 불투명하게 칠하므로 30%(`accentTint.border`)로, 캐럿·손잡이는 불투명으로 준다.
  iOS는 `selectionColor` 하나로 캐럿·손잡이·선택 영역을 칠한다. 제품이 `selectionColor`를 넘기면 그 값이 이긴다.
- **Web**: 편집 칸(`input`·`textarea`)은 포인터로 눌러도 포커스 틀을 그린다. 고르는 트리거(Select 트리거·NativeSelect·DatePicker 트리거)는
  키보드 포커스(`:focus-visible`)일 때만 같은 틀을 그린다. 브라우저 기본 포커스 사각형은 안쪽 입력에 그리지 않는다(`.hjm-field__input { outline: 0 }`;
  react-native-web의 `TextInput`도 `outlineStyle: "none"`). 틀이 곧 포커스 표시다.
- **Native 트리거**: Select·DatePicker 트리거는 누름 대상이라 포커스 모양을 더하지 않는다.
- 상태 전환은 `motion.fast`(120ms) 색 전환만 쓴다(Web). 움직임 줄이기에서는 즉시 바뀐다. 튀기·확대는 없다.
- 후광은 틀 밖 3에 그려지므로 틀 바로 옆에서 자르는 스크롤 영역(가로 여백 0)에서는 잘린다. 화면·시트 본문 여백 안에서는 잘리지 않는다.

### 오류 알림

`error`가 나타나거나 바뀌면 즉시(assertive) 한 번 알린다. Field·TextField·TextArea·Select·Combobox·NumberField·
CheckboxGroup·RadioGroup과 그 위에 만든 컨트롤(MessageComposer 등)이 같은 계약을 쓴다(1.30.0 이후).

- Web: 오류 전에 미리 mount된 `role="alert"` 영역 하나가 오류 id를 갖고, 컨트롤의 `aria-describedby`가 그 영역을 가리킨다.
  보이는 오류 문구는 `aria-hidden`이라 탐색 모드에서도 한 번만 읽힌다. 영역은 시각적으로 숨겨져 칸 간격을 바꾸지 않는다.
- Native: 오류 문구가 assertive live region(Android)이고, live region을 읽지 않는 iOS는 새 오류마다
  `announceForAccessibility`로 한 번 알린다.
- 제품은 같은 문구를 Notice나 별도 `role="alert"`로 다시 그리지 않는다.

근거: 2026-10-18 번뚝 DM에서 Web 필드 오류가 describedby로만 연결돼 나타날 때 낭독되지 않았고, Native iOS도 작성창·FieldGroup 외 필드 오류를 알리지 않았다. 작성창에만 숨긴 alert를 더한 첫 수정은 같은 문구를 두 번 읽게 해 공용 계약(`react/src/internal/field-error.tsx`, `react-native/src/internal/field-frame.tsx`)으로 옮겼다.
  흐림 정도는 컴포넌트 recipe에 `states.disabledOpacity`가 있으면 그 값(SearchField·PasswordField·OtpField·NumberField·Select
  0.5), 없으면 `fieldRecipe.disabledOpacity` 0.6(TextField·TextArea·Mentions·Field·NativeSelect·Combobox·DatePicker·TagsInput)이다.
  2026-10-06 전에는 틀 전체가 흐려져 잠긴 이유를 적은 도움말까지 대비가 떨어졌다.

## 배치

Native는 제품 프로필의 `tokens.fontFamily.ui`를 실제 텍스트/입력 host에 연결한다. 기본 UI stack은 OS 서체를 유지하고, 제품이 지정한 첫 named font의 등록·글리프 확인은 제품이 맡는다.

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 보이는 라벨 | 라벨이 틀 안 값 위에 선다. 최소 높이 56, 안쪽 여백 좌우 14·위아래 7, 모서리는 프로필 `radius.md`의 14/12배. 라벨은 `caption`·중간 굵기로 쉬는 상태 `textMuted`, 포커스 `contentBrand`, 오류 `danger`, 값과 placeholder는 `bodyLarge`다. `*`는 라벨과 함께 움직이고, 앞뒤 아이콘·버튼은 틀 높이의 가운데에 온다. 틀 어디를 눌러도 입력하거나 열린다. TextField·PasswordField·DateEntry·TextArea·Select·NativeSelect·Combobox·DatePicker·TimePicker, 증감 버튼을 숨긴 NumberField가 쓴다. 2027-01-01 사용자 지시로 기본 부품의 완성도를 높이려고, 떨어져 있던 라벨과 입력을 한 덩어리로 묶었다 | `fieldRecipe.inside`, Web `internal/field-inside.tsx`, Native `FieldInsideColumn` |
| 크기(라벨을 안에 두지 않는 칸) | SearchField·MessageComposer·OtpField·TagsInput·ColorPicker HEX·증감 버튼이 있는 NumberField·라벨 없는 칸·직접 만든 컨트롤의 `Field`. 컨트롤 최소 높이 44(`control.fieldHeight`, 옆에 두는 중간 Button과 같다), 안쪽 여백 좌우 `spacing.md`(16)·위아래는 한 줄 `spacing.xs`(8, `singleLinePaddingVertical`), 여러 줄 `spacing.sm`(12), 테두리 1은 높이 44 안에 든다. 여러 줄 입력은 라벨을 포함해 최소 80(`fieldRecipe.multilineMinHeight`)이고 `minVisibleLines`를 줘도 이 하한 아래로 내려가지 않는다(한 줄 시작은 MessageComposer 내부만). 폭은 부모를 채운다 | `base-recipes.ts` `fieldRecipe`, `styles.css` `.hjm-field__control` |
| 끝 아이콘 | 지우기·비밀번호 보기·증감·화살표의 그림 끝이 틀 안쪽 여백(`paddingHorizontal`)에 온다. 왼쪽 글자 시작과 같은 거리다. 누르는 영역 44는 그대로 두고 여백 쪽으로 넘친다. 제품이 `trailing`에 `IconButton`을 넣으면 `edge="end"`를 함께 준다 | Native `fieldActionOverhang`. 초점 번짐(3)은 틀 바깥에 그려지므로 입력을 담은 `ScrollView`는 좌우 여백을 `contentContainerStyle`에 둔다. 바깥에 두면 번짐의 옆이 잘린다. 2026-12-23 전에는 부품마다 12·16·24·28로 달랐다 |
| 안쪽 면 | 화면 배경과 무관하게 테마 `surface`(라이트는 흰색, 다크는 그 테마의 기본 표면색)에 컨트롤 테두리를 항상 그린다. TextField·TextArea·SearchField·MessageComposer와, 2026-12-23부터 같은 틀(`fieldFrameContract.background`)을 쓰는 Select·Combobox·NumberField·DatePicker·TimePicker·TagsInput·OtpField·ColorPicker HEX까지 공통. 2026-12-09 사용자 지시 "입력창 안쪽은 흰색이 기본이다"로, 캔버스(`bg`)를 따라 물들던 안쪽 면과 테두리 없는 회색 `filled` 변형·찾기 `filled` 외형(2026-12-07 개발 소스, 미게시)을 없앴다. 비활성·읽기 전용 상태의 처리는 따로 둔다 | `fieldRecipe.variants`, `searchFieldRecipe.colors.background`, `.hjm-field__control` |
| 간격 | 밖에 있는 라벨과 컨트롤 사이 `spacing.xs`(8). 컨트롤과 도움말·오류 사이도 `spacing.xs`(8, `fieldRecipe.support.gap`. 2026-12-23까지 Native 내장 필드는 6)다. 필드 사이 간격은 [Form](form.md) `density`가 정한다(`comfortable` `spacing.lg` 20). Form 없이 쌓을 때는 Stack `gap`으로 같은 값을 쓴다 | `styles.css` `.hjm-field`, `react-native/src/internal/field-frame.tsx` |
| 순서·정렬 | 위→아래 순서는 라벨이 든 컨트롤 → 글자 수 → 도움말 → 오류다(밖에 있는 라벨은 컨트롤 위). 필드 여러 개는 Form 안에 세로로 쌓는다 | `react-native/src/internal/field-frame.tsx` |
| 고정·스크롤 | — | — |
| 좁은 폭·큰 글자 | 큰 글자에서는 컨트롤 높이가 줄 높이에 따라 커진다. 라벨·도움말은 줄바꿈하며 자르지 않는다 | `base-recipes.ts` `fieldRecipe` |

## 꼭 지킬 것

- 라벨·도움말·오류·placeholder는 i18n 키로 넣는다. 오류 문장에 도움말을 다시 쓰지 않는다.
- 라벨을 숨기면 접근성 이름을 준다. Web `TextField`는 `label` 또는 `aria-label`, Native는 `label` 또는
  `accessibilityLabel`이 없으면 `TypeError`를 던진다.
- 정렬·높이는 `align`·`variant`·`shape` 축으로 바꾼다. Native `TextField`는 `style`을 받지 않고 배치는 `layoutStyle`로만 한다.
- 커스텀 컨트롤에는 render-prop 값을 그대로 펼쳐 라벨 연결을 끊지 않는다. Web `Field`는 `controlId`가 필수다.
- 숫자 키보드(`keyboardType` `number-pad`·`decimal-pad`·`phone-pad`·`numeric`, `inputMode` `numeric`·`decimal`·`tel`)를 여는 Native 입력은 iOS에서 return 키가 없다. 루트 Provider의 `keyboardDoneLabel`이 키보드 위 완료 키의 글자가 되며(TextField·TextArea·SearchField·PasswordField·OtpField 모두), 이 키는 그 칸의 return 키다: 누르면 `onSubmitEditing`을 부르고, 기본 `submitBehavior`(`blurAndSubmit`)일 때만 blur해 키보드가 내려간다. 숫자 칸에 `submitBehavior="submit"`을 주면 완료 키를 눌러도 포커스가 남아 키보드가 내려가지 않으므로 주지 않는다(2026-12-16 Utilverse QA, 모임 회비 걷기의 금액 칸). 칸이 자기 `inputAccessoryViewButtonLabel`이나 `inputAccessoryViewID`를 주면 그것이 이긴다([DesignSystemProvider](design-system-provider.md)).
- 비활성인 이유는 도움말(`description`)에 적는다. 도움말·오류는 흐려지지 않으므로 제품에서 따로 흐리게 하거나 색을 바꾸지 않는다.

### 글자 수 표시 (미게시)

`TextField`·`TextArea`의 `characterCount`는 틀 바로 아래, 설명(`description`) 위에 한 줄을 그린다. 앞에는 제품 문장,
끝에는 `n/max` 숫자가 온다. 계산과 상태 판정은 `@hjmds/design-contracts/character-count`의 `resolveCharacterCount`가 맡는다.
숫자는 `locale`로 HJM이 형식화하고(`1,024/1,000`), 문장은 제품이 `messages`로 준다.

```tsx
// Web (Native는 onValueChange={setPrompt})
<TextArea label={t("create.prompt")} description={t("create.countHint")} value={prompt}
  onChange={(event) => setPrompt(event.currentTarget.value)}
  characterCount={{
    min: 5, max: 500, nearLimit: 40, measure: "trimmed", overflow: "allow", locale,
    messages: {
      range: ({ min, max }) => t("create.range", { min, max }),
      remaining: ({ count }) => t("create.remaining", { count }),
      needed: ({ count }) => t("create.needed", { count }),
      over: ({ count }) => t("create.over", { count }),
    },
  }} />
```

| 옵션 | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `max` | 양의 정수 | 필수 | 상한 |
| `min` | 0 이상 정수 | `0` | 하한. 빈 값은 `short`가 아니다(손대지 않은 칸은 오류가 아니다) |
| `overflow` | `block` · `allow` | `block` | `block`은 플랫폼 `maxLength`를 걸어 상한에서 입력이 멈춘다. `allow`는 붙여 넣은 긴 초안을 지우지 않고 계속 받으며 초과를 표시한다. 이때 제출은 제품이 `status !== "over"`로 막는다 |
| `measure` | `length` · `trimmed` | `length` | `length`는 UTF-16 길이(플랫폼 `maxLength`와 같은 단위), `trimmed`는 앞뒤 공백을 뺀 길이 |
| `nearLimit` | 0 이상 정수 | `ceil(max × 0.1)` | 남은 수가 이 값 이하면 `near`(`characterCountRecipe.nearLimitRatio`) |
| `locale` | BCP 47 | 필수 | 숫자 형식. 환경 기본값으로 새지 않도록 필수다 |
| `messages` | `range` · `remaining` · `needed` · `over` 함수 | — | 상태별 문장. 없으면 숫자만 보인다 |

| 상태(`status`) | 조건(우선순위 순) | 문장 | 모양 |
| --- | --- | --- | --- |
| `over` | 길이 > `max` | `over({ count: 초과 수 })` | 행 `danger`, 숫자 semibold, 칸 오류 테두리 2·`aria-invalid` |
| `short` | 0 < 길이 < `min` | `needed({ count: 부족 수 })` | 행 `danger`, 숫자 semibold. 칸 테두리는 그대로 |
| `near` | 남은 수 ≤ `nearLimit` | `remaining({ count: 남은 수 })` | `textMuted` |
| `within` | 그 밖 | `range({ min, max })` | `textMuted` |

- 배치: `characterCountRecipe` — `label` 글자(12/18), 문장과 숫자 사이 `spacing.sm` 8, 숫자는 끝 정렬·고정폭 숫자(`tabular-nums`).
  비활성일 때도 설명처럼 흐리지 않는다.
- 접근성: Web은 행에 id를 주고 컨트롤의 `aria-describedby`(자체 → 글자 수 → 설명 → 오류 순)에 넣어 포커스할 때 읽는다.
  Native는 행을 접근성 트리에서 숨기고 문장·숫자를 입력의 `accessibilityHint` 뒤에 붙인다.
  알림은 `near`·`short`·`over`로 **들어갈 때 한 번**만 정중하게(Web `aria-live="polite"` 영역, Native `announceForAccessibility`) 한다.
  같은 상태 안에서 글자마다 알리지 않는다. 입력한 글자 낭독을 덮기 때문이다.
- `maxLength`를 함께 넘기면 `TypeError`다. 상한은 `characterCount.max` 하나로 둔다.
- `SearchField`·`PasswordField`·`OtpField`에는 없다. 자유 글 상한이 아니기 때문이다.

근거: 2026-10-23 번뚝 웹 `components/ComposerCount.tsx`와 앱 `components/TextLengthHint.tsx`가 같은 규칙(부족·초과·남은 수, `n/max`,
초과 시 오류 색)을 따로 그렸고, 웹만 남은 50자에서 숫자를 브랜드색으로 강조해 기준이 어긋나 있었다. 브랜드 강조는 옮기지 않았다.

### GestureSheetInput (Native optional-extension)

`GestureSheet` 안에서 키보드를 따라 움직이는 입력이다. `BottomSheetTextInput`의 props를 그대로 받고
TextField와 같은 테두리·글꼴·placeholder 색을 입힌다. 라벨·도움말·오류 틀은 없으므로 접근성 이름을 직접 준다.
`/sheet-gesture`만 이 optional peer를 요구한다: `@gorhom/bottom-sheet` `5.2.14`, `react-native-reanimated`(이 파일이
직접 import), 그리고 문서 기준 Gesture Handler `2.32.0`·Worklets `0.10.1`과 `GestureHandlerRootView`·`GestureSheetProvider`
설정. 없으면 tsc는 통과하고 기기 번들에서 실패한다.

## 플랫폼 차이

| 항목 | Web | Native |
| --- | --- | --- |
| 값 콜백 | `onValueChange`(+ DOM `onChange`) | `onValueChange` |
| `TextField` 앞뒤 슬롯 | `leading`, `trailing` | 없음 |
| `TextField` 진행 중 | 없음 | `busy`(편집 막음, 접근성 busy) |
| `Field` 라벨 | `label` ReactNode + `controlId` | `label` string, `controlId` 없음 |
| 비활성 커스텀 `Field` | 틀이 라벨과 자식 컨트롤을 함께 흐린다 | 라벨만 흐린다. 컨트롤은 감싸는 View 없이 틀의 직계 자식이라 `accessibilityState.disabled`를 보고 스스로 흐린다 |
| 배치 | `layoutStyle`(틀 `.hjm-field`) · `fieldClassName`(틀) · `className`·`style`(안쪽 `<input>`) | `layoutStyle`(`Field`·`TextField` 모두). `TextField`는 `style`을 받지 않는다 |
| 나머지 props·ref | `<input>` HTML 속성(`type`·`autoComplete`·`inputMode` 등)과 ref(`HTMLInputElement`) 전달 | RN `TextInput` props(`keyboardType`·`autoCapitalize`·`textContentType`·`returnKeyType`·`onSubmitEditing` 등)와 ref(`TextInput`) 전달. `style`·`onChangeText`는 받지 않는다 |

## 함정

- Web `TextField`의 `style`은 틀이 아니라 안쪽 `<input>`에 붙는다. 필드 전체의 바깥 여백·폭은 `layoutStyle`로 준다.
- Native `TextField`·`Field`의 `error`·`description`은 `string`이라 `exactOptionalPropertyTypes`에서 `undefined`를 받지
  않는다(TS2375). 위 예처럼 조건부 spread로 넘긴다. Web은 `ReactNode`라 `undefined`를 그대로 넘겨도 된다.
- Web `Field`는 `controlId`가 필수이고, Native `Field`에는 `controlId`가 없다. 공용 코드에서 같은 props 객체를 넘기지 않는다.

### 날짜 조각 직접 입력 (1.14.0 추가·실험)

알고 있는 날짜를 년·월·일로 직접 편집하려면 `DateEntry`를 사용한다.
Web `@hjmds/react/date-entry`, Native `@hjmds/react-native/date-entry`의 Field 확장이다.
원문 초안·입력 순서·오류 대상을 공유하며 입력은 기존 TextField로 렌더링한다.
[날짜 직접 입력 지침](../compositions/date-entry.md)에 배치·props·날짜 파싱 소유권이 있다.
달력에서 날짜를 고르는 경우에는 기존 DatePicker를 쓴다.


### 그룹 오류를 한 번 표시할 때

Web TextField의 `aria-invalid={true}`는 외부 오류 ID를 `aria-describedby`로 연결하는 경우에도
오류 테두리를 표시한다. Native TextField/TextArea의 `invalid`는 인라인 error 문구 없이 오류
테두리를 표시하는 옵션이다(1.14.0 추가). 같은 오류를 `accessibilityHint`로 연결하고 그룹 안내를
별도로 보여 준다. error가 있으면 해당 문구가 hint보다 우선하고, hint가 없으면 description을 쓴다.
2026-10-07 날짜 직접 입력의 큰 글자 오류가 세 번 반복된 관찰에 따라 이 경로를 추가했다.

### 관련 입력 그룹 (1.14.0 추가·실험)

여러 입력이 한 질문에 답하면 `FieldGroup`을 사용한다. Form의 제출 경계와 구분하며
`@hjmds/react/field-group`, `@hjmds/react-native/field-group`에서 제공한다.
[관련 입력 묶음 지침](../compositions/field-group.md)의 renderField 연결·오류·잠금 규칙을 따른다.

### 오류 상태의 비색상 단서(미게시)

`fieldRecipe.states.invalid.borderWidth`는 2px/2dp다. 기본 테두리1과 구별하여 브랜드 포커스와
오류색이 비슷한 제품에서도 오류를 색만으로 전달하지 않는다(2026-10-20 다에리의 제품별 오류 CSS 이관).
2026-12-13부터 포커스도 2다. 두께는 오류 칸을 다른 쉬는 칸과 가르고, 포커스 칸은 후광으로 오류 칸과 갈린다(브랜드와 오류색이 비슷한 제품 포함).
포커스된 오류 칸은 후광까지 `danger`다.
Native의 2는 틀 위 겹침(`FieldStateRing`)이 그리고 틀 자신의 테두리는 1로 남는다([상태별 틀](#상태별-틀)).
Web TextArea도 `aria-invalid`를 공통 frame에 전달한다. 오류가 비활성 입력에 남아 있어도
오류 테두리·별도 안내는 유지하며, label/control의 비활성 흐림과 기존 error 안내/읽기는 그대로다.
제품에서 `.hjm-field__control:has(...)`로 유효성을 다시 추론하거나 테두리를 덮지 않는다.
