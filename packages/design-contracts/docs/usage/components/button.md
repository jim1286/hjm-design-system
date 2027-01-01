# Button

- 단계: 컴포넌트
- 상태: 배포
- 지원: Web · Native
- 적용: 1.12.1
- 검토일: 2026-10-17
- 근거: [버튼 라벨 줄바꿈](../../button-label.md), `src/base-recipes.ts`(`buttonRecipe`), `src/foundations.ts`(`control.buttonHeight`)
- 스토리북: `배포/컴포넌트/동작/버튼`, `배포/컴포넌트/동작/버튼 안에서 확인`, `배포/컴포넌트/동작/반응 선택`

## 언제 쓰나

사용자가 누르면 무언가가 일어나는 텍스트 행동에 쓴다. 저장·확인·다음 같은 화면의 주 행동,
보조 행동, 삭제처럼 되돌리기 어려운 행동이 여기에 속한다. `selected`는 항목 저장·북마크, 켜 둔
도구 막대 도구처럼 **행동 자체가 눌림 상태를 갖는 토글**에만 쓴다. 여러 선택지 중 하나·여럿을 고르거나
설정을 켜고 끄는 데는 쓰지 않는다([선택 조립 규칙](../SELECTION.md#조립-규칙필수)).

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 아이콘만 있는 행동, 도구성 행동(새로고침·추가·편집·삭제·공유·검색·필터·더보기) | [IconButton](icon-button.md) — 글자는 `label`로 |
| 화면 하단에 고정된 주 행동 | [BottomCTA](bottom-cta.md) |
| 다른 페이지·URL로 이동 | [Link](link.md), Web의 채워진 주 CTA는 `ButtonLink`(미게시). `tone="link"` 버튼은 같은 화면 안의 행동용 |
| 여러 선택지 중 하나를 고름 | [SegmentedControl](segmented-control.md), [RadioGroup](radio-group.md), [ToggleGroup](toggle-group.md), `Chip`(`selectionMode="single"`) |
| 여러 개를 고름 | `Chip`(`selectionMode="multiple"`), [CheckboxGroup](checkbox-group.md) |
| 설정 켜고 끄기 | [Switch](switch.md)(설정 목록은 [ListRow](list-row.md) + Switch) |
| 소셜 로그인 | [AuthProviderButton](auth-provider-button.md) |
| 복사 | `ClipboardButton`(Web, 아래 표) |
| 떠 있는 주 행동 | [FloatingActionButton](floating-action-button.md) |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `Button` | 기본 | `@hjmds/react`, `/actions` | `@hjmds/react-native`, `/actions` |
| `ButtonLink` | 동반(버튼형 URL 이동, 미게시) | `@hjmds/react`, `/actions` | — |
| `ClipboardButton` | 동반(복사) | `/clipboard` | — |
| `InlineConfirm` | 확장(버튼 자리에서 한 번 더 확인) | `/inline-confirm` | `/inline-confirm` |
| `ReactionPicker` | 확장(반응 고르기) | `/reaction-picker` | `/reaction-picker` |

## 최소 사용 예

```tsx
// Web
import { Button } from "@hjmds/react/actions";

<Button tone="primary" loading={saving} onClick={save}>
  {t("profile.save")}
</Button>
```

```tsx
// Native
import { Button } from "@hjmds/react-native/actions";

<Button tone="primary" loading={saving} onPress={save} fullWidth>
  {t("profile.save")}
</Button>
```

## 축과 기본값

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `tone` | `primary` · `secondary` · `outline` · `ghost` · `danger` · `dangerSecondary` · `link` | `primary` | 한 화면의 `primary`는 하나(예외는 아래 꼭 지킬 것). `outline`(미게시)은 `secondary`의 테두리를 카드 hairline(`border`)으로 옅게 한 것으로, 아이콘·라벨이 이미 뜻을 말해 테두리가 구분만 하면 되는 상단 도구·격자 칸에 쓴다(2026-12-09 Utilverse 뚝딱권 수 "옅게 바꿔줘"). 경계가 보여야 하는 행동은 `secondary`. `dangerSecondary`는 [주 행동 옆의 파괴적 보조 행동](#주-행동-옆의-파괴적-보조-행동-2026-12-08) |
| `size` | `small` · `medium` · `large` | `medium` | 높이 36 · 44 · 56 |
| `shape` | `rounded` · `pill` | `pill`(프로필 `controls.button.shape`가 있으면 그 값, 프로필 `radius.md`가 12 미만이면 `rounded`) | `radius.md` · `full`. 기본값은 `resolveDefaultButtonShape`가 정한다 |
| `align` | `center` · `leading` | `center` | `leading`은 꽉 찬 폭의 행 행동. 세로 묶음에서 버튼은 부모 폭으로 늘어나므로, 왼쪽 정렬 글 아래에 둔 `tone="link"`도 `leading`을 주어야 라벨이 글과 같은 선에서 시작한다(가운데 정렬 글 아래에서는 기본값) |
| `edge` | `start` · `end` · `both` | — | 버튼이 놓인 컨테이너 가장자리(논리 방향). `ghost`면 자기 좌우 여백만큼 그 쪽으로 내밀어 라벨·trailing 아이콘이 여백 선에 온다(투명 테두리 1을 포함해 `small` 13, `medium` 17, `large` 25, `resolveButtonEdgeOverhang`). 틀이 보이는 tone과 `link`는 움직이지 않는다. 규칙과 근거는 [IconButton](icon-button.md#근거) |
| `appearance` | `flat` · `raised` | 프로필 controls.button.appearance / 없으면 flat | 미게시. 채움이 있는 primary/secondary/outline/danger에 옆면·눌림을 제공한다. 채움이 없는 ghost/link/dangerSecondary는 항상 평면이며(투명한 면 뒤로 옆면이 비친다) 루트 입력 목표는 움직이지 않는다 |
| `fullWidth` | boolean | false | 부모 폭을 채운다. Native와 같은 축으로 Web에도 제공(미게시). 줄 안의 비율은 부모 구성이 맡는다 |
| `selected` | `boolean` | — | 눌림 상태를 갖는 행동 토글(저장·북마크, 켜 둔 도구). Web `aria-pressed`, Native 접근성 state. 선택지 고르기·설정 켜고 끄기에는 쓰지 않는다 |
| `loading` | `boolean` | `false` | 기존 문구·아이콘을 시각적으로 숨기고 중앙 스피너 하나만 표시한다. 같은 children을 유지해 크기를 보존하고 누름을 막는다. 접근성 이름·포커스는 유지한다(Web `aria-disabled`, Native는 `disableWhileLoading`으로만 옛 disabled 동작) |
| Web `onClick` | `(event: MouseEvent<HTMLButtonElement>) => void` | — | `disabled`·`loading`·`aria-disabled`이면 부르지 않는다 |
| Native `onPress` | `(event: GestureResponderEvent) => void` | — | 같은 조건에서 부르지 않는다 |
| `leading` · `trailing` | `ReactNode` | — | 라벨 앞뒤 아이콘. 버튼은 자식을 칠하거나 복제하지 않는다. 대신 이 칸과 아이콘 내용에 라벨 색과 `buttonRecipe.sizes[size].glyph`(`small`·`medium` 20, `large` 24)를 context로 알린다. glyph adapter는 `useGlyphAppearance()`로 읽고, 명시한 값이 이긴다(Native, 개발 소스·미게시, [IconButton 함정](icon-button.md#함정)) |
| `layoutStyle` | margin·width·flex·`alignSelf` | — | 배치. Web 꽉 찬 폭은 `layoutStyle={{ width: "100%" }}` |
| Native `fullWidth` | `boolean` | `false` | 부모 폭을 채운다. 가로 행동 행에서도 폭을 유지한다(미게시 보완) |
| Native `loadingLabel` · `renderLoadingIndicator` | `ReactNode` · `(props: { color: string; size: "small" }) => ReactNode` | — | 로딩 중 읽기 문구·스피너 교체 |
| Native `growWithContent` | `boolean` | `false` | 이미지 등 사용자 콘텐츠가 recipe 높이를 넘어 늘어나게 한다. 문자열·숫자 라벨은 이 옵션 없이도 줄 수에 맞춰 늘어난다 |
| `ClipboardButton` | `value: string`, `labels: { idle; copied }`, `onCopy?: (value: string) => void`, `onCopyError?: (error: unknown) => void`, `feedbackDuration?`(ms, 2000) | — | Button props를 물려받는다(`tone` 기본 `secondary`, 1.13.0 변경). 쓰는 법은 [CodeBlock](code-block.md) |
| `InlineConfirm` | `label`·`prompt`·`confirmLabel`·`cancelLabel`·`pendingLabel`·`successLabel`·`errorLabel`(모두 `string`), `onConfirm: () => void \| Promise<void>` | — | danger 버튼 → 같은 자리 확인 묶음. Promise가 거부되면 `errorLabel`을 alert로 보인다. Web만 `layoutStyle` |
| `ReactionPicker` | `label: string`, `options: readonly { id; emoji; label; count?; disabled? }[]`, `value: string \| null`, `onValueChange: (value: string \| null) => void`, `layout?: "wrap" \| "strip"`, `more?: { label; options }` | `layout` `wrap` | 제어 전용. 같은 반응을 다시 누르면 `null`. 이모지는 `strip`(대화 반응 줄)에서만 `typography.title` 18/26으로 커지고 `wrap`은 버튼 글자 크기 그대로다. `more`를 주면 끝에 `+` 토글이 생겨 카탈로그를 펼치고, 카탈로그에만 있는 이모지를 고르면 접히면서 Web 키보드 포커스가 `+` 버튼으로 간다. Web만 `layoutStyle`(루트 기본 `minWidth`보다 우선). `layout`·`more`·`layoutStyle`은 1.13.0 변경 |

### 상단 도구 예외

2026-10-21 사용자 승인: 상단 도구 줄은 `size="small" hitSlop={0}`, 버튼 영역 사이 `spacing.xxs` 4를 사용한다. 제품 앱·웹 Provider의 `minimumVisualTarget`은 끈다. 일반 작은 버튼의 기본 확장 4와 본문·하단 행동 간격 8은 유지한다. [TopBar 공통 크기](top-bar.md#상단-도구의-공통-크기)를 따른다.

`hitSlop`은 Web에서 0 이상의 px 수치, Native에서 RN `PressableProps['hitSlop']`다. Web은 포인터 확장용 pseudo-element에 반영하고 DOM 속성으로 전달하지 않는다. 생략하면 기존 크기 recipe의 확장을 유지한다.

## 배치

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 크기 | 높이 `small` 36 · `medium` 44 · `large` 56. `small`만 hitSlop 4로 터치 영역 44 | `control.buttonHeight`, `control.buttonHitSlop` |
| 간격 | 한 묶음의 버튼 사이: **가로·세로 모두 `spacing.xs` 8**(2026-10-20 사용자 요청으로 가로 기본값도 통일). 예제·제품의 `Stack`도 같은 값을 쓴다. Dialog·Sheet 행동 영역 좌우·아래 여백 `spacing.lg` 20 | `actionGroupRecipe`, `.hjm-dialog__footer`, Native Sheet footer |
| 순서·정렬 | 나란한 행동 버튼은 **보조 → 주**이고 **너비가 같다**. 하나면 줄을 채우고, 셋 이상이면 세로로 쌓는다. 취소·닫기 쪽은 경계가 보이는 `secondary`다. 쌓이면 Dialog·AlertDialog는 주 행동이 위, Sheet는 넘긴 순서 그대로다. HJM이 그리는 줄(Dialog·Sheet·SidePanel footer, AlertDialog, InlineConfirm 등)은 이 규칙을 스스로 적용한다. 버튼이 아닌 것이 섞인 footer는 제품 배치를 둔다. 목록 행 끝은 `small` + `ghost`/`secondary`, `primary` 금지 | `actionGroupRecipe.sideBySide`, 양 renderer `internal/action-row.tsx` |
| 가장자리 정렬 | 행·섹션 머리 끝의 ghost 글자 버튼(정렬 트리거, 전체 삭제)은 `edge="end"`로 라벨·화살표를 옆 글자와 같은 여백 선(16)에 맞춘다. 2026-10-17 실측: SearchScreen 정렬 화살표 29 → 16 | `base-recipes.ts` `resolveButtonEdgeOverhang`, `styles.css` `[data-edge]` |
| 고정·스크롤 | 화면 맨 아래 고정 주 행동은 Button 대신 [BottomCTA](bottom-cta.md)(안전 영역·키보드 처리) | — |
| 좁은 폭·큰 글자 | 두 버튼은 휴대폰에서도 나란하고 라벨은 두 줄까지 감긴다. 글자 배율 1.6 이상이거나 최소 폭 96 둘이 들어가지 않으면 쌓는다. 큰 글자에서는 라벨 줄 수 상한 해제 | `actionGroupRecipe.sideBySide`, [버튼 라벨](../../button-label.md) |

```text
대화상자·시트 하단                     큰 글자인 AlertDialog
┌──────────────────────────────┐      ┌──────────────────────┐
│ [    취소    ][    저장    ] │      │ [       삭제       ] │ ← primary(danger)
│   secondary ─┘   primary ─┘  │      │ [       취소       ] │
└──────────────────────────────┘      └──────────────────────┘
```

## 연속 버튼의 색상 구분 (2026-10-25)

번뚝의 ‘내 버전 만들기’와 ‘그대로 가져가기’가 같은 파란색으로 연속 표시되어 행동의 우선순위가
구분되지 않았다는 사용자 지적을 반영한다. **가로·세로로 연속되는 서로 다른 행동 버튼에는 다른 색을 쓴다.**
주 행동은 `tone="primary"`, 보조 행동은 `tone="secondary"`로 배경·글자색을 구분한다. `ghost`는 머리의 글자 버튼·지우기·건너뛰기처럼 줄을 나누지 않는 조용한 행동에 쓴다.
단순히 tone 이름만 다르게 지정하지 말고 제품 테마의 실제 색도 구분되는지 확인한다.
색은 HJM tone·semantic token으로 연결하며 버튼별 임의 색상 하드코딩이나 의미 없는 무지개색 배치는 하지 않는다.
세 개 이상이면 주 행동 하나를 강조하고 나머지 보조 행동은 같은 중립색 계열을 공유할 수 있다.
선택지·탭·토글의 같은 역할 항목은 각 선택 컴포넌트의 상태 색상 계약을 따른다.
Web·Native와 라이트·다크 테마에 동일하게 적용한다.

## 주 행동 옆의 파괴적 보조 행동 (2026-12-08)

`tone="dangerSecondary"`(개발 소스·미게시, Web·Native). 주 행동 옆에서 되돌릴 수 없는 일을 하는 보조 행동에 쓴다.
예를 들어 초안의 [삭제] [홈에 추가하기]처럼 `BottomCTA`의 `secondaryAction`이나 행동 줄의 보조 자리다.

- **외형:** secondary와 같은 위계의 테두리 버튼이다. 글자와 테두리는 테마 `danger`이고 채움이 없다.
  - 회색이나 붉은 판을 깔지 않는다.
  - `danger` 글자는 `bg`·`surface` 위에서 두 테마 모두 4.5:1 이상이다(계약 시험).
- **상태:** 눌림·비활성은 다른 tone과 같은 `buttonRecipe.opacity`(0.86 · 0.5)다. `selected`여도 위험색을 유지한다.
- **채운 `danger`와 구분:** 채운 `danger`는 그 행동이 화면의 주 행동일 때만 쓴다(확인 대화 상자의 [삭제]).
  주 행동 옆에 채운 `danger`를 두면 채운 버튼 두 개가 같은 무게로 서서 우선순위가 사라진다.
- **보조 행동이 파괴적이지 않으면** `secondary`·`ghost`다.
  - 위험색을 경고 장식으로 쓰지 않는다.
  - 확인 대화 상자의 확인 버튼은 채운 `danger`(AlertDialog `tone: "danger"`)로 둔다.
- 근거: Utilverse 초안 보기에서 "버리기"를 "삭제"로 바꾸고 라이트에서 빨갛게 보이라는 사용자 지시(2026-12-08)다. 공개 tone이 채운 `danger`뿐이어서 secondary로 남아 있었다.

## 꼭 지킬 것

- Native는 `completion.confirmed`가 확정으로 바뀔 때 [Provider `haptics`](design-system-provider.md#진동-연결-native)로 `success`를 울린다. 일반 누름에는 울리지 않는다.
- Button은 callback의 Promise를 자동으로
  기다려 성공을 판정하는 엔진이 아니다. 제품 mutation 또는 기존 action-session의 pending을
  `loading`에 연결하고 실제 확정 뒤 성공 문구를 보여 준다. 실패하면 초안을 보존하고 재시도를
  제공한다. Promise가 resolve됐다는 이유만으로 도메인 응답의 실패를 성공으로 표시하지 않는다.

- 라벨은 i18n 키로 넣는다. 자르지 말고 두 줄을 넘으면 카피를 고친다([라벨 정책](../../button-label.md)).
- 배치는 `layoutStyle`로만 한다. 색·radius·높이를 `style`/`className`으로 덮지 않는다.
  Native에서 `style`·`labelStyle`을 넘기면 실행 중 `TypeError`가 난다.
- 색은 tone과 제품 테마 토큰으로 바꾼다. 버튼마다 브랜드 색을 하드코딩하지 않는다.
- 진행 중 상태는 `loading`으로 표시하고 같은 자리에 별도 Spinner를 겹치지 않는다. children을 빈 문자열이나 다른 길이의 진행 문구로 바꾸지 않는다. 렌더러가 문구·아이콘을 숨긴 자리에 중앙 스피너만 표시하고 기존 크기·접근성 이름을 유지한다.
- `selected`도 원래 tone의 배경을 유지하므로 `primary` 버튼이면 주 행동 개수에 포함한다. Sheet·Dialog 안의 행동은 그 표면 안에서 primary 하나를 센다([Sheet](sheet.md) `footer`).

- `selected` 버튼 여러 개를 나란히 두어 하나 고르기·여러 개 고르기·켜고 끄기를 흉내 내지 않는다. 그 의도는 [선택 조립 규칙](../SELECTION.md#조립-규칙필수)의 SegmentedControl·RadioGroup·Chip·Switch를 쓴다.

- 긴 소개 화면에서 위·아래 CTA가 **동일한 행동**으로 이어지고 서로 다른 스크롤 구간에 있으면 둘 다 primary를 허용한다. 큰 글자에서 첫 CTA가 멀어지는 문제를 보완하기 위한 예외이며, 서로 다른 가입·구매 행동을 동시에 강조하는 근거로 쓰지 않는다.

## 플랫폼 차이

| 항목 | Web | Native |
| --- | --- | --- |
| 이벤트 | `onClick` | `onPress` |
| 꽉 찬 폭 | `layoutStyle={{ width: "100%" }}` | `fullWidth` |
| 로딩 문구·스피너 교체 | 없음 | `loadingLabel`, `renderLoadingIndicator` |
| 내용에 맞춰 높이 증가 | CSS가 처리 | 문자열·숫자 라벨은 자동. 사용자 콘텐츠는 `growWithContent` |
| 기본 `type` | `"button"`(폼 submit은 `type="submit"`을 명시) | 해당 없음 |


- footer 순서를 모든 본문 행동에 강제하지 않는다. 시간 선택처럼 주 행동 다음에 초기화가 오는 구성과 AlertDialog의 좁은 폭 순서는 각각 명시된 구성 계약을 따른다.

2026-10-28 사용자 지시: `selected`로 배경색을 바꾸지 않는다. 원래 tone의 배경·테두리를 유지하고 선택 테두리를 추가하지 않는다. ghost는 투명하게 남으며 primary·danger의 채움과 역상 글자색도 유지한다. 선택은 전경색·채운 아이콘 또는 상태 라벨로 표현하며 `aria-pressed`/Native 접근성 상태와 키보드 focus outline은 유지한다. 꽃 반응에 선택 면이 중복으로 생긴 사례 때문에 기존 선택 배경 지침을 대체했다. IconButton도 같은 규칙을 쓴다.

## 저장 확정 라벨과 프레임 예약 (npm 1.21.0 · 2026-10-15)

`completion={{ confirmed, label }}`는 실제 mutation의 확정 결과를 표시한다. 두 라벨의
공간을 처음부터 예약하므로 `children`을 저장 중/완료 문구로 교체하지 않는다.
`confirmed`는 현재 초안과 마지막 서버 확정 값이 같은지 제품이 판단해 전달한다.
`loading`이 true이면 확정 라벨보다 중앙 로딩을 우선한다. 타이머로 완료로 바꾸지 않는다.
버튼은 별도 live region을 만들지 않으므로 결과 안내가 필요하면 기존 결과 영역 하나로 알린다.

```tsx
// Web
<Button loading={feedback.pending} disabled={!feedback.canSubmit}
  completion={{ confirmed: feedback.currentSaved, label: t("saved") }} onClick={save}>
  {t("save")}
</Button>
```

```tsx
// Native
<Button loading={feedback.pending} disabled={!feedback.canSubmit}
  completion={{ confirmed: feedback.currentSaved, label: t("saved") }} onPress={save}>
  {t("save")}
</Button>
```

이 옵션의 children은 문자열·숫자 또는 그것들만의 배열이어야 한다. 아이콘은 기존
leading/trailing을 쓴다. 임의 JSX를 숨겨 복제하면 내부 상태·포커스가 중복되므로 허용하지
않는다. 옵션 없는 Button의 기존 JSX children 계약은 유지한다.
Web은 두 숨김 라벨을 같은 grid 영역에 놓아 두 라벨의 최대 고유 폭·높이를 예약한다.
Native는 두 숨김 라벨을 같은 flow에 항상 두어 Yoga의 최대 고유 폭을 사용하고,
현재 recipe 행 높이×줄 상한을 초기 높이로 예약한다. 각 라벨의 native layout 높이가
더 크면 최댓값을 반영한다. 따라서 짧은 라벨만 있어도 Native slot은 기존 줄 상한만큼
공간을 예약할 수 있다. 폭·글꼴·라벨이 바뀌면 두 라벨을 다시 측정한다.
상태만 바뀌는 동안에는 같은 라벨 쌍과 아이콘을 유지해야 프레임이 고정된다.

Button의 loading은 표시와 UI 재실행을 막는 기능이다. 같은 프레임의 중복 실행·늦은 응답
무효화는 기존 action-session 또는 제품 mutation이 맡는다. 저장 실패 뒤에는 입력과
마지막 확정 값을 유지한다. [버튼 완료 피드백](../compositions/action-feedback.md)의
`resolveSaveFeedback` 조합을 사용한다.

## 근거

- 알약 기본 모양과 같은 너비의 행동 줄: 2027-01-01 사용자 지시 — 기본 부품의 완성도를 높이고, "기록 삭제"처럼 버튼을 나열하는 곳은 너비를 같게 하고 취소도 경계를 보이게 한다.
- 과거 버튼 묶음 간격(세로 8·가로 12, 2026-10-20 이후 가로도 8로 대체): 2026-10-17 사용자 지시 — 세로로 쌓은 하단 버튼의 12 간격이 벌어져 보였다.
- Button은 Promise로 성공을 판정하지 않음: 2026-10-07 [Stateful Button 대조](../../../../../docs/plans/aceternity-interaction-adoption-2026-10-07.md)를 기존 [실행과 복구](../../action-session.md)와 비교했다.
- `loading` 중앙 스피너·크기 유지: 2026-10-06 독립 검증에서 이 사용자 요구가 사용 지침에 빠져 있음을 확인해 명시했다.
- `selected` 버튼 나열 금지: 2026-10-16 사용자 지적 — 예제의 선택 버튼 줄이 테두리 없는 글자처럼 보이고 폭이 제각각이었다.
- footer 순서 범위: 2026-10-06 독립 지침 재구현에서 footer 순서를 모든 본문 행동에 강제하는 것으로 읽혔다.
- 선택 테두리 없음: 2026-10-10 사용자 요청으로 선택 시 추가되는 테두리를 제거했다.

### 입체 표현과 제품 기본값 (미게시)

다에리가 별도의 버튼 프레임·spinner·press/busy/selected 엔진을 구현하던 원인인 옆면 공백을
`appearance="raised"`로 해소했다. `defineHjmDesignProfile({ controls: { button: { appearance: "raised", shape: "pill" } } })`을
Provider에 넣으면 HJM 내부의 일반 버튼도 같은 기본값을 받는다. 개별 명시 prop은 프로필보다 우선한다.
브랜드 팔레트의 primary/dangerFill/borderControl을 옆면의 기초색으로 쓰며 공유 raised.sideShade25%를 적용한다.
제품에서 별도의 상태/옆면 색을 CSS로 덮지 않는다. FAB처럼 자체 frame을 가진 다른 컴포넌트는 자체 recipe를 유지한다.

Root → side + face → leading/label/trailing/spinner 순서다. small3/medium4/large5px(pt)의 옆면은
buttonRecipe.raised.depths가 소유한다. root의 누름·포커스 목표는 그대로 두고 face만 눌려 내려갔다가120ms로 복귀한다.
동작 줄이기는 전환 시간을0으로 한다. loading은 face를 유지하고 라벨/아이콘을 시각적으로 숨긴 채 중앙 spinner 하나를 표시한다.
`loading`과 `disabled`를 함께 넘겨도 busy 동안 포커스를 유지하고 실행을 막는다. Native의 기존 physical disabled 방식은
`disableWhileLoading` 명시 opt-in만 사용한다. 보조기술에는 busy+disabled를 함께 보고한다.

양 Showcase의 Button Raised는 이 공개 API의 실행 예제다. 특정 제품의 색·자산은 포함하지 않는다.

## 버튼형 이동 링크 (Web · 미게시)

`ButtonLink`는 주요 URL 이동에 Button의 tone/size/shape/appearance와 제품 프로필을 적용하는 실제 `<a>`다.
일반 문장/보조 이동에는 Link를 사용한다. 번뚝 공개 소개·가이드가 채워진 CTA를 자체 CSS로 그리던 문제 때문에
Button의 paint resolver를 공유한다. Button은 실제 실행·제출/로딩·토글, ButtonLink는 href/target/rel/download를 보존하는 이동이다.
버튼 안 링크 또는 링크 안 버튼을 만들지 않는다. Native에는 DOM anchor가 없어 이 Web companion을 추가하지 않으며 기존 Link의 onNavigate 계약을 유지한다.

```tsx
import { ButtonLink } from "@hjmds/react/actions";
<ButtonLink href="/guides" shape="rounded">가이드 보기</ButtonLink>
```

`leading`/`trailing`, `fullWidth`/`align`/`edge`/`layoutStyle`도 Button과 같다.
`disabled` 또는 `aria-disabled`는 href를 제거하고 Tab 순서에서 제외하며 click/auxclick 콜백과 이동을 막는다.
활성 상태는 기본 anchor이므로 Enter, 링크 복사, 새 탭 열기를 유지한다. loading/completion/selected는 이동 API에 제공하지 않는다.

`ButtonLink.renderAnchor`(미게시)는 Next 등 프레임워크의 내부 이동 어댑터를 연결한다.
2026-10-20 다에리의 지도/장소 이동에서 초안 보호·오프라인 차단을 유지하기 위해 추가했다.
전달받은 anchor props와 `ref`를 실제 링크에 그대로 연결하며, `href`가 없으면 내부 라우팅도 하지 않는다.
버튼의 색/크기/초점/비활성·수정키/새 탭 의미는 HJM이 소유하고 제품은 목적지·이동 처리를 연결한다.

선택 recipe 직접 소비의 변경: `states.selected`는 전경만 소유하며 배경·테두리는 `tones[tone]`에서 읽는다. 필드 제거는 다음 contracts major 게시 대상으로 기록하며 컴포넌트의 `selected` 사용법은 동일하다.
