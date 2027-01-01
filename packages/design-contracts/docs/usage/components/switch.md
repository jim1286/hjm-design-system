# Switch

- 단계: 컴포넌트
- 상태: 배포
- 지원: Web · Native
- 적용: 1.12.1
- 검토일: 2026-10-17
- 근거: [제품 채택 1.4 §설정 한 행](../../product-adoption-1.4.md), `src/component-recipes.ts`(`switchRecipe`)
- 스토리북: `배포/컴포넌트/입력/스위치`

## 언제 쓰나

켜고 끄는 즉시 반영되는 설정 하나에 쓴다. 알림 받기, 다크 모드, 자동 재생 같은 설정 화면의 행이
대표적이다. 스위치만 모인 그룹에서는 `presentation="row"`로 **Switch 하나가 행 전체**가 된다. 아이콘이 있거나 이동하는
`ListRow`와 한 그룹에 있으면 `ListRow`의 `trailing`에 `labelVisibility="hidden"`으로 넣는다. 그래야 제목 크기와 글자 시작 자리가 이웃과 맞는다.

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 폼 제출 때 함께 보내는 동의·선택 | [Checkbox](checkbox.md) |
| 여러 항목을 함께 고름 | [CheckboxGroup](checkbox-group.md) |
| 둘 이상 중 하나를 고름 | [SegmentedControl](segmented-control.md), [RadioGroup](radio-group.md) |
| 버튼 모양의 켜짐/꺼짐 | [Button](button.md)의 `selected`, [ToggleGroup](toggle-group.md) |
| 앞 아이콘이 있는 켜고 끄는 행 | [ListRow](list-row.md)의 `leading` + `trailing`의 이름 숨긴 Switch |
| 약관 동의 묶음 | [Agreement](agreement.md) |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `Switch` | 기본 | `@hjmds/react`, `/selection` | `@hjmds/react-native`, `/inputs` |

## 최소 사용 예

```tsx
// Web
import { Switch } from "@hjmds/react/selection";

<Switch
  presentation="row"
  label={t("settings.push.title")}
  description={t("settings.push.description")}
  checked={pushEnabled}
  onCheckedChange={setPushEnabled}
/>
```

```tsx
// Native
import { Switch } from "@hjmds/react-native/inputs";

<Switch
  presentation="row"
  label={t("settings.push.title")}
  description={t("settings.push.description")}
  checked={pushEnabled}
  onCheckedChange={setPushEnabled}
/>
```

## 축과 기본값

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `presentation` | `inline` · `row` | `row`(Web·Native, 미게시) | 이름·설명이 앞, 트랙이 끝. `inline`은 툴바처럼 좁은 자리에서만 명시한다 |
| `size` | `small`(44×26) · `medium`(48×28) | `medium` | — |
| `checked`/`defaultChecked` | `boolean` | `defaultChecked` `false` | `checked`를 생략하면 비제어로 동작한다 |
| `onCheckedChange` | `(checked: boolean) => void` | — | 다음 상태를 받는다 |
| `labelVisibility` | `visible` · `hidden` | `visible` | `hidden`은 글자만 화면에서 숨기고 접근성 이름은 남긴다 |
| `description` | 문구 | — | 이름과 따로 연결한다(Web `aria-describedby`, Native `accessibilityHint` 기본값) |
| `disabled` | `boolean` | `false` | — |
| `layoutStyle` | `HjmCompositionStyleProp` | — | 루트(행) 배치. Web·Native 모두 |
| `style`(Native) | 지원하지 않음 | — | 제거된 속성 — `layoutStyle` 또는 `size`. 현재 공개 props에서 제거되었다 |

큰 글자(공통 large-text 기준)에서 `row`는 설명 아래로 track을 내린다.

## 배치

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 크기 | 트랙 `small` 44×26(thumb 22) · `medium` 48×28(thumb 24), 안쪽 여백 2. iOS·Android도 같은 크기로 그린다. 루트 최소 높이 44(`control.minTouchTarget`). 행 높이는 설명이 없으면 44. 설명이 보이는 행은 위아래 안쪽 여백 8(`rowPaddingVertical`)에 최소 56(`rowTwoLineMinHeight` = 이름 20 + 4 + 설명 16 + 8×2). Web·Native 같다. `labelVisibility="hidden"`이면 설명이 있어도 44 | `switchRecipe.sizes`·`rowMinHeight`·`rowPaddingVertical`·`rowTwoLineMinHeight`, `styles.css` `.hjm-switch[data-two-line]`, `react-native/src/inputs.tsx` |
| 간격 | 이름과 트랙 사이 `spacing.sm` 12, 이름과 설명 사이 `spacing.xxs` 4. 여러 개를 쌓을 때는 [List](list.md)(`separator`로 구분선 선택)에 넣고 Switch 사이에 Stack gap 같은 여백을 더하지 않는다. 행 간격은 행의 최소 높이·안쪽 여백이 맡는다(설명 있는 행 간격 56) | `styles.css` `.hjm-switch`·`.hjm-switch__copy`, `react-native/src/inputs.tsx` |
| 순서·정렬 | 설정 목록에서는 `presentation="row"`로 행 전체 폭을 쓰고 이름·설명이 앞(왼쪽), 트랙이 끝(오른쪽) | `styles.css` `.hjm-switch[data-presentation="row"]` |
| 고정·스크롤 | — | — |
| 좁은 폭·큰 글자 | 글자 배율 ≥ 1.6(`largeTextThreshold`)이면 `row`는 이름·설명 아래로 트랙을 내린다 | `switchRecipe.stackedTextScale`, `styles.css` `.hjm-root[data-large-text="true"]` |

