# 테마 팔레트 결정 기록

`src/colors.ts`의 `THEMES` 값이 왜 지금 값인지를 적는다. 소스에는 포인터만 두는데,
`tsc`가 JSDoc을 `dist`에 그대로 실어서 긴 주석이 `./colors` 번들 예산을 넘기기 때문이다
(2026-09-14 실측: 주석만으로 raw 3.0 kB → 4.2 kB, colors를 재수출하는 tokens·recipes·
contracts·tree-select까지 연쇄로 초과).

## 다크는 라이트의 짝이어야 한다

2026-09-14 제품 보고: "다크 모드 색감이 탁하고, 포인트 색이 안 어울린다."

원인은 다크가 **두 색 계열을 섞어 쓴 것**이었다.

| 역할 | 종전 값 | 계열 |
| --- | --- | --- |
| `bg` | `#0b1026` | hsl 229° / 채도 55% — 채도 높은 인디고 |
| `surface` | `#131a36` | hsl 228° / 48% — 인디고 |
| `surfaceAlt` | `#1e293b` | hsl 217° / 33% — 슬레이트 |
| `border` | `#64748b` | hsl 215° / 16% — 슬레이트 |
| 텍스트 램프 | `#f1f5f9`…`#8292a9` | hsl 210-215° / 18-40% — 슬레이트 |

채도 높은 인디고 위에 채도 낮은 회청색 판을 얹으면 탁하게 읽힌다. 그리고 이 구조는
라이트에 짝이 없었다 — 라이트의 표면은 거의 중성 회색(hsl ~210°, 채도 9-23%)이고
채도가 높은 것은 강조색뿐이다. 즉 다크는 라이트의 다크 버전이 아니라 **다른 색 시스템**이었다.

그래서 표면과 중성 램프를 라이트와 같은 중성 계열(hsl 210-215°, 채도 11-26%)로 내렸다.
화면에서 채도가 높은 것은 강조색 하나뿐이 되고, 이것이 "포인트 색이 안 어울린다"의 답이기도
하다 — 강조색이 겉돈 이유는 주변이 이미 전부 물들어 있었기 때문이다.

**버린 대안:** 소비 제품(번뚝)의 표면만 손보기. 탁함의 원인이 이 공용 토큰이라 모든 소비자가
같은 교정을 각자 반복해야 했다.

## `primary`의 밝기 역전

다크 `primary`는 hsl 201° 90% **27%** 로, 라이트의 32%보다 **어두웠다**. 그래서 주요 동작이
배경으로 가라앉았다 — 세 표면 대비 1.93:1~2.49:1로, UI 요소가 형태로 식별되기 위한
**3:1에 미달**했다. WCAG의 텍스트 규칙은 버튼 위의 글자만 보기 때문에 이 결함을 잡지 못한다.

새 값 hsl 201° 96% 36%(`#0476b4`)는 라이트보다 밝고 세 표면 모두에서 3.20:1~3.84:1이다.
대신 흰 글자 대비가 7.56:1 → 4.93:1로 줄지만 AA는 유지한다.

**창이 좁다.** 이 색상에서 36% 미만이면 `surfaceAlt` 위에서 3:1이 깨지고, 37%를 넘으면
흰 라벨이 AA를 놓친다. 값을 조정할 때 두 경계를 함께 본다.

## 회귀 게이트

`test/contracts.test.ts`가 두 결정을 고정한다.

- `keeps the primary fill discernible against the surfaces it sits on` — 채운 컨트롤이
  형태로 보이는지(3:1). 기존 AA 검사가 못 잡던 축이다.
- `keeps neutral surfaces and text in one low-saturation family per theme` — 중성 역할의
  채도 상한 30%. 강조 역할(`primary`·`contentBrand`·`danger`·`surfaceAccent`)은 제외한다.

## 라이트 `textSub`를 AA로 올렸다 (2026-09-26)

