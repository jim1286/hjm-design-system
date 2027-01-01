# ListRow

- 단계: 컴포넌트
- 상태: 배포
- 지원: Web · Native
- 적용: 1.12.1
- 검토일: 2026-12-30
- 근거: [ListRow](../../list-row.md), recipe `listRowRecipe`(`src/component-recipes.ts`)
- 스토리북: `배포/컴포넌트/데이터 표시/목록 행`

## 언제 쓰나

목록의 한 줄에 쓴다. 제목, 선택 설명, 앞(아바타·아이콘)·뒤(값·chevron·배지) 슬롯으로 구성되고,
누르면 상세로 가거나 행동을 하는 행, 정보만 보여 주는 행 모두 여기에 속한다. 행 사이 구분선은 감싸는
[List](list.md)가 소유한다.

| 화면 형태 | 쓸 것 |
| --- | --- |
| 행 한 줄 | `ListRow` |
| 행 묶음과 구분선 | [List](list.md) |
| 고정 높이 행 수백~수천 개 | [VirtualList](virtual-list.md)의 `renderItem` 안에서 `ListRow` |
| 다음 페이지 요청 | [LoadMore](load-more.md) |

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 이미지·여러 행동이 있는 카드 | [Card](card.md) |
| 이름·값 쌍 | [DescriptionList](description-list.md) |
| 체크·라디오가 행 자체 | [Checkbox](checkbox.md), [Radio](radio.md) |
| 표의 행 | [DataTable](data-table.md) |
| 밀어서 드러나는 행 행동 | [SwipeActions](swipe-actions.md) |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `ListRow` | 기본 | `@hjmds/react`, `/display` | `@hjmds/react-native`, `/data-display` |

## 최소 사용 예

```tsx
// Web
import { ListRow } from "@hjmds/react/display";

<ListRow title={t("settings.language")} description={languageName} href="/settings/language"
  trailingAccessory="disclosure" />
```

```tsx
// Native
import { Avatar, ListRow } from "@hjmds/react-native/data-display";

<ListRow title={member.name} description={member.role}
  leading={<Avatar name={member.name} decorative />} leadingShape="circle"
  trailingText={t("member.joined", { date })} onPress={() => openMember(member.id)} />

<ListRow title={t("account.delete")} tone="danger" onPress={openDeleteConfirmation} />
```

