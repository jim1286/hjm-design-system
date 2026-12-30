# ListRow contract

## loading rows (2026-09-18)

`loading`은 실제 행과 **같은 높이와 슬롯 기하**를 잡는 자리표시 행이다.

제품이 목록 옆에 따로 만든 skeleton(Diairy `LoadingSkeleton`, BurnTok `FeedCardSkeleton`)은
행의 실제 높이를 모른다. 그래서 내용이 도착하면 목록이 튄다. 자리표시가 같은 컴포넌트
안에 있어야 title/description의 **line box**를 그대로 예약할 수 있다.

- 넘기는 슬롯의 *존재*가 모양을 정한다. 문구 자체는 무시되므로 실제 행과 같은 슬롯을
  주면 된다.
- 로딩 행은 상호작용하지 않는다 — 아직 활성화할 것이 없다.
- `role="status"` + `aria-busy`로 알리고, 문구(`loadingLabel`)는 제품이 현지화한다.

## trailing accessory (2026-10-23, 개발 소스·미게시)

`trailingAccessory="disclosure"`는 행이 다른 화면으로 이동한다는 의미 축이다. 모양(`chevronEnd`·`glyph.sm`·`content.decorative`·Icon `regular`)과
간격(trailing 값 뒤 `spacing.xs`)은 `listRowRecipe.accessories`가, 순서(content → trailing → accessory → `trailingAction`)는 두 renderer가 같게 지킨다.
장식이라 Web은 `aria-hidden`, Native는 보조기기에서 숨기며 행 이름에 더하지 않는다. RTL에서는 읽기 방향 끝을 가리킨다.
기존 API로는 `trailing`에 Icon을 넣는 방법뿐이었고, 제품마다 크기·색·RTL·값과의 간격이 달라졌다(야잘알 10·유틸버스 24·spint 3곳 감사).
사용법은 [사용 지침](usage/components/list-row.md)을 따른다.

## selected mark (2026-12-08, 개발 소스·미게시)

`selected`의 표현은 배경·테두리가 아니라 행 끝의 브랜드색 Lucide `check`다(`listRowRecipe.selectionMark`: `glyph.sm`·Icon `strong`·`content.brand`·trailing 값 뒤 `spacing.xs`).
이전의 `selection.background` 배경 + 각진 1pt `borderControl` 테두리는 둥근 `List appearance="filled"` 카드 안에서 거칠어 보였다(2026-12-08 사용자 결정, 유틸버스 타이머 미니앱 "둥근 카드 안에서 각진 회색 상자가 거칠다").

- 순서: content → trailing → check → disclosure chevron → `trailingAction`. 선택(이 행의 상태)과 이동(누르면 다른 화면)은 다른 사실이라 체크가 chevron을 대신하지 않는다.
- `selected`를 준 행(`true`·`false`)은 선택 가능한 묶음의 행이라 `false`여도 체크 상자를 미리 둔다. 선택이 바뀌어도 trailing 위치·제목 줄바꿈·행 높이가 그대로다. 생략한 행은 상자가 없다.
- 체크는 장식이다(Web `aria-hidden`, Native 보조기기에서 숨김). 선택 상태는 행의 `aria-pressed`·`aria-current`·`accessibilityState.selected`가 전하고, 체크가 색 외의 근거다.
- Native 행의 투명 1pt 테두리는 선택 테두리 자리였으므로 없앴다. 여백은 recipe 값 그대로라 글자·높이는 이전과 같다.

## value tones (2026-12-20, 개발 소스·미게시)

`descriptionTone`·`trailingTextTone`은 제목과 따로 값 글자(`description`, Native `trailingText` / Web `trailing` 칸이 물려받는 글자)의 색을 정한다.
값은 `danger`·`warning`·`success`·`info`·`brand`이고 `listRowRecipe.valueTones`가 Text `tone`의 같은 이름 색(`textRecipe.tones`)을 가리킨다.
제목 `tone`에도 같은 근거로 `warning`·`success`·`info`를 더했다. 생략하면 이전 색 그대로다.
`subtle`(2026-12-23)은 제목과 값에 모두 쓰는 회색이다. "다 읽은 책은 회색으로"에 답할 색이 없어 강조색으로 그려진 일에서 더했다. `muted`는 제목 색과 거의 같아 회색으로 보이지 않으므로 `completed`와 같은 `content.tertiary`를 쓴다.

- 계기: 2026-12-20 유틸버스 QA 35회차. 제목만 색을 받아서 "안 낸 학생은 금액을 파랗게" 같은 요청에 미니앱이 금액을 `trailingText`에서 `trailing` 노드로 옮겨 칠했다. Native는 둘을 함께 주면 `trailingText`만 그리고 접근성 이름에도 `trailing` 글자를 넣지 않으므로 금액이 사라졌다.
- 값 글자가 제자리에 남으므로 배치·접근성 이름은 바뀌지 않는다. 값 글자 자체가 조건을 말하므로 색만으로 뜻을 전하지 않는다.
- `trailing`+`trailingText` 동시 사용의 동작(`trailingText`만 그림)은 바꾸지 않았다. 오류로 바꾸면 이미 저장된 미니앱이 실행 중 멈춘다.
- 값 일부만 칠할 때는 글자 조각(`ListRowValuePart[]`)을 준다. Native `trailingText`는 2026-12-24, `description`(Web·Native)은 2026-12-30에 받았다. 줄 수와 접근성 이름은 이어 붙인 글로 센다. 유틸버스 미니앱에서 설명 한 줄의 값 하나만 칠할 방법이 없었다.