```text
presentation="row"                    큰 글자(≥1.6)
┌───────────────────────────────┐      ┌───────────────────────┐
│ 알림 받기              (●──)  │      │ 알림 받기             │
│ 새 편지가 오면 알려요         │      │ 새 편지가 오면 알려요 │
└───────────────────────────────┘      │ (●──)                 │
  ↑ 이름·설명 · 간격 12 · 트랙 ↑       └───────────────────────┘
```

## 꼭 지킬 것

- Native는 사용자가 켜고 끌 때 [Provider `haptics`](design-system-provider.md#진동-연결-native)로 `selection`을 울린다. `onCheckedChange`에서 또 울리지 않는다.
- `label`·`description`은 i18n 키로 넣는다. 설정 항목과 문구는 제품 소유, 행 구조·색·접근성은 HJM 소유다.
- `row`인 Switch를 다른 Pressable·button·ListRow `onPress`로 감싸지 않는다. 행 전체가 이미 하나의 switch다.
- 기존 [ListRow](list-row.md)의 trailing control로만 둘 때는 `labelVisibility="hidden"`과 같은 `label`을 주고,
  ListRow에는 `onPress`를 두지 않는다.
- 배치는 `layoutStyle`로 한다. Native `style`은 쓰지 않는다. track·thumb 색은 recipe가 정하며 덮지 않는다.
- 저장 요청 중에는 `disabled`로 막는다. 비활성 상태도 켜짐/꺼짐이 구분되게 색이 바뀐다.

## 플랫폼 차이

| 항목 | Web | Native |
| --- | --- | --- |
| 요소 | `<button role="switch">` | `Pressable`(role `switch`) 안에 recipe로 그린 장식 트랙 |
| `label`·`description` 타입 | `ReactNode` | `string` |
| 이름 재지정 | `aria-label`/`aria-labelledby` | `accessibilityLabel`/`accessibilityHint` |
| 손잡이 이동 | CSS 전환 | `spring.move`. 첫 렌더와 동작 줄이기에서는 바로 제자리에 놓인다 |

Native는 모든 환경에서 행 `Pressable`이 단일 switch와 접근성 상태를 소유하고, 트랙·thumb은 recipe로 그린
장식 View다. 2026-12-23 전에는 iOS·Android가 RN `Switch`를 썼는데 `UISwitch`는 recipe 크기를 따르지 않아
플랫폼마다 크기가 달랐다. RN Web의 `Switch`는 `accessible={false}`여도 별도 focusable input을 만들어
이중 제어가 생기므로(2026-10-19) 브라우저 미리보기도 같은 장식 트랙을 쓴다.

## 함정

- Native는 옛 `value`/`defaultValue`/`onValueChange`를 받으면 실행 중 `TypeError`를 던진다.
  `checked`/`defaultChecked`/`onCheckedChange`를 쓴다.
- 트랙과 손잡이에는 두 플랫폼 모두 테두리가 없다(`switchRecipe.borderWidth` 0, 2026-12-23). 꺼진 트랙의 색이
  바닥과 3:1로 구분되므로, 제품 팔레트에서 `borderControl`을 옅게 바꾸면 꺼진 Switch가 배경에 묻힌다.
- Web은 `type="button"`이 기본이라 폼 안에서도 submit을 일으키지 않는다.

**설정 행의 글자 역할**

2026-10-08 Spint 설정 화면에서 Native의 고정 `bodyLarge` 항목 이름이 설명과
섹션 제목보다 지나치게 강하게 보였다. `presentation="row"`의 이름은 두 renderer
모두 `switchRecipe.rowLabelTextVariant`의 `body` 역할을 사용한다. 설명은 `caption`,
최소 터치 영역과 두 줄 행 높이는 그대로 유지한다. inline의 기존 글자 처리는 유지한다.
앱에서 Text로 이름을 다시 조립하거나 내부 글자 스타일을 덮지 않는다.

## 근거

- 기본 `row` 통일: 2026-10-17 웹·앱 비교 도구에서 같은 설정 스위치가 Web은 트랙 먼저(inline), Native는 이름 먼저(row)로 거울처럼 그려졌다.
- 설명 있는 행 56·여백 8, 쌓을 때 gap 없음: 2026-10-17 사용자 보고(알림 설정 "간격이 커") — 글자 40에 ListRow 두 줄 68을 빌린 최소 높이와 미리보기의 Stack gap 16이 겹쳐 행 간격이 84였다.
