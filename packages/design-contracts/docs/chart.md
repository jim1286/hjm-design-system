# Chart contract

검토일: 2026-10-14 · 계약: `src/chart.ts`(`@hjmds/design-contracts/components/chart`) · 색 토큰: `src/dataviz.ts`
· 사용 지침: [usage/components/chart.md](usage/components/chart.md)

**문제.** 사용자가 시간에 따른 값의 흐름(주가·기록·순위), 범주끼리의 크기 비교, 전체 안의 몫,
여러 능력치의 모양, 두 수치의 관계를 한눈에 읽는다. 선 위를 손가락으로 훑어 특정 시점의 값을
확인하고(스크럽), 누른 막대·조각의 값을 본다. 숫자 하나는 [Statistic](statistic.md), 진행 비율은
[Progress](progress.md), 연간 일별 밀도는 [ActivityHeatmap](activity-heatmap.md), 정확한 값의
비교·정렬은 [DataTable](data-table.md)이 맡는다. 이 계약은 그 사이의 **그림으로 읽는 수치**를 맡는다.

## 고정 요약의 소유권 (2026-11-06 · 개발 소스)

오늘야구에서 여러 선·채움·선택값·최고/최저가 겹친 문제와 제품 내부 개선만으로 다른 소비자가 재사용할 수 없던
문제를 해결하기 위해 `LineChart`·`BarChart`의 `summary` 옵션을 추가했다. HJM이 선택 상태·고정 값·비교 범례·축·주석의
배치를 소유하고 제품은 계열·주 계열 id·문구·단위·색을 준다. plot 전용 소비자는 기존 API를 유지한다.
`resolveChartSummary`는 주 계열과 그 수치·최고/최저를 그림 순서와 독립해 계산하며 없는 값을 0으로 바꾸지 않는다.
`resolveChartCategoryLabels`는 측정한 plot에 들어가는 범주 라벨을 고르고 각 라벨의 그릴 위치까지 정한다. `LineChart`와 세로 `BarChart`가 같은 함수를 쓴다. 선의 끝 라벨은 plot 안으로 당겨지고(2026-12-19 막대 끝 라벨 잘림), 세로 막대는 `resolveBarGeometry`가 `categoryLabels`로 plot 양끝을 줄여 끝 라벨도 자기 막대 가운데에 선다(같은 날 QA 30회차: 당겨진 "12/19"가 12/18 막대 밑에 섰다). 옛 `resolveChartCategoryTicks`는 2.8 게시 API라 남기되 deprecated다. 상세는 [사용법](usage/components/chart.md#범주-축-라벨)을 따른다.

## 결정 번복 — 2026-10-14

**이전 결정.** 2026-09 라이브러리 격차 분석은 `Chart`를 "토큰만 채택"으로 닫았고
([library-gap-analysis.md](library-gap-analysis.md)), 2026-09-29 카탈로그 정리에서 `Chart` 행을
지웠다([catalog-cleanup.md](catalog-cleanup.md)). HJM은 계열 팔레트·축·격자·범례 토큰(`dataviz`)만
고정하고 그리기는 제품 라이브러리(Recharts·victory-native·d3)에 맡겼다. 근거는 "축·툴팁·애니메이션·
접근성을 다시 만들면 제품이 차트를 두 벌 갖게 된다"였다. `src/dataviz.ts` 머리 주석이 그 근거로 이
문서를 가리켰지만 문서는 없었다.

**번복.** 2026-10-14 사용자 요청 "유명한 차트·표 라이브러리를 리버스 엔지니어링해서 우리 시스템에 흡수,
여러 타입의 차트와 표 다 흡수"에 따라 그리기를 HJM으로 옮긴다. 이전 근거의 전제가 틀렸다는 실측이 있다.
제품은 외부 라이브러리를 쓰지 않고 같은 것을 **직접 다시 만들었다** — Yajalal이 스크럽하는 선 차트
(`modules/mobile/src/components/market/StockChart.tsx`), 막대, 정렬되는 기록 표(`RecordTable.tsx`)를 자체 구현했다.
빈 값 처리·축 눈금·정렬 규칙·접근성 문장을 제품 코드가 각자 정하게 된다. 두 벌이 생기는 것은 HJM이 그릴 때가
아니라 HJM이 그리지 않을 때였다.

**바뀌지 않는 것.** `datavizSeriesPalette`·`resolveDatavizSeriesColor`·`datavizChromeTokens`의 값과 규칙은
그대로다. HJM 렌더러가 이 토큰을 소비하는 첫 번째 사용자가 된다. 이 계약이 다루지 않는 종류(아래 "넣지 않은
것")를 제품 라이브러리로 그리는 것은 여전히 허용하며, 그때도 색·축·격자는 `dataviz` 토큰을 쓴다.

## 참고한 라이브러리

공개 API와 사용 경험을 연구해 **개념만** 다시 유도했다. 어떤 라이브러리의 소스도 복사·번들하지 않았고
렌더러는 새 런타임 의존성을 추가하지 않는다(Native는 기존 `react-native-svg` host를 쓴다).

| 라이브러리 | 가져온 개념 | 가져오지 않은 것 |
| --- | --- | --- |
| react-native-wagmi-charts | 선 + 커서 십자선, 포커스된 index가 가격·날짜 텍스트를 구동, 손을 떼면 최신 값으로 복귀 | Reanimated worklet 구조, 캔들스틱 |
| victory-native (XL) | x/y key로 묶는 cartesian 데이터, chart press state, 둥근 막대, domain padding | Skia 캔버스 의존, 임의 render-prop 레이어 |
| react-native-gifted-charts | 막대·선·파이·레이더의 prop 어휘(누르면 focus, 쌓은 막대, 도넛 가운데 내용) | 수백 개의 시각 prop, 내장 애니메이션 |
| Recharts | 계열/범주 데이터 모델, 쌓기, nice 눈금, 레이더 극좌표 격자 | 합성 child 컴포넌트 트리(`<XAxis>` 등), 임의 툴팁 컴포넌트 |
| d3-shape / d3-scale | monotone-X 3차 곡선(Fritsch–Carlson), "nice" 눈금 간격(1·2·2.5·5 × 10ⁿ), band scale | d3 패키지 자체(알고리즘만 `src/chart.ts`에 다시 썼다) |
| TanStack Table | `sortDescFirst`, `sortUndefined: "last"`, 안정 정렬 row model | headless 테이블 엔진 전체 |
| AG Grid | 열 고정(pinning) — 시작 쪽 연속 열만 | 그리드 편집·가상화·열 리사이즈 |

표 두 줄(TanStack·AG Grid)은 [DataTable](data-table.md#정렬-helper와-native-renderer--2026-10-14)의 같은 날
추가분이다. 차트와 표를 한 요청으로 흡수했기 때문에 출처를 한 곳에 적는다.

## 차트 종류와 기하 함수

모든 기하는 렌더러 중립 계산이다. Web(SVG DOM)과 Native(react-native-svg)는 같은 좌표·path·접근성 문장을 받아
칠하기만 한다. 같은 입력이 두 플랫폼에서 다른 그림이 되는 것을 이 경계가 막는다.

| 종류 | 컴포넌트 | 기하 함수 | 데이터 |
| --- | --- | --- | --- |
| 선·영역(쌓은 영역 포함) | `LineChart` | `resolveLineGeometry`, `linePath`, `areaPath`, `splitSegments`, `stackValues` | `categories` + `ChartSeries[]` |
| 막대(세로·가로, 묶음·쌓기) | `BarChart` | `resolveBarGeometry`, `scaleBand`, `stackValues` | `categories` + `ChartSeries[]` |
| 파이·도넛 | `PieChart` | `resolvePieGeometry`, `arcPath` | `{ id, label, value, color? }[]` |
| 레이더 | `RadarChart` | `resolveRadarGeometry` | `categories`(3개 이상) + `ChartSeries[]` |
| 산점도 | `ScatterChart` | `resolveScatterGeometry`, `nearestScatterPoint` | `ScatterDatum[]` |
| 작은 추세선 | `Sparkline` | `linePath`, `resolveChartDomain`, `scaleLinear` | `(number \| null)[]` |
| 범례 | `ChartLegend` | — | `{ id, label, color, value? }[]` |

공용 도구: `niceTicks`·`niceStep`(축 눈금), `resolveChartDomain`(값 범위), `scaleLinear`·`scaleBand`·`pointPositions`
(좌표 변환), `nearestChartIndex`·`stepChartIndex`·`observedIndices`(포커스), `seriesExtremes`(최고·최저 표시),
`describeChart`(텍스트 대안), `validateChartSeries`(입력 검증).

`ChartSeries`는 `{ id, label, values: (number | null)[], color? }`다. `values` 길이는 `categories` 길이와 같아야 하고,
`id`는 비어 있지 않고 중복이 없으며, `label`은 비어 있지 않아야 한다. 어기면 `TypeError`/`RangeError`가 난다.
곡선은 `linear`(기본)·`monotone`·`step`, 막대 방향은 `vertical`(기본)·`horizontal`, 배치는 `grouped`(기본)·`stacked`다.

## 그림 규칙

- **빈 값은 끊김이다. 0이 아니다.** `null`(또는 유한하지 않은 수)은 관측이 없다는 뜻이다. 선은 `splitSegments`로
  그 자리에서 끊기고 양옆을 잇지 않는다. 0으로 그리면 "기록 0"이라는 다른 사실을 말하고, 이으면 없는 추세를
  지어낸다. 막대는 그 자리를 비우고, 쌓기에서는 누적에 더하지 않는다. 텍스트 대안에서는 제품이 준
  `missingLabel`로 읽힌다.
- **막대는 항상 0 기준선을 포함한다.** `resolveBarGeometry`는 `includeZero: true`로 범위를 잡는다. 막대 길이가
  값의 크기라서, 0이 아닌 곳에서 시작하면 두 배 차이가 열 배로 보인다. 선은 반대로 관측 범위로 확대한다
  (주가처럼 작은 변화를 읽는 그림). 선에서도 0을 넣어야 하면 `includeZero`를 준다. 쌓은 선(영역)은 항상 0을 넣는다.
- **순위는 뒤집은 척도로 그린다.** `invert`(`scaleLinear`의 세 번째 인자)는 최솟값을 위에 둔다. 1위·평균자책점처럼
  작을수록 좋은 값이 위로 가야 "올라갔다 = 좋아졌다"가 유지된다.
- **레이더는 모든 축이 한 범위를 공유한다.** 기본 `[0, 모든 계열의 최댓값]`, 또는 `domain`으로 고정한다. 축마다 다른
  척도를 쓰면 다각형 넓이가 아무 뜻도 없어진다. 제품 평점이 한 0–100 척도라는 실측에 맞춘 선택이다. 축은 3개 이상이어야
  한다(`RangeError`).
- **파이는 음수와 빈 값을 무시한다.** 전체의 몫은 음수일 수 없다. `resolvePieGeometry`는 0 이하·빈 값을 합계와 조각에서
  모두 뺀다. 합계가 0이면 조각이 없다. 조각은 12시 방향부터 시계 방향이며 사이 간격은 `chartRecipe.pie.padAngle` 0.012rad다.
- **쌓기에서 음수는 0 아래로 따로 쌓인다**(`stackValues`의 양수·음수 누적 분리).
- **세로 막대와 쌓은 영역의 자동 범위는 눈금에서 끝난다**(2026-12-23). 최대 39인 쌓은 막대가 가장 높은 눈금 30 위로
  올라가던 것을 0–40으로 올림한다. 제품이 준 `domain`과 `nice: false`는 그대로 따른다. 가로 막대는 값 눈금이 보이지
  않고 올림하면 막대만 짧아지므로(41 → 60) 관측 범위를 쓴다. 선은 관측 범위로 확대한다.
- **눈금은 읽기 좋은 수다.** `niceTicks`는 1·2·2.5·5 × 10ⁿ 간격만 쓴다(0/25/50, 0/23.7/47.4가 아니다).
- **곡선은 데이터를 넘어가지 않는다.** `monotone`은 Fritsch–Carlson monotone-X라 두 점 사이에서 최고·최저를 새로 만들지 않는다.
  일반 cubic/Catmull-Rom은 없는 고점을 그려 채택하지 않았다.
- **평평한 계열**은 위·아래 10%(값이 0이면 ±1)를 넓혀 가장자리에 붙지 않게 한다(`resolveChartDomain`).

## 색

- 계열 색은 `series.color ?? resolveDatavizSeriesColor(theme, index)`다. 제품 브랜드 색이나 의미가 있는 계열(우리 팀 등)은
  제품이 `color`로 주고, 나머지는 `dataviz` 팔레트(light·dark 각 8색)를 index 순서로 쓴다. 9번째부터는 순환한다. 계열이 8개를
  넘는 화면은 대개 차트가 아니라 표가 맞다.
- `tone="brand"`(LineChart·BarChart·Sparkline, 2026-12-13 Utilverse QA)는 계열이 하나뿐일 때 `color`가 없는 그 계열을
  `chartRecipe.brandSeries`(`content.brand`)로 그린다(`usesChartBrandSeries`). 제품이 브랜드 hex를 `color`로 복사하지 않고도
  테마의 포인트 색을 따르게 하려는 것이다. 계열이 둘 이상이면 무시하고 팔레트를 쓴다: 비교 계열은 서로 구분돼야 하고,
  하나만 브랜드색이면 강조 계열로 읽힌다. Web은 chrome과 같이 provider CSS 변수(`--hjm-color-content-brand`)로 칠한다.
- **상태색(info·success·warning·attention)을 계열색으로 쓰지 않는다.** 상태색은 뜻을 가진 색이라 "3번 계열"에 쓰면
  사용자가 경고로 읽는다. 오르내림의 의미 표시는 차트 밖 [Statistic](statistic.md)의 trend가 맡는다.
- 축·격자·범례·커서 글자는 차트 전용 회색이 아니라 본문 토큰이다(`chartRecipe.chrome` = `datavizChromeTokens`: 축선 `border`,
  축 글자 `textMuted`, 격자 `border` 60%, 범례 `textBody`).
- 색만으로 계열을 구분하게 두지 않는다. 계열이 둘 이상이면 범례(`ChartLegend` 또는 내장 legend)에 이름을 쓰고, 값은 텍스트
  대안으로도 읽힌다.

## 접근성

- **모든 차트는 이름과 텍스트 대안을 갖는다.** `accessibilityLabel`(Web에서는 `aria-label`로 나간다)은 필수다. 그림은
  `role="img"`(Native image)이며, `describeChart(categories, series, formatValue, missingLabel)`가 "계열: 범주 값, 범주 값…"
  문장을 만든다. 숫자 서식과 빈 값 문구는 제품이 공급한다 — HJM은 숫자를 어떤 언어로도 직접 서식하지 않는다.
- **스크럽 가능한 선은 끌지 않고도 탐색된다.** Web은 `role="slider"`, `aria-valuetext`(포커스된 범주와 값), `ArrowLeft`/`ArrowRight`/
  `Home`/`End`. Native는 `accessibilityRole="adjustable"`과 increment/decrement 동작이다. 둘 다 `stepChartIndex`로 **관측값이 있는
  index만**(`observedIndices`) 이동한다 — 빈 칸에 멈추지 않는다.
- 막대·파이·산점도의 누름 선택은 같은 값을 텍스트 대안과 범례에서도 읽을 수 있으므로 별도 접근성 탐색 단위를 만들지 않는다.
- `Sparkline`은 `accessibilityLabel`이 없으면 장식으로 취급해 보조 기술에서 숨긴다. 옆에 같은 값을 말하는 Statistic이
  있는 자리(목록 행·표 셀)를 위한 기본값이다. 혼자 의미를 전달하면 이름을 준다.

## 스크럽(LineChart)

1. 누른 채 가로로 끌면 손가락 x에 가장 가까운 관측 index(`nearestChartIndex`, 후보 `observedIndices`)로 포커스가 옮겨 간다.
   `onFocusChange(index, { scrubbing: true })`가 불리고, 커서 위에 `cursorLabel(index)`(기본 `categories[index]`) 말풍선이 뜬다.
2. 손을 떼면 기본 포커스(마지막 관측 index)로 돌아가고 `onFocusChange(index, { scrubbing: false })`가 불린다. 제품의 "현재 값"
   텍스트는 이 콜백으로 갱신한다(wagmi-charts의 가격 텍스트와 같은 구조).
3. 세로로 끄는 것은 페이지 스크롤이다. Native는 `|dy| > |dx|`일 때 PanResponder가 응답권을 넘기고, Web은 pointer event와
   `touch-action: pan-y`로 같은 결과를 낸다. 스크롤 화면 안의 차트가 스크롤을 삼키지 않게 하는 규칙이다.
4. 포커스된 점은 halo(`chartRecipe.line.focusHaloRadius` 9, 불투명도 0.25) + 점(반지름 4.5)과 세로 커서선으로 그린다. 끄는 중이
   아니면 커서선은 점선(`chartRecipe.cursor.dash` [2, 3])이다.
5. 제어는 `focusIndex`(+ `onFocusChange`), 비제어는 `defaultFocusIndex`다. `extremes`를 주면 포커스가 없을 때 첫 계열의 최고·최저
   (`seriesExtremes`)에 제품 문구 라벨을 붙인다.

`BarChart`는 누름·끌기로 범주를 고르고, 포커스가 있으면 나머지 막대를 `chartRecipe.bar.restOpacity` 0.4로 낮춘다.
값이 0인 막대는 길이가 0이라 그려지지 않는다(쌓기·묶음 모두). 0이 아닌 값은 아주 작아도 최소 1px을 둔다. 2026-12-19까지는
모든 값에 1px 하한을 둬서 0마다 색 선이 생겼다(빈 날의 바닥, 위에 0인 계열이 얹힌 쌓은 막대의 꼭대기). 0 막대도 `bars`에는
남아 포커스·`showValues` 값 글자·값 변화 모션의 출발점이 된다. 0과 빈 관측(`null`)은 그림이 아니라 말풍선·텍스트 대안·값 글자
(`formatValue(0)` 대 `missingLabel`)로 구분된다.
세로 막대의 말풍선은 `cursorLabel(index)`(LineChart와 같은 시그니처, 기본은 범주 + 값)이다. `showFocusLabel`이면 꺾은선처럼 plot 위에 말풍선 줄(`spacing.xxxl`)을 두고, Native 말풍선은 글자 폭만큼 넓다(고정 88pt 상자가 "12월 13일 · 열기 54"를 잘랐고 맨 위 가로선과 가장 높은 막대를 덮었다, 2026-12-19).
`PieChart`는 조각 선택(`selectedId`/`onSelect`), `ScatterChart`는 가장 가까운 점(32px 안, `nearestScatterPoint`) 포커스를 쓴다.

## HJM 기본값 (`chartRecipe`)

| 항목 | 값 |
| --- | --- |
| 높이 | `sparkline` 28 · `compact` 128 · `regular` 180(LineChart·BarChart 기본) · `tall` 240 |
| plot 여백(축 없음) | 위 `spacing.lg` 20 · 오른쪽 `spacing.xs` 8 · 아래 `spacing.xs` 8 · 왼쪽 `spacing.xs` 8 |
| plot 여백(축 있음) | 위 `spacing.md` 16 · 오른쪽 `spacing.xs` 8 · 아래 `spacing.lg` 20 · 왼쪽 36(y 눈금 글자 칸) |
| 선 | 두께 2.4 · 점 반지름 4.5 · 포커스 halo 9 / 0.25 |
| 영역 채움 | 위 0.32 → 아래 0 그라데이션 |
| 막대 | 모서리 `radius.sm`/2 = 4 · 최대 두께 28 · band padding 0.36 · 묶음 간격 2 · 비포커스 0.4 |
| 파이 | 도넛 안쪽 비율 0.62 · 조각 간격 0.012rad · 조각 라벨 최소 비율(`minLabelPercent`) 4% |
| 레이더 | 단계 4 · 선 두께 2 · 채움 0.22 · 라벨 거리 `spacing.sm` 12 |
| 산점도 | 점 반지름 5 · 포커스 8 |
| Sparkline | 72 × 28 · 선 두께 1.8 · 안쪽 여백 2 |
| 커서·기준선 | 커서 `stroke.subtle` 1, 점선 [2, 3] · 기준선 점선 [2, 4] |

## 넣지 않은 것

측정된 제품 요구가 없어 계약하지 않는다. 필요한 제품은 이 문서를 갱신하고 vertical slice로 축을 연다. 그 전에는 제품
라이브러리를 써도 되고, 색·축은 `dataviz` 토큰을 쓴다.

- 캔들스틱(OHLC)·박스 플롯·히스토그램 bin 계산·지도·트리맵·sankey
- 확대·이동(zoom/pan), brush 범위 선택, 이중 y축, 로그 척도
- 임의 컴포넌트 툴팁 — 포커스 값은 제품이 `onFocusChange`로 받아 차트 밖 텍스트로 보여 준다(값이 화면 읽기 도구와 큰 글자
  배치에서 같은 자리에 남는다)
- 데이터 변경 사이 path morph 애니메이션, 실시간 스트리밍 창
- 차트 안 번역·숫자 서식 — 모든 문구와 서식은 제품 공급

## 카탈로그

`Chart`는 2026-09-29에 지운 이름을 같은 이름으로 되살린다(`data-display`, Web·Native). 공개 컴포넌트 `LineChart`·`BarChart`·`PieChart`·
`RadarChart`·`ScatterChart`·`Sparkline`·`ChartLegend`는 이 한 계약의 동반 API다 — 같은 `ChartSeries` 모델·색 규칙·포커스·텍스트 대안을
공유하므로 종류마다 계약을 따로 두지 않는다. 당시 동결 예외는 `docs/catalog-freeze.json`에 보존하며 현재 등록은 [공통 기준](stable-promotion.md#카탈로그-등록과-공개-api-분류)을 따른다.

## Renderer와 검증

- Web `@hjmds/react/chart`(SVG DOM), Native `@hjmds/react-native/chart`(react-native-svg)는 같은 이름·prop을 쓴다.
- 계약 검사는 `test/chart.test.ts`(기하·빈 값·쌓기·척도·포커스·텍스트 대안)다.
- 2026-10-14 작성 시점에 두 renderer는 구현 중이다. renderer 테스트·Storybook(`배포/컴포넌트/데이터 표시/차트`)·기기 확인 결과는
  들어온 뒤 이 절에 따로 기록한다. 계약 검사 통과를 renderer 검증이나 제품 반영으로 보고하지 않는다.

## 도넛 항목 제외 (2026-10-15, Lucian 097)

선택 강조만으로 범주를 제외한 것처럼 보이던 차이를 해소하기 위해 PieChart에 controlled `exclusion`을 추가했다.
`excludedIds`, `onExcludedIdsChange`, 제품 문구 `label(datum,included)`를 전달한다. 기존 selectedId/onSelect는 강조만 소유하며 별도 범례 checkbox가 분모를 바꾼다.
공유 `resolvePieVisibility`가 원본 인덱스를 보존해 색 변화를 막고, 합계와 geometry에서 제외값을 null로 처리한다.
`centerContent`는 기존 ReactNode 또는 `(summary) => ReactNode`를 받는다. summary.total은 실제 포함된 관측값 합계, observedCount는 실제 관측 수다.
모두 제외/0/미관측이면 조각이 없고 합계 0이다. 100%나 가짜 조각을 만들지 않는다. 제외된 항목이 다시 포함되면 원래 색과 선택 강조를 되찾는다.
Native도 포함 여부 checkbox와 독립된 강조 행동을 제공한다. onExcludedIdsChange는 데이터 자체를 삭제하지 않는다.
미게시 개발 API이며 제품 데이터/선택의 controlled 반영은 소비 제품이 소유한다.

## 실제 데이터 교체와 스크럽 강조 (미게시 · 2026-10-15)

Lucian 095·096의 도형 전환을 별도 차트로 복제하지 않고 기존 `BarChart`·`LineChart`의
`animateChanges` 옵션으로 연결한다. 입력 계열·범주가 바뀌면 기존 기하 함수가 새 축·범위·실제
값을 계산하고, 선/영역 경로 또는 막대 경계만 220ms 동안 이전 표현에서 새 표현으로 옮긴다.
축·텍스트 대안·값 표시는 최신 입력을 즉시 사용한다. 전환 중간 경로는 관측값이 아니다.
Web은 SVG attribute를 갱신한다. Native는 프레임마다 React state로 막대 경계·경로를 그린다(2026-12-19).
그 전에는 Native도 `setNativeProps`로 기하만 고쳤는데, Fabric은 그 값을 React 노드와 따로 두었다가 전환 중
React가 같은 도형을 다른 prop(투명도·도메인만 바뀐 y) 때문에 다시 그리면 중간 값을 React 노드에 굳히고, 그 뒤
도형을 건드리지 않는 커밋이 그 값을 화면에 되돌렸다(Utilverse 「추세」 QA 31·32회차: 기간을 바꾼 뒤 막대가 이전 기간
모양이나 94% 지점에 멈췄다가 막대를 누르면 풀렸다). 값을 쓰는 곳을 React props 하나로 두고, 프레임 비용은 아래
200개·1,024점 상한으로 묶는다.
같은 계열 id와 범주 문자열(+동일 문자열의 발생 순서)이 막대의 정체성이다. 비제어 선택도
같은 범주를 따라가며 삭제되면 해제한다. 해제는 영구이며 `onFocusChange(null, { scrubbing: false })`로 알린다.
2026-12-19까지 구현은 범주가 없는 동안 선택을 숨기기만 하고 저장해 두어, 같은 범주가 다시 나오면 살아났다
(Utilverse 「추세」에서 7일에 고른 날이 그날이 없는 13주·26주를 지나 4주에서 다시 말풍선으로 나왔다).
데이터가 바뀔 때마다 푸는 대신 범주를 따라가는 이 규칙을 유지한 근거: 위치(index)는 재정렬·기간 이동에서 다른 범주를
가리키고(Lucian 095의 재정렬 막대), 같은 범주를 계속 보여 주는 것은 정체성 규칙과 일치한다. 같은 문자열이 기간마다
다른 것을 뜻하면(일 "12. 13."과 주 "12. 13.") 그 사실은 제품만 알므로 제품이 `focusIndex`를 제어한다.
제어 선택은 소유자가 새 index로 갱신한다.

기간의 점 개수가 다를 때 `prepareChartLineMorph`는 양쪽의 정규화된 꼭짓점 위치를 합친다.
`linear` 선은 양 끝의 관측 꼭짓점을 모두 보존한다. `monotone`·`step`도 같은 합친 점에서
경로를 다시 계산하고 종료 프레임에서 원래 새 경로로 정확히 정착한다. 빈 관측은 기존의
연속 구간별로 따로 처리하므로 없는 관측을 선으로 잇지 않는다. 선 구간 양 끝 점 합계가
1,024개를 넘거나 막대가 200개를 넘으면 새 기하로 바로 교체해 프레임 비용을 제한한다.
reduced motion은 즉시 교체하고, background는 새 표현에 정착하며, unmount/새 입력은 이전
프레임 작업을 취소한다. 고주기 실시간 데이터는 기본값 `animateChanges={false}`를 유지한다.

`LineChart.scrubEmphasis="before" | "after"`는 현재 포커스의 x에서 클립을 나누어 선택한
쪽을 계열 색으로, 나머지를 축 레이블 색으로 표시한다. 새로운 점·수치·추천을 계산하지
않으며 기존 드래그·키보드·접근성 포커스와 `holdOnRelease`를 그대로 사용한다.

## 범례 배치 (2026-10-23, 개발 소스·미게시)

`ChartLegend.layout`은 `stack`(계열마다 한 행)과 `inline`(한 줄로 흐르고 감김) 두 값이다. 견본 10·모서리 3, 견본·이름·값 사이
`spacing.xs`, inline 항목 사이 `spacing.md`·줄 사이 `spacing.xxs`, stack 행 최소 32, 선택 밖 흐림 0.5는 `chartRecipe.legend`가 소유한다.
선택의창 지도 범례가 Native의 세로 고정 때문에 ChartLegend를 채택하지 못한 것이 계기다(사용 지침 [Chart](usage/components/chart.md)).
기본값은 기존 동작을 유지한다: Web은 선택 버튼(`onSelect`)이 없으면 `inline`, 있으면 `stack`, Native는 `stack`.