## 축과 기본값

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `density` | `compact` · `comfortable` · `relaxed` · `spacious` | `comfortable` | 최소 높이는 설명 유무(한 줄·두 줄)와 함께 정해진다 |
| `textSize` | `regular` · `large` · `{ title?, description?, trailing? }` | `regular` | `large`면 제목·설명·trailing 글자가 한 단계씩 크다. 자리별로 주면 그 글자만 바뀌고 적지 않은 자리는 `regular`다(`{ title: "large" }`, 2026-12-24 유틸버스 "쓴 곳 글씨만 크게")(`bodyLarge`→`title`, `body`→`bodyLarge`, `listRowRecipe.textSizes`). 최소 높이는 그대로라 행이 글자만큼 자란다. 2026-12-18 유틸버스 QA 18회차: "목록 글씨 크게"가 화면의 다른 글자는 키우고 행 글자만 못 키웠다(미게시) |
| `leadingShape` | `square` · `circle` | `square` | leading 프레임 크기는 recipe가 그린다 |
| `leadingIcon` | `{ render({ color, size, strokeWidth }), color?, presentation?: "plate" \| "glyph" }` | — | 개발 소스·미게시(2026-12-07, Web·Native). HJM이 그리는 행 표시. `plate`(기본)는 설정 화면 표시: 30 정사각 판(모서리 30×0.22, 연속 곡선)에 제품 `color` 한 가지 평면색, 흰 glyph 18·굵기 2(`listRowRecipe.leadingIcon.plate`). `color`가 없으면 옅은 브랜드 색조 판(`surface.brand`)에 브랜드 글자색 glyph(`content.brand`, 2027-01-01 전에는 본문색)(2026-12-08 포트폴리오 규칙 "회색 채움을 배경색으로 쓰지 않는다"로 중성 `surfaceAlt`에서 바꿨다). `glyph`는 판 없이 `glyph.sm` 20 glyph, 색은 `color` 또는 본문색, `tone="danger"` 행은 위험 색. glyph는 Lucide만 쓰고 `render`가 받은 값을 그대로 넘긴다. `leading`과 함께 주면 `TypeError`. 그러데이션·그림자 판은 없다(2026-12-07 사용자 방향) |
| `tone` | `default` · `danger` · `brand` · `warning` · `success` · `info` · `subtle` | `default` | 제목 글자색. 탈퇴 같은 파괴적 목적지 제목은 `danger`로 강조한다. `warning`·`success`·`info`는 개발 소스·미게시(2026-12-20)이며 [Text](text.md) `tone`의 같은 이름과 같은 색이다(`listRowRecipe.tones`). 선택·잠금·밀도와 독립적이고 `completed`가 우선한다 |
| `description` | 문자열(Web은 ReactNode도) · `readonly ListRowValuePart[]` | 생략 | 조각 `{ text, tone? }`의 배열을 주면 한 글로 이어 그리고 조각마다 색을 준다(개발 소스·미게시 2.10.3 이후). 줄 수(`descriptionLines`)와 읽어 주는 이름은 이어 붙인 글로 센다. 글자가 하나도 없는 배열은 설명이 없는 것과 같다 |
| `descriptionTone` | `danger` · `warning` · `success` · `info` · `brand` · `subtle` | 생략 | `description` 글자색(개발 소스·미게시 2026-12-20, `listRowRecipe.valueTones`). Text `tone`의 같은 이름과 같은 색이다. 생략하면 recipe 색(`content.secondary`) 그대로다. 아래 [값 글자 색](#값-글자-색descriptiontone--trailingtexttone) |
| `trailingTextTone` | `danger` · `warning` · `success` · `info` · `brand` · `subtle` | 생략 | 뒤 값 글자색. Native는 `trailingText`, Web은 `trailing` 칸이 물려받는 글자색이다. 생략하면 recipe 색(`content.secondary`) 그대로다 |
| `selected` | `true` · `false` | 생략 | 고른 값(`chosen`)에만 준다: 여러 선택지 중 사용자가 고르고 제품이 유지하는 값(설정값·필터·정렬 옵션 묶음). 지금 열어 보거나 편집 중인 행(`current`)에는 쓰지 않는다. 그런 행은 `current` 면을 그리는 Tree(선택 모드)·선택형 Timeline·DataTable 행·Sidebar 항목으로 표현한다. 선택된 행은 끝에 브랜드색 Lucide `check`(`glyph.sm` 20, Icon `strong` 굵기 2.5, `content.brand`)를 HJM이 그리고 배경·테두리는 칠하지 않는다(`listRowRecipe.selectionMark` = `selectionTreatmentContract.chosen.mark`, 개발 소스·미게시 2026-12-08). 같은 날 Select·Combobox·Menu·ChoiceRow 옵션도 이 `chosen` 표시로 통일했다([선택 행의 세 종류](../../theme-palette.md#선택-행의-세-종류-2026-12-08)). `false`인 행도 같은 크기의 빈 상자를 둬서 선택이 바뀌어도 trailing·제목 줄바꿈·행 높이가 움직이지 않는다. 생략한 행은 상자가 없다. 체크는 장식이라 보조기기 이름에 더하지 않는다(선택 상태는 Web `aria-pressed`·`aria-current`, Native `accessibilityState.selected`가 읽힌다) |
| `completed` | `true` · `false` | 생략 | 체크리스트 줄의 완료 상태(개발 소스·미게시 2026-12-13). `true`면 제목을 `content.tertiary`(`textSub`) 글자색에 취소선으로 그린다(`listRowRecipe.completed`, tone보다 우선). 취소선은 글자색을 따른다. 행 불투명도는 그대로다(반투명은 `disabled`의 뜻이고 끝낸 항목도 눌러 되돌린다). leading 표시는 제품 것이다. 누르는 행은 Native `accessibilityState.checked`, Web `aria-pressed`로 완료 여부를 읽힌다. 체크리스트의 모든 줄에 준다(열린 항목은 `false`). `selected`와 같이 주면 오류다 |
| `disabled` | `true` · `false` | `false` | — |
| `href`(Web) | 문자열 | — | 있으면 `<a>` 행 |
| `onClick`(Web) | `(event: MouseEvent<HTMLElement>) => void` | — | 있으면 `<button>` 행 |
| `onPress`(Native) | `(event: GestureResponderEvent) => void` | — | 있으면 누를 수 있는 행 |
| `loading`·`loadingLabel` | `boolean` · 현지화 문자열 | `false` · — | 같은 슬롯 모양의 자리표시 행. `loadingLabel`이 상태로 읽힌다. 글자 칸은 [Skeleton](skeleton.md) `text`처럼 줄 높이 안의 글자 높이 막대로 그리고 Skeleton과 같은 맥동(움직임 줄이기면 정지)을 써서, 한 화면에 섞여도 한 가지 회색으로 읽힌다(2026-12-12) |
| `loadingLeading` | `ReactNode` | — | Native, 개발 소스·미게시(2026-12-12). `loading` 동안 채운 앞 틀 대신 그 틀 안에 그리는 조각들([Skeleton](skeleton.md)). 순위 숫자+사진처럼 `leadingStyle`로 넓힌 합성 앞 칸이 한 덩어리 사각형으로 보이지 않게 한다 |
| `trailingAccessory` | `none` · `disclosure` | `none` | `disclosure`: 행을 누르면 다른 화면으로 이동한다는 chevron(`chevronEnd`, `glyph.sm` 20, `content.decorative`, Icon `regular` 굵기)을 HJM이 그린다. 장식이라 보조기기 이름에 더하지 않고 RTL에서 뒤집힌다. 제품은 `trailing`에 chevron을 직접 넣지 않는다(개발 소스, 미게시) |
| `trailingAction` | ReactNode | — | 행 명령 옆에 따로 그리는 별도 target(IconButton 등, 끝에 둘 때 `edge="end"`). 자기 `onPress`/`onClick`을 가진다 |
| `layoutStyle` | 배치 key만 | — | 행 루트 배치. Native는 슬롯 배치용 `leadingStyle`·`contentStyle`·`titleRowStyle`·`trailingStyle`·`trailingActionStyle`(모두 배치 key만)도 받는다 |
| `titleStyle`·`descriptionStyle`(Native) | — | — | 제거된 속성 — 배치는 `layoutStyle`, 제목의 위험색은 `tone="danger"`, 글자는 listRowRecipe가 정한다 |

- 상호작용: Web은 `href`면 `<a>`(selected는 `aria-current="page"`), `onClick`이면 `<button>`(selected는 `aria-pressed`),
  둘 다 없으면 `<div>`. Native는 `onPress`가 있으면 누를 수 있는 행이 된다.
- Web의 `selected`를 생략하면 일반 행동 버튼이며 `aria-pressed`를 붙이지 않는다.
  선택 가능한 행에만 `selected={true|false}`를 명시한다. 프로필 이동 행까지 토글로 읽히던 문제를
  2026-10-19에 수정했다. Native도 생략과 `false`를 구분해 `false`일 때만 체크 상자를 미리 둔다.

### 체크리스트의 완료 줄(`completed`)

할 일·장보기처럼 줄을 눌러 끝냄/되돌림을 바꾸는 목록에 쓴다(2026-12-13 Utilverse QA: 끝낸 항목이 제품이 그린 앞 동그라미 말고는
열린 항목과 같아 보였다). 체크리스트의 줄마다 `completed={item.done}`을 준다. 고른 값 하나를 표시하는 `selected`(선택 목록)와는
다른 목록이라 한 줄에 둘을 같이 주지 않는다. 누르면 상세 화면이 열리는 줄은 눌림 상태가 완료를 뜻하지 않으므로 `completed` 대신
완료 여부를 `description` 글자로 둔다. 누르지 않는 줄(`onPress`·`onClick` 없음)은 취소선이 읽히지 않으니 상태를 글자로 함께 둔다.

글자색은 `content.secondary`(`textMuted`)에서 같은 날 `content.tertiary`(`textSub`)로 옮겼다. 기기에서 `textMuted`가 본문 제목색과 거의
같아 글자색으로 그려지는 취소선이 한글 획에 묻혔고 QA가 끝낸 "우유"를 취소선 없음으로 읽었다. 완료는 장식이 아니라 상태라
본문 대비 기준(4.5, [브랜드 경계](../../brand-boundary.md)의 `textSub` 행)을 지키는 가장 옅은 글자색을 쓴다. `textWeak`는
비활성·장식 단계(대비 면제)라 쓰지 않는다.

```tsx
<ListRow title={item.title} completed={item.done} leading={item.done ? <CircleCheck /> : <Circle />} onPress={() => toggle(item)} />
```

### 값 글자 색(`descriptionTone` · `trailingTextTone`)

조건에 따라 값을 칠하는 목록에 쓴다("안 낸 학생은 금액을 파랗게", "1봉지 이하면 남은 양을 빨갛게"). 제목은 `tone`, 값은
`descriptionTone`·`trailingTextTone`으로 칠하고 값 글자는 제자리(`description`·`trailingText`)에 둔다. 2026-12-20 유틸버스 QA
35회차: 제목만 색을 받아서 미니앱이 값을 칠하려고 `trailingText`의 금액을 `trailing` 노드로 옮겼고, 둘을 함께 주면
`trailingText`만 그려져 금액이 줄과 접근성 이름에서 사라졌다.

```tsx
<ListRow title={student.name} trailingText={formatWon(payment.amount)}
  trailingTextTone={payment.paid ? undefined : "info"} />
<ListRow title={food.name} description={t("food.left", { amount: food.stock })}
  descriptionTone={food.stock <= 1 ? "danger" : undefined} />
```

두 값을 한 글자로 이어 쓰면서 하나만 칠할 때는 `description`(Web·Native)이나 Native `trailingText`에 조각을 준다. 색이 없는 조각은
`descriptionTone`·`trailingTextTone`을, 그것도 없으면 recipe 색을 따른다. 접근성 이름은 조각을 이은 글이다. 조각 사이에 빈칸이나 ` · `를
넣어 주지 않으므로 글자에 함께 적는다. Web의 뒤 값은 `trailing` 칸에 색을 가진 글자를 넣는다. 2026-12-24 유틸버스
「간식 장부」에서 "개수는 파란색으로"를 그릴 방법이 없어 추가했다.

```tsx
<ListRow title={snack.name} trailingText={[{ text: formatWon(snack.price) }, { text: ` · ${snack.count}개`, tone: "info" }]} />
<ListRow title={snack.name} description={[{ text: `${formatWon(snack.price)} · ` }, { text: t("snack.left", { count: snack.count }), tone: "info" }]} />
```

- 끝났거나 지난 줄을 회색으로 낮출 때는 `subtle`이다(개발 소스·미게시 2026-12-23, 제목 `tone`에도 있다). 체크해서 끝낸 줄이면 `completed`를 쓴다.
- 색은 Text `tone`의 같은 이름과 같은 테마 색이다. 조건에 안 맞는 줄은 생략(`undefined`)해 recipe 색으로 둔다.
- 배치·크기·줄 수·접근성 이름은 그대로다. 값이 제자리에 있으니 접근성 이름에도 그대로 읽힌다.
- 색만으로 뜻을 전하지 않는다. 값 글자 자체가 조건을 말하므로(금액, "1kg", "미납") 색을 위한 접근성 문구를 따로 더하지
  않는다. 글자가 조건을 말하지 않으면 그 사실을 글자로 둔다.
- `description`에 값이 여럿이면(「남은 양 1kg · 12월 3일」) 문자열로 주면 그 줄 전체가 칠해진다. 일부만 칠하려면 조각으로 준다.
- Native에서 `trailingText`와 `trailing`을 함께 주면 `trailingText`만 그리고 `trailing`은 그리지 않는다(접근성 이름에도 없다).
  값의 색 때문에 `trailing`에 글자를 직접 넣지 않는다.

## 배치

Native 원형 leading의 `full`은 Provider token에서 읽지만 고정 원형 역할을 유지한다. square leading은 모서리를 부여하지 않는다.

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 크기 | 행 표면(누름 배경, 포커스 링, 누를 수 있는 영역)은 부모 콘텐츠 폭보다 양쪽으로 `listRowRecipe.surfaceBleed`(= density `paddingHorizontal`, `spacing.xs` 8)씩 넓다(Web `inline-size: calc(100% + 16)` + `margin-inline: -8`, Native `marginHorizontal: -8`). 글자·leading·trailing은 부모 콘텐츠 가장자리에 놓인다. leading 프레임은 40×40(`leadingSize`), `circle`이면 `radius.full`. trailing 아이콘은 `glyph.sm` 20. 최소 높이는 아래 density 표 | `design-contracts/src/component-recipes.ts`(`listRowRecipe`), `design-contracts/src/foundations.ts`(`layout.rowHeight`) |
| 간격 | leading·content·trailing 사이 `spacing.sm` 12(`listRowRecipe.gap`). 행 안 좌우 여백 8은 표면이 바깥으로 넓어진 만큼이라 글자는 부모 콘텐츠 가장자리(기본 화면이면 여백 선 16)에서 시작한다. 위아래 여백은 아래 density 표. 행에는 테두리가 없다(Native의 투명 선택 테두리 1은 2026-12-08 선택 상자와 함께 없앴고 여백은 그대로 8). 제품은 행에 margin을 주지 않는다. 글자로 준 뒤 값(Web `trailing` 문자열, Native `trailingText`)은 제 폭을 지키고, 제목이 `resolveListRowTitleFloor`(제목에 그려지는 글자로 정한 폭, 한글 다섯 자쯤까지. 이어 붙인 이모지와 국기는 한 글자)보다 좁아질 때만 끝 쪽 정렬로 줄바꿈된다. 버튼·`Switch`·아이콘 같은 노드는 줄지 않으므로 긴 글자를 노드로 넣지 않는다 | `design-contracts/src/component-recipes.ts`(`listRowRecipe`), `react/src/styles.css`(`.hjm-list-row`) |
| 순서·정렬 | leading → content(제목·설명) → trailing → 선택 체크(`selected`) → 이동 표시(`trailingAccessory`) → `trailingAction`. 체크와 이동 표시는 행 명령(link/button) 안에 있다. 체크는 trailing 값이 있으면 그 뒤 `selectionMark.gap` 8, 없으면 행 간격 12. 이동 표시는 앞에 trailing 값이나 체크가 있으면 `accessories.disclosure.gap` `spacing.xs` 8(행 간격 12보다 좁은 iOS 값·chevron 짝), 없으면 content 뒤 행 간격 12에 놓인다. 선택과 이동은 서로 다른 사실이라 체크가 chevron을 대신하지 않고 chevron이 늘 가장 끝이다. 로딩 행은 체크·이동 표시와 같은 크기의 빈 상자를 둔다. trailing 내용(아이콘·Switch·문구)은 행의 세로 가운데에 둔다(Web `.hjm-list-row__trailing` flex 가운데, Native 행 가운데 정렬 View). `trailingAction`(두 플랫폼)은 행 명령 바깥 끝에 `listRowRecipe.gap` 12 떨어져 놓이고, 명령과 함께 하나의 표면(누름 배경)을 쓴다. 선택 체크는 명령 안, `trailingAction` 앞에 놓인다. 행동 상자의 끝은 부모 콘텐츠 가장자리에 맞으므로 ghost IconButton에 `edge="end"`를 주면 glyph 칸 끝이 여백 선 16에 온다. 행 사이 구분선·바깥 둥근 배경은 [List](list.md)가 그린다. 행은 leading 여부를 List에 알려(Web 루트 `data-leading`, Native List 항목 context) 자기 아래 `indented` 구분선이 글자 열(leading 있으면 52, 없으면 0)에서 시작하게 한다 | `react-native/src/data-display.tsx`(ListRow), `react/src/styles.css`(`.hjm-list-row__trailing`) |
| 고정·스크롤 | — | — |
| 좁은 폭·큰 글자 | 긴 제목·설명은 줄바꿈되고(`overflow-wrap: anywhere`) 행 높이가 늘어난다. 큰 글자에서도 자르지 않는다 | `react/src/styles.css`(`.hjm-list-row`) |

| density | 한 줄 | 두 줄 | 위아래 여백 |
| --- | --- | --- | --- |
| `compact` | 44 | 60 | `spacing.xxs` 4 |
| `comfortable` | 56(`layout.rowHeight.singleLine`) | 68 | `spacing.sm` 12 |
| `relaxed` | 64 | 76 | `spacing.sm` 12 |
| `spacious` | 72 | 84 | `spacing.md` 16 |

```text
화면 끝 ↓   여백 선 16 ↓                                  ↓ 여백 선 16
        ┌─8─┬──────────────────────────────────────────┬─8─┐ ← 행 표면(누름 배경), 8씩 바깥으로
        │   │[40×40]│12│ 제목(bodyLarge 500)   │12│ 값 ›│   │
        │   │leading│  │ 설명(body, secondary) │  │trail│   │
        └───┴──────────────────────────────────────────┴───┘
  섹션 제목·결과 개수(16)와 행 글자·leading(16)이 같은 선에서 시작한다
  최소 높이: comfortable 한 줄 56 · 두 줄 68
```

## 꼭 지킬 것

- Web `href`는 탐색 링크이며 `download` prop은 없다. 다운로드 속성이 필요한 파일은 [Link](link.md)를 사용한다. 큰 미리보기와 다운로드·메뉴 등 독립 행동은 Card로 구성하며 클릭 가능한 행 안에 링크를 중첩하지 않는다. 2026-10-07 파일 사례 대조에서 파일 행의 외형만으로 다운로드 지원을 추론한 대응표를 바로잡았다.

- 제목·설명은 i18n 키로 넣는다. leading의 사진·아이콘은 장식으로 두고 의미는 제목이 말한다.
- 행 안에 다른 버튼을 넣지 않는다. 별도 target은 `trailingAction`에 둔다(행 명령 옆에 따로 그린다).
- 선택 표시는 `selected`로 켠다. 선택된 행에 배경·테두리를 덧칠하거나 `trailing`에 체크를 직접 넣지 않는다(색·굵기·간격·자리 확보가 앱마다 갈라진다).
- 이동하는 행의 chevron은 `trailingAccessory="disclosure"`로 켠다. `trailing`에 `ChevronRight`·`UiGlyph`·`Icon`을 직접 넣으면 크기·색·RTL·값과의 간격이 앱마다 갈라진다. 이동하지 않는 행(Switch 설정·정보 행)에는 쓰지 않는다.
- 행은 부모가 좌우로 8 이상의 여백을 가진 곳에 둔다(화면 본문 16, Card·Sheet·SidePanel 본문, `grouped` List). 여백이 0인 상자(예: 여백 없는 분할 패널, 제품의 꽉 찬 div)에 바로 두면 표면이 잘리고 Web은 가로 스크롤이 생긴다. 그 상자에 콘텐츠 여백을 준다. HJM의 스크롤 상자는 이 여유를 스스로 만든다: VirtualList는 바깥으로 8 넓히고 안쪽 8을 두며, 스크롤 Sheet 본문은 시트 여백 끝까지 넓고 여백을 안쪽에 둔다(내부 `listRowScrollRoom`). 콘텐츠 위치는 그대로다. 화면을 바깥 Container 여백 + `contentInset="none"`으로 감싸는 구성은 지원하지 않는다([ScreenLayout](screen-layout.md#꼭-지킬-것)). `ScreenLayout contentInset="body-edge"` 본문은 자기 여백 16을 가진 전체 폭 행(ConversationRow·NotificationRow) 전용이다. ListRow·NotificationItem은 `default` 본문에 둔다(그래야 글자가 여백 선 16에 온다).
- 배치는 `layoutStyle`로 한다. 높이·여백·배경을 덮지 않는다. 밀도는 `density`로 바꾼다.
- 아바타 프레임을 제품이 다시 그리지 않는다. `leadingShape`를 쓴다.

## 플랫폼 차이

| 항목 | Web | Native |
| --- | --- | --- |
| 제목·설명 타입 | `ReactNode` | `string` |
| 자리표시 행 | `loading` + `loadingLabel` | `loading` + `loadingLabel` |
| 링크 행 | `href` | 없음(`onPress`에서 router 호출) |
| 제목 옆 메타·뒤 문구 | — | `titleMetadata`, `trailingText` |
| 뒤 값 글자색(`trailingTextTone`) | `trailing` 칸이 물려받는 글자(따로 색을 가진 Text·Icon은 제외) | `trailingText` |
| 접근성 이름 조합 | 요소 내용 | `accessibilityLabel` 없으면 제목·`metadataLabel`·설명·`trailingLabel`을 이어 붙임 |
| 기본 `density` | provider density가 compact면 `compact` | 항상 `comfortable` |

## 함정

- Web 로딩 행은 슬롯의 **존재**로 모양을 정하고 문구는 무시한다. 실제 행과 같은 슬롯을 넘겨야 높이가 맞는다.
- Native `titleStyle`·`descriptionStyle`은 제거되었다. 파괴적 목적지의 제목 강조에는 양 플랫폼 공통 `tone="danger"`를 사용한다. `tone`은 확인 절차나 삭제 실행을 대신하지 않는다.


로딩 행은 실제 ListRow의 density·한 줄/두 줄 최소 높이와 padding을 그대로 사용한다. 두 줄 결과를
예상하면 `description`을 제공한다(자리표시 중 문구 자체는 표시하지 않는다). loading 동안 행과
trailingAction은 실행할 수 없으며 실제 슬롯 내용도 마운트하지 않는다. 여러 로딩 행 중 첫 행에만
`loadingLabel`을 주고 나머지는 접근성 트리에서 숨긴다. 검색 화면도 임의 Skeleton 조립 대신 이 계약을 쓴다.

### 줄 수 제한과 길게 누르기 메뉴 (미게시, 2026-12-09)

- `titleLines`·`descriptionLines`: 제목·설명이 넘으면 그 줄 수에서 말줄임으로 끝난다(Native `numberOfLines`, Web
  line clamp). 수백 개가 쌓이는 촘촘한 목록에서 긴 소개 한 줄이 그 행만 두 배로 키우지 않게 한다(유틸버스
  MINIAPP_LIST_BROWSING_DESIGN §2-6). `titleLines`를 주면 제목 줄이 접히지 않아 `titleMetadata` 배지가 제목 옆에
  남고 제목이 줄어든다. 접근성 이름은 잘리지 않은 전체 글자다. 주지 않으면 지금처럼 자유롭게 접힌다.
- 길게 누르기 메뉴: Native ListRow는 `PressableProps`(`onLongPress`·`delayLongPress`·`accessibilityActions`·
  `onAccessibilityAction`)를 누름 호스트에 그대로 넘기므로 `ContextMenu`로 감싸면 행에서 바로 동작한다. 제품이
  행을 Pressable로 다시 감싸지 않는다. 행에 이미 준 접근성 동작(예: 해보기)은 메뉴 동작과 함께 남는다. Web은
  `ContextMenu`가 자체 호스트로 우클릭·길게 누르기를 받는다.

### 독립 행동과 라우터 연결 (미게시, 1.23.0 이후)

Web도 Native와 같이 `trailingAction`을 지원한다. 이 슬롯은 행의 link/button 바깥에 놓이므로
팔로우·삭제 같은 행동을 링크에 중첩하지 않는다. `renderLink`는 HJM이 만든 anchor props를
프레임워크 Link에 전달하는 연결점이다. 배치·제목·앞/뒤 슬롯은 HJM이 계속 만든다.
예: `renderLink={props => <Link {...props} href={props.href!} />}`.

## 근거

- 선택 체크(`selected`): 2026-12-08 사용자 결정. 선택된 행이 회색 배경(`selection.background`)과 각진 1pt `borderControl` 테두리를 그려, 둥근 `List appearance="filled"` 카드 안에서 거칠어 보였다(유틸버스 타이머 미니앱, "둥근 카드 안에서 각진 회색 상자가 거칠다"). 모든 앱의 기본을 iOS 설정처럼 배경·테두리 없이 끝의 브랜드색 체크로 바꿨다. 체크가 색 외의 선택 근거라 색만으로 선택을 전하지 않는다. 구분선과 카드는 그대로다. `listRowRecipe.states.selectedBackground`는 더 그리지 않아 recipe에서 뺐다.

- 이동 표시(`trailingAccessory`): 2026-10-23 소비 감사. 야잘알 `ChevronRight` 10곳, 유틸버스 `UiGlyph name="next"` 24곳, spint SettingsRow·PlaceRow·NearbyMapScreen 3곳이 trailing에 chevron을 직접 그렸다. iOS disclosure indicator처럼 행 의미(이동)를 HJM 축으로 두고 모양은 recipe가 소유한다. 이름은 기존 `trailing`·`trailingText`·`trailingAction` 계열을 따랐다.

2026-10-17 사용자 결정("굵기 좀더 줄여"): 모든 글자 굵기를 한 단계 낮췄다. 큰 숫자·선택 상태 600(큰 제목 단계는 같은 날 폐지), 제목·강조 500, label 500, 본문 400이며 정본은 [타이포그래피](../tokens/typography.md)다.

- 스크롤 상자의 표면 여유: 2026-10-17 1.27.2 채택 점검. Native 스크롤 Sheet는 여백 20이 ScrollView 바깥에 있어 행 표면이 시트 콘텐츠 끝(21pt)에서 잘렸다(3x 측정: 선택 테두리 위 선 21–381, 옆 선 없음 → 수정 후 옆 선 13·끝 13, 제목 위치 그대로). VirtualList와 같은 규칙이라 내부 helper 하나로 묶었다.
- trailing 세로 가운데: 2026-10-17 정렬 실측(Web 402). trailing span이 block이라 안의 inline svg가 글자 기준선에 놓여 행 가운데보다 2~2.5px 위였다(설정 334/331.5, 컬렉션 184/181.5). Native는 행 가운데(388/388)였다. trailing을 flex 가운데 상자로 바꾼 뒤 Web도 334/334, 184/184로 측정됐다.
- 글자를 여백 선에, 표면은 바깥으로: 2026-10-17 사용자 결정. 행이 누름 배경용 좌우 여백 8을 콘텐츠 안에 두어 기본 화면에서 행 글자가 16 + 8 = 24에서 시작했고, 같은 화면의 섹션 제목·검색 결과 머리("결과 N개")·설정 묶음 제목은 16에서 시작했다(Web 402 실측: 검색 결과 행 24 / 머리 16, 설정 leading 24 / 묶음 제목 16, 알림 leading 24 / "오늘" 16. Native 3x 화면 잉크: 결과 행 제목 25 / 개수 16.7 — Native는 투명 선택 테두리 1까지 더해졌다). 표면을 바깥으로 8 넓히는 방식으로 바꾼 뒤 Web 402·1280, LTR·RTL 모두 행 글자·leading 시작과 trailing 끝이 16(1280은 화면 열 기준 296)으로, Native는 결과 행 제목 잉크 16, 설정 leading 아이콘 잉크 36 → 27, 알림 42.3 → 33(프레임 16 + 아이콘 안쪽 여백)으로 측정됐다. 구분선 시작도 글자 위치(52)로 옮겼다.
- 구분선이 행의 글자 열을 따름: 2026-10-17 사용자 보고(leading 없는 행에서 구분선이 중간에서 잘림). 위 52는 leading 있는 행의 글자 위치일 뿐이라 leading 없는 행(글자 16)에서는 구분선이 68에서 시작했다. 행이 leading 여부를 List에 알리도록 바꿔 구분선 시작이 각 행의 글자 열과 같아졌다([List 근거](list.md#근거)).

### 회원 프로필 이동 (2026-10-25)

`leadingAction={label,onPress}`를 주면 leading 아바타를 본문 행과 별도 컨트롤로 렌더링한다. `onClick`/`onPress`/`href` 및 `trailingAction`과 중첩되지 않는다. NotificationItem도 같은 prop을 받는다.

회원 아바타가 놓인 `leadingShape="circle"` 행은 `leadingSize="large"`(48) 프레임을 기본으로 쓴다(2026-10-25 사용자 크기 통일). 촘촘한 기존 목록은 `leadingSize="default"`로 40 프레임을 유지한다. 아이콘 등 다른 leading의 기본 프레임은 유지한다.