브랜드 팔레트 대비 검사([brand-boundary.md](./brand-boundary.md))를 만들면서 기본 팔레트에 같은 기준을 돌렸더니
라이트 `textSub` `#6b7684`가 `surface`(`#f2f4f6`) 위에서 **4.19:1**로 본문 AA(4.5)에 못 미쳤다. `textSub`는
`Text tone="subtle"`의 실제 글자색이라 장식 등급으로 볼 수 없다. 같은 색상·채도에서 명도만 내린 `#65707d`
(`surface` 4.57:1, `bg` 5.04:1)로 바꿨다. 텍스트 램프 순서(`textMuted` > `textSub` > `textWeak`)는 유지된다.
모펀은 같은 이유로 이미 `textSub`를 `#626E7D`로 보정해 쓰고 있었다.

`borderControl`은 `#6b7684`를 그대로 둔다. 비텍스트 기준(3:1)이고 `surface` 위 4.19:1로 충분하다.

**버린 대안:** 검사에서 `textSub`를 본문 기준에서 빼기. 실제 글자에 쓰이는 색을 기준에서 빼면 검사가 존재 이유를 잃는다.

## 입력과 선택 항목은 흰 내부와 상태 테두리로 구분한다 (2026-09-29)

**입력 안쪽 면은 2026-12-09부터 `bg`가 아니라 `surface`다.** 이 절은 처음에 입력 틀도 `bg`로 정했지만, 제품이 `bg`에 색조를 넣으면
그 색이 입력창 안까지 번졌다. 사용자 지시 "입력창 안쪽은 흰색이 기본이다"(다크는 그 테마의 기본 표면색)에 따라 화면 배경과 무관한
`surface`를 쓴다. TextField·SearchField·TextArea는 그때 바꿨고, 공통 틀(`fieldFrameContract.background`)을 쓰는 Select·Combobox·
NumberField·DatePicker·TimePicker·TagsInput·OtpField와 ColorPicker HEX는 `bg`에 남아 있다가 2026-12-23에 맞췄다.
아래의 `bg` 규칙은 선택 항목에만 적용한다. 흰 내부와 상태 테두리로 구분한다는 결정은 그대로다.

전수 기기 확인 중 사용자가 회색·푸른색 입력/선택 배경을 제거하고, "푸른 테두리는 쓰는데 input 안은 흰색"으로 요청했다.
선택 카드·Chip·SegmentedControl·ToggleGroup은 라이트의 `bg`(`#ffffff`)를 사용한다.
다크에는 같은 역할의 `bg`를 사용해 밝은 사각형이 따로 뜨지 않도록 한다. 포커스/선택 테두리와 체크 표시는 기존 브랜드색을 유지한다.
휴지 상태 입력 테두리는 글자색 `textMuted` 대신 전용 `borderControl`을 사용한다.

공식 참조는 [Ant Design Input](https://ant.design/components/input/)의 outlined 변형(흰 active/hover 내부, 파란 active 테두리),
[Radix Text Field](https://www.radix-ui.com/themes/docs/components/text-field)의 surface/soft 변형 분리,
[Atlassian Border](https://atlassian.design/foundations/border)의 기본·선택·포커스 테두리 역할 분리다.
Ant의 원시 색상이나 낮은 테두리 대비까지 복제하지 않고, HJM의 의미 토큰과 대비를 유지한다.
포커스 링은 기존 2px 계약을 유지하며, 작은 체크·스위치 트랙·선택 날짜 표식과 주요 CTA는 넓은 입력 채움 배경과 구분한다.

**버린 대안:** 선택을 넓은 불투명 브랜드색 판으로 표현하거나 소비 앱에서 흰색 CSS만 덮어쓰기.
전자는 이번 사용자 방향과 맞지 않고 후자는 웹·네이티브 및 다크 테마에 서로 다른 표현을 남긴다.

### 전체 중립 표면으로 확대

같은 화면 검토에서 사용자가 입력뿐 아니라 회색·연한 파란색 배경 전체를 제거하되 Create draft의 진한 파란색은 유지하도록 명확히 했다.
`Surface`·Card·메뉴·목록·아바타·Skeleton·보조 버튼도 canvas를 사용하며, 경계가 사라지는 곳은 테두리로 구분한다.
`ButtonTone.primary`와 주요 CTA/FAB, 작은 체크·스위치·진행 표시, 성공·위험 상태색은 그대로 유지한다.
원시 팔레트의 surface/primary 색 자체를 흰색으로 덮지 않고 컴포넌트 배경 역할만 바꿔, 글자·아이콘·진행선의 의미가 바뀌지 않게 한다.

버튼의 배경색은 소비 화면에서 직접 지정하지 않고 `ButtonTone`의 `primary | secondary | ghost | danger | link`로 선택한다.
웹과 네이티브는 같은 `buttonRecipe`의 배경·글자·테두리 역할을 해석한다. Create draft는 `primary`를 유지하므로
일반 표면의 canvas 전환과 독립적으로 기존 브랜드 채움색을 보존한다.

## 단색 배지 판 (2026-10-18)

사용자가 제시한 오늘야구 경기 상태 배지의 단색 판과 흰 글자를 양 테마에서 유지하도록 `neutralFill`(#4e5968)·`strongFill`(#333d4b)을 추가했다. 기존 textMuted/text는 다크 모드에서 밝아지므로 판에 재사용하지 않는다. 상태색은 기존 `accentFill`과 `dangerFill`, 브랜드는 primary를 사용한다. 일반 본문과 Tag의 색 계약은 유지한다.

선택의창의 밝은 다크 브랜드 primary는 어두운 `onPrimary`를 사용하므로 이를 상태 배지의 회색·성공색 위에 재사용하면 대비가 무너진다. `onStatusFill`을 별도 역할로 두고 상태 채움의 글자와 아이콘에 함께 적용한다. 브랜드와 위험 채움은 각각 기존 `onPrimary`·`onDanger` 짝을 유지한다.

## 밝은 표면의 기본값 변경 (2026-10-21)

오늘야구의 기본 테마 적용 뒤 표와 카드의 회색 면이 두드러진다는 사용자 피드백에 따라,
이전 제품 표면색을 HJM의 밝은 테마 기본값으로 채택한다. `surface`는 `#ffffff`,
`surfaceAlt`는 `#ebeef2`다. `bg`는 기존 흰색을 유지하며 `raised` 카드도 기존처럼 `bg`를 쓴다.
다크 테마와 브랜드·상태 강조색은 이번 결정의 변경 대상이 아니다. 웹·Native가 같은 `THEMES`를 소비한다.

## 기본 선택 배경을 브랜드에서 분리한다 (2026-10-23)

휠의 하늘색과 카테고리 선택색을 비교한 뒤 사용자가 기본 테마의 뉴트럴 안을 승인했다.
(2027-01-01 대체) `surfaceSelected`는 브랜드의 옅은 톤 light `#e8f3fd`, dark `#163247`이고 글자는 `contentBrand`다. 제품이 브랜드색만 정하고 이 값을 비우면 그 브랜드색에서 만든다(`mergeBrandPalette`). 회색이던 2026-10-23 값은 흰 면 옆에서 꺼진 것처럼 보였다. 배경·글자·테두리는 `semanticColors.selection`이 묶는다.
TimePicker, Chip(그룹의 chips 표현 포함)과 `selectionTone="neutral"` SegmentedControl이 같은 선택 배경을 쓴다.
선택된 글자와 테두리는 `contentBrand`(테두리는 35%), 쉬는 Chip 테두리는 `borderControl`을 쓰며 체크·포커스 표시를 보존한다(2027-01-01).
이 결정은 위 2026-09-29 기록의 해당 선택 배경을 대체하며 입력 필드 배경은 바꾸지 않는다.
`surfaceAccent`는 브랜드 보조 배경, `primary`는 주요 동작으로 유지한다.
SegmentedControl의 `selectionTone="brand"`와 solid 탭은 브랜드 강조를 쓴다. 같은 날 후속 시각 비교에서 사용자가 강조를 기본으로 선택했으므로 SegmentedControl은 `brand`가 기본이며 `neutral`은 옵션이다(Web·Native 개발 소스, 미게시). 다른 컴포넌트의 중립 선택 역할은 유지한다.
제품은 `brandPalette`의 `surfaceSelected`로 선택 배경을 지정할 수 있다. 기존 팔레트 대비 검사에 `text`/`surfaceSelected` 4.5:1 쌍을 포함한다.

## 선택 상태 색상 기준 (2026-10-23)

기본 테마의 선택 토큰이 일부 컴포넌트에만 연결된 공백을 사용자 검토에서 확인했다.
색 이름이나 HTML `aria-selected`만으로 일괄 치환하지 않고, 제품에서 유지하는 값인지
현재 키보드/포인터 조작 위치인지에 따라 다음처럼 적용한다. 각 API의 기존 지원 플랫폼에 적용한다.

| 의미 | 종류 | 모양 | 색상 기준 | 해당 공개 표면 |
| --- | --- | --- | --- | --- |
| 목록에서 고른 값(행) | `chosen` | 행 끝 브랜드색 Lucide `check`(`glyph.sm` 20, 굵기 2.5). 면·테두리·글자 굵기 변화 없음. 고르지 않은 행도 같은 크기 빈 상자 | 표시 `content.brand` | Select·Combobox·Menu(radio·다중) 옵션, ChoiceRow 선택 시트, 선택 가능한 ListRow 묶음 |
| 상시 다중 선택 패널의 고른 값 | `chosen`(체크박스) | 앞 체크박스(`selectionControlRecipe` 상자)만. 행 면·테두리 없음 | Checkbox 계약 | TransferList 항목, DataTable(Web) 체크 열, Tree 체크 모드 |
| 지금 보는 항목(행) | `current` | 테두리 없는 면 + 주 글자 600 | `selection.background`/`selection.content` | Tree 선택 노드, 선택형 Timeline(`record`) 기록, DataTable 선택 행(Web 면만·Native 면 + 이름 칸 600), Sidebar 현재 항목 |
| 현재 조작 위치(행) | `active` | 브랜드 1px 안쪽 테두리만(Web, 면은 채우지 않음). Native는 누름 면만. 확정 선택과 합치지 않음 | `canvas`/`border.focus` | Select·Combobox·Menu·ContextMenu·Menubar의 키보드·호버 항목, CommandPalette·Mentions·TagsInput 제안의 active descendant |
| 지속되는 일반 선택 면(행 밖) | — | 면 | `selection.background`/`selection.content`, 경계가 필요하면 `selection.border` | Chip·칩 그룹, neutral SegmentedControl, filled Tabs, capsule BottomNavigation, ReactionPicker, ToggleGroup. TimePicker 휠 칸은 고른 값이지만 끝 체크 자리가 없는 칸 관용 표현이라 이 면(글자 500)을 유지하는 예외 |
| 고른 카드 | — | 흰 면 그대로, 브랜드색 1px 테두리 | `surface`/`contentBrand` | 선택 Card, `Surface tone="selected"`(2026-12-24, 아래 적용 규칙) |
| 진한 브랜드 면 | — | 면 | `primary`/`onPrimary` | `Tabs indicator="solid"`, `SegmentedControl` 기본 `selectionTone="brand"`, `BottomNavigation selection="tile"`, prominent destination |
| 작은 값 표시·현재 위치 표시 | — | 기존 전용 체크·점·밑줄·테두리 계약 | 각 계약 | Checkbox·Radio의 glyph, Switch on, Calendar 날짜 원, underline/text Tabs, 일반 BottomNavigation 아이콘·글자, Pagination·Steps·Anchor·Carousel 위치 표시, 읽기 전용 반응 요약 |
| 브랜드·장식·업무 강조 | — | 기존 | 기존 브랜드/상태 역할 | ChatMessage outgoing, 폴더 그림, liquid toast, 표의 `highlighted` 업무 강조, 브랜드 Surface/Badge, 오류·성공 등 상태 |
| 미디어 위 선택 증거 | — | 읽을 수 있는 전용 링·스크림 유지 | 기존 | ImageChoice·MediaSelection. 회색 면으로 사진을 덮지 않음 |

### 선택 행의 세 종류 (2026-12-08)

같은 "선택"이 컴포넌트마다 다른 모양(회색 면·각진 테두리·브랜드 글자·굵기)으로 그려져 뜻이 섞이던 문제를 정리했다.
행 모양은 `selectionTreatmentContract`(`@hjmds/design-contracts`)의 세 종류 하나로만 정해지고,
`collectionItemContract`·`listRowRecipe.selectionMark`·`select/combobox/menuRecipe` 표시·`timelineRecipe.item.selected`는 그 값을 가리킨다.

- 한 행에 겹치면 `active` 테두리는 항상 그리고 면은 `current`의 것이 그대로 보인다(2026-12-24, Web `active`의 캔버스 면은 어두운 묶음 메뉴에서 구멍처럼 보여 없앴다). `chosen` 체크는 내용이라 테두리와 독립이다.
- `chosen`은 글자 굵기·색을 바꾸지 않는다(줄바꿈이 움직이지 않도록). `current`는 면 대비(#f0f1f3/#fff ≈ 1.1:1)만으로는 색 외 단서가 부족해 주 글자를 600으로 올린다.
- `surfaceAlt` 바탕(`List appearance="filled"`) 안의 행은 ListRow이고 `chosen`을 쓴다. 그 바탕에서 `current` 면은 구분이 약하다.
- 체크 `content.brand`의 비텍스트 대비(3:1)는 light 6.50–7.56, dark 6.03–9.14(바탕 `canvas`·`surface`·`surfaceAlt`·`surfaceSelected`)로 `selection-treatment.test.ts`가 확인한다.
- 강제 색(Web): `current`에는 1px `Highlight` outline을 더한다. `active`의 테두리는 `box-shadow`라 강제 색에서 사라지므로 포커스 링 두께(`focusIndicatorContract.width` 2px)의 `Highlight` outline을 행 안쪽(offset −2px)에 그려 이웃 행과 겹치지 않게 한다. 두께(1px/2px)로 두 종류가 구분되고, 한 행이 둘 다이면 `active` outline이 이기며 `current`는 600 굵기로 남는다(2026-12-08 해결, `selection-treatment.browser.test.tsx`가 Chromium 강제 색 에뮬레이션으로 확인).
- 설계 경위: 포트폴리오 `docs/design/HJM_SELECTION_TREATMENT_DESIGN.md`. 개발 소스, 미게시.

행동 토글인 Button·IconButton과 현재 경로인 IconButtonLink는 2026-10-28 사용자 지시로 이 선택 면을 적용하지 않는다. 선택 전후 원래 tone 배경·테두리를 유지하며 전경 표현·채운 glyph와 접근성 상태로 선택을 알린다. 스핀트의 꽃 반응 주변에 선택 배경이 중복으로 생긴 사례에 따른 변경이다. 선택 컴포넌트의 전용 상태 계약은 해당 컴포넌트 지침이 소유한다.

### 적용 규칙

- 선택 토큰은 현재 theme과 product palette로 해석한다. 제품별 직접 색상 분기는 추가하지 않는다.
- 정적 면과 이동하는 선택 배경은 같은 역할을 쓴다. reduced motion은 이동만 바꾸며 색상 의미를 바꾸지 않는다.
- 선택 값을 표현하는 체크·굵기·radio/pressed/selected 의미와 비활성·읽기 전용 동작은 보존한다.
- `Surface tone="selected"`는 선택 Card의 공통 면이다. 2026-12-24에 회색 면에서 흰 면과 브랜드 테두리로 바꿨다. 콘텐츠 블록을
  회색으로 채우지 않는다는 2026-12-08 사용자 지시가 이 표보다 나중이고, 유틸버스 밸런스 게임에서 고른 카드가 꺼진 것처럼 보였다.
  칩·탭·휠 같은 컨트롤의 중립 선택 면은 바꾸지 않는다.
- 일반 선택을 브랜드로 보이게 하려고 primary를 바꾸거나, 포커스 위치를 확정 선택값처럼 칠하지 않는다.
- 선택 면에서 본문·보조·브랜드·위험 글자의 대비는 기존 palette 검사에서 각각 4.5:1을 확인한다.
  `textWeak`의 비활성/장식 용도는 기존 경계를 따른다.

선택 Card로 적용 범위를 넓히면서 light `textSub`가 새 회색 위에서 4.46:1인 것을 확인했다.
선택 면 `#f0f1f3`을 유지하고 `textSub`를 `#65707d`에서 `#646f7c`로 한 단계 조정해 4.52:1로 보완했다.
위 2026-09-26 값은 과거 기록이며 현재 값의 근거는 이 절이다.

### 확인 경계

이 기준은 HJM 개발 소스의 의미·renderer 연결 기준이다. 새 패키지 게시, 소비 앱의 설치 버전 채택,
각 제품 테마의 실기기 화면 확인을 대신하지 않는다. 브라우저의 light/dark·제품 선택색 override와
Native host 검사를 수행한 범위를 기록하며 실기기 결과는 따로 구분한다.

2026-10-23 개발 확인: Web/Native 선택색 회귀(정적·이동 면, 제품 override, 명시적 solid 강조,
Combobox의 확정 선택과 활성 후보 분리), 관련 선택 동작, palette 대비 검사에서 총 123건 통과했다.
당시 기본과 내장 테마 10종(2027-01-01 삭제)의 light/dark 22개 팔레트에서도 새 선택 면의 글자 대비 쌍을 확인했다.
Web의 `core-normalization.ssr.test.tsx` 중 기존 small Button/IconButton hit-slop CSS 문자열 검사
2건은 변경 전 HEAD에서도 불일치하며, 이번 선택색과 무관한 실패로 남겼다. 변경한 Card/선택 상태
검사는 통과했다. 세 패키지 소스 빌드는 통과했으며 Native 실기기 확인·패키지 게시·소비 앱 채택은 미실행이다.

같은 날 후속 수정에서 남겨 둔 실패를 해결했다. Web의 오래된 hit-slop CSS 문자열 기대는
SSR 검사에서 제거하고 기존 브라우저 검사에서 Button/IconButton의 기본 확장·명시적 0·실제 포인터
hit-test와 클릭 전달을 확인한다. Native 모션 검사는 기본 스크롤 레일의 필수 layout 측정을
허용하되 선택 항목 노출·애니메이션 미설치·모션 미실행을 검증하도록 바로잡았다.
Web core SSR 15건, 브라우저 대상 동작 1건, Native 모션 3건 모두 통과했다.
런타임 구현 변경이나 검사 skip 추가 없이 테스트의 오래된 구현 가정을 수정한 결과다.

## 다크 구분선을 조용하게 낮춘다 (2026-12-23)

레이아웃 점검(S-19)에서 다크의 카드 테두리와 구분선이 내용보다 먼저 보였다. `border`는 영역을 나누는 공유 hairline이고
더 강해야 하는 컨트롤 외곽은 `borderControl`이 맡는데, 다크 `border`만 컨트롤 기준(3:1)에 맞춰져 있었다.
`#6a788a`를 같은 중성 계열의 `#3a434f`로 바꿨다.

다크 `border`의 3:1은 2026-09-09(6079dab6, [0.9.1 이전 기록](migration-0.9.1.md))에 일부러 올린 값이다. 그때 값 `#1e293b`는
`surfaceAlt`와 같은 색이라 거의 보이지 않았고 보조 버튼 외곽도 `border`를 썼다. 보조 버튼은 같은 변경에서 `textSub`로 옮겼고,
다음 날 eaf11fb2가 `borderControl`을 분리해 `border`가 컨트롤 기준을 만족할 이유가 없어졌다.
그때의 `#64748b`는 2026-09-14(70d0786b)에 중성 계열을 옮기며 `#6a788a`가 됐다. 새 값은 예전 값보다 진해 그때의
문제로 돌아가지 않는다. 현재 면 위에서 `#1e293b`는 `bg` 1.29:1·`surface` 1.18:1·`surfaceAlt` 1.08:1이고, `#3a434f`는 1.89:1·1.73:1·1.58:1이다.

| 쌍 | 이전 | 현재 | 라이트 |
| --- | --- | --- | --- |
| `border` / `bg` | 4.21:1 | 1.89:1 | 1.23:1 |
| `border` / `surface` | 3.84:1 | 1.73:1 | 1.23:1 |
| `borderControl` / `bg` | 7.03:1 | 그대로 | 4.62:1 |

라이트만큼(1.23:1) 낮추지는 않았다. 카드 면이 canvas와 같은 곳은 이 선이 유일한 경계다.

두 renderer에서 `border`를 쓰는 자리를 함께 확인했다. 옮긴 곳은 ImageComparison의 나눔선 하나다. 사진 위에서 조작 위치를
알리는 유일한 표시라 `borderControl`을 쓴다. 나머지는 그대로 둔다: Button·IconButton `outline`과 쉬는 Chip은 글자·아이콘이
컨트롤을 알리고 hairline이 의도된 표현이다. Steps의 남은 단계는 숫자와 이름이, 접힌 Steps의 남은 칸은 채운 칸과의 대비가
상태를 알린다. Splitter 선은 두 영역의 경계이며 hover·포커스 때 강한 색으로 바뀐다. 입력 프레임은 이미 `borderControl`이다.

## 조용한 선과 옅은 채움 (2026-12-23, 미게시)

전면 개편에서 화면이 선으로 가득해 보이는 원인을 세 가지로 보고 값을 옮겼다.

| 값 | 이전(라이트 / 다크) | 현재 | 이유 |
| --- | --- | --- | --- |
| `borderControl` | `#6b7684` / `#929faf` | `#8b95a1` / `#6b7684` | 입력칸 윤곽이 내용보다 먼저 보였다. `bg`·`surface`에서 3:1(최소 3.04)은 지킨다. `surfaceAlt` 위에서는 라이트 2.61:1이므로 입력칸은 그 면에 바로 놓지 않는다 |
| 보조 버튼 윤곽 | `borderControl` | `borderControl` alpha 0.5 | 글자가 버튼을 알린다. 선은 3:1 대상에서 뺐다 |
| `accent.info` | `#6d28d9` / `#a78bfa` | `#075985` / `#51bff6` | 안내에만 보라가 섞여 브랜드와 다른 신호처럼 읽혔다 |
| 차트 첫 계열 | 파랑 | `#0369a1` / `#38bdf8` | 첫 계열을 브랜드 계열에 맞췄다. 이전 파랑은 뒤 순번에 남긴다 |

비치는 표면(`material.surface`)을 쓰는 제품은 `borderControl`을 더 진하게 정한다. 이 값 그대로면 3:1을 지키려고 면이
불투명해진다.

당시 HJM 기본, 지금은 삭제한 내장 테마, 다에리·스핀트·유틸버스 팔레트 35종을 `resolveButtonColors`·`resolveSwitchThumbColor`로 계산했다.
`weak` 글자는 4.73, `dangerWeak` 글자는 4.57, 꺼진 스위치 트랙은 3.04, 구간 선택 손잡이 면은 3.00이 가장 낮은 값이다.
흰 손잡이와 켜진 트랙은 다에리·스핀트 어두운 테마(밝은 녹색)에서 1.98:1이다. 켜짐은 손잡이 위치와 트랙 색이 함께 알린다.
