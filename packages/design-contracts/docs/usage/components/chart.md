# Chart

- 단계: 컴포넌트
- 상태: 배포
- 지원: Web · Native
- 적용: 1.21.0
- 검토일: 2026-12-19
- 근거: [Chart](../../chart.md), `src/chart.ts`(`chartRecipe`, `describeChart`, `resolveLineGeometry`, `resolveChartCategoryLabels`), `src/dataviz.ts`(`resolveDatavizSeriesColor`, `datavizChromeTokens`)
- 스토리북: `배포/컴포넌트/데이터 표시/차트`

## 언제 쓰나

수치의 흐름·비교·몫·모양·관계를 그림으로 읽게 할 때 쓴다. 시간에 따른 흐름(기록·가격·순위)은 `LineChart`,
범주끼리의 크기 비교는 `BarChart`, 전체 안의 몫은 `PieChart`, 여러 능력치의 모양은 `RadarChart`,
두 수치의 관계는 `ScatterChart`, 목록 행·표 셀 안의 작은 추세는 `Sparkline`을 쓴다.
여러 계열의 이름과 색을 차트 밖에 따로 보일 때 `ChartLegend`를 쓴다.

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 숫자 지표 하나 또는 몇 개(현재 값·증감) | [Statistic](statistic.md) |
| 진행률·완료 비율 하나 | [Progress](progress.md) |
| 여러 줄이 한 눈금을 나눠 쓰는 최저~최고 | [RangeBar](range-bar.md) |
| 1년 단위 날짜별 활동 밀도 | [ActivityHeatmap](activity-heatmap.md) |
| 정확한 값을 읽고 정렬·비교해야 하는 기록 | [DataTable](data-table.md) |
| 계열이 8개(`datavizSeriesCount`)를 넘는 비교 | [DataTable](data-table.md) — 팔레트가 순환해 색으로 구분되지 않는다 |
| 성공·경고처럼 의미가 있는 상태 표시 | [Badge](badge.md)·[Tag](tag.md)·[Notice](notice.md) — 차트는 상태색을 쓰지 않는다 |
| 캔들스틱·지도·트리맵·이중 y축·확대/이동 | 제품 라이브러리 + `dataviz` 토큰([계약의 넣지 않은 것](../../chart.md#넣지-않은-것)) |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `LineChart` | 기본 — 선·영역·쌓은 영역, 스크럽 | `@hjmds/react/chart` | `@hjmds/react-native/chart` |
| `BarChart` | 기본 — 세로·가로, 묶음·쌓기 막대 | `@hjmds/react/chart` | `@hjmds/react-native/chart` |
| `PieChart` | 기본 — 파이·도넛과 몫 범례 | `@hjmds/react/chart` | `@hjmds/react-native/chart` |
| `RadarChart` | 기본 — 공통 범위 레이더 | `@hjmds/react/chart` | `@hjmds/react-native/chart` |
| `ScatterChart` | 기본 — 두 수치의 산점도 | `@hjmds/react/chart` | `@hjmds/react-native/chart` |
| `Sparkline` | 동반 — 축 없는 작은 추세선 | `@hjmds/react/chart` | `@hjmds/react-native/chart` |
| `ChartLegend` | 보조 — 색 견본 + 이름(+ 값) 범례 행 | `@hjmds/react/chart` | `@hjmds/react-native/chart` |

데이터 타입(`ChartSeries`·`ScatterDatum`)과 `describeChart`·`chartRecipe`는 `@hjmds/design-contracts/components/chart`에서,
팔레트는 `@hjmds/design-contracts/dataviz`에서 가져온다.

## 최소 사용 예

```tsx
// Web
import { useState } from "react";
import { LineChart } from "@hjmds/react/chart";
import type { ChartSeries } from "@hjmds/design-contracts/components/chart";

const series: ChartSeries[] = [
  { id: "avg", label: t("record.battingAverage"), values: seasons.map((season) => season.avg ?? null) },
];
const [focus, setFocus] = useState<number | null>(null);
const shown = focus ?? seasons.length - 1;

<>
  <p>{formatAverage(seasons[shown]?.avg ?? null)}</p>
  <LineChart
    categories={seasons.map((season) => season.label)}
    series={series}
    accessibilityLabel={t("record.battingAverageTrend")}
    formatValue={formatAverage}
    missingLabel={t("record.noRecord")}
    showAxis
    onFocusChange={(index) => setFocus(index)}
  />
</>
```

```tsx
// Native
import { BarChart, Sparkline } from "@hjmds/react-native/chart";

<>
  <BarChart
    categories={months.map((month) => month.label)}
    series={[{ id: "wins", label: t("team.wins"), values: months.map((month) => month.wins) }]}
    accessibilityLabel={t("team.winsByMonth")}
    formatValue={formatCount}
    missingLabel={t("team.noGame")}
    showValues
  />
  {/* 옆 텍스트가 값을 말하므로 이름 없이 장식으로 둔다 */}
  <Sparkline values={lastTenGames} />
</>
```

## 축과 기본값

모든 차트 공통: 보이는 문구와 숫자 서식은 제품이 준다(HJM 안에서 번역·서식하지 않는다).
`series[].values` 길이는 `categories` 길이와 같아야 하고 `null`은 빈 관측이다.

#### 계열 색 톤(`tone`, LineChart·BarChart·Sparkline, 개발 소스 · 미게시)

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `tone` | `dataviz` · `brand` | `dataviz` | `brand`면 계열이 **하나뿐인** 차트의 그 계열을 테마 브랜드 글자색(`chartRecipe.brandSeries` = `content.brand`)으로 그린다. 계열이 둘 이상이면 `brand`여도 팔레트 그대로다. 계열의 `color`가 있으면 그것이 이긴다 |

기록 하나의 추이(몸무게·지출·걸음 수)를 제품 화면에 그릴 때 `tone="brand"`를 준다. 포인트 색이 초록인 화면에 팔레트 첫 색(파랑)이
홀로 그려져 겉돌았다(2026-12-13 Utilverse QA). 여러 계열을 비교하는 차트는 서로 구분돼야 하고, 하나만 브랜드색이면 그 계열이
강조된 것으로 읽히므로 팔레트를 유지한다. 색 값을 직접 넣지 않고 테마가 정한다(제품이 `color`를 쓰지 않아도 된다).

### LineChart

#### 고정 요약 모드 (개발 소스 · 미게시)

2026-11-06 사용자 요청으로 제품마다 선택값·비교 범례·최고/최저를 재조립하던 구조를 HJM에 모았다.
`LineChart`·`BarChart`에 `summary={{ label, seriesId }}`를 주면 선택한 기간과 값이 plot 위의 고정 위치에 나오고
여러 계열은 값이 정렬된 범례로 비교한다. `seriesId`는 주 계열이며 생략하면 첫 계열이다. 존재하지 않는 id는 오류다.
없는 값은 `missingLabel`로 표시하며 0으로 바꾸지 않는다. 문구·단위·숫자 서식·계열 색은 제품이 공급한다.

```tsx
<LineChart categories={months} series={seasonSeries}
  summary={{ label: t("monthlyAverage"), seriesId: "current" }}
  extremes={{ high: t("highest"), low: t("lowest") }}
  accessibilityLabel={t("seasonComparison")} formatValue={formatRate} missingLabel={t("missing")} />
```

- 요약 모드는 `showAxis` 기본값이 `true`이며 범주 눈금은 실제 plot 폭에 들어가는 만큼 모두 표시하고(가장 긴 라벨 + 간격 기준), 넘칠 때만 양 끝을 포함해 고르게 줄인다. 2026-11-06 사용자 요청으로 고정 상한 4개를 없앴다(시즌의 모든 월 표시).
- 여러 선은 `area`를 생략하면 채우지 않는다. 누적량의 `stacked` 영역과 명시적인 `area` 선택은 유지한다.
- 요약 모드의 선 차트는 손을 뗀 기간을 기본으로 유지한다. `holdOnRelease={false}`를 명시하면 기존 복귀 동작을 쓴다.
- plot 안의 선택 말풍선을 중복 표시하지 않는다. `extremes`는 주 계열의 최고·최저와 기간을 plot 아래에 표시하며 드래그 중에도 유지한다.
- `high`·`low`는 숫자 최댓값·최솟값이다. ERA처럼 낮을수록 좋은 지표의 표현은 제품이 두 라벨을 바꿔 준다.
- 기존 제품이 별도 헤더를 제공하면 `summary`를 생략해 기존 plot 전용 API를 계속 쓸 수 있다.
- `summary={{ compact: true }}`는 고정 값에 `bodyLarge` 크기를 사용한다. 기본값은 공통 `title` 크기이며 제품이 별도 숫자 헤더를 중복해 만들지 않는다.
- 요약 모드는 현재 개발 소스에만 있다. 게시·버전 채택 전에는 설치된 패키지가 이 API를 제공한다고 판단하지 않는다.

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `categories` | `readonly string[]` | — (필수) | x축 범주(시간 순서) |
| `series` | `{ id, label, values: (number \| null)[], color?, emphasis?, stroke?, lowSample? }[]` | — (필수) | `color`가 없으면 dataviz 팔레트 index 색. 나머지는 아래 「강조 선과 표본 적은 점」 |
| `accessibilityLabel` | `string` | — (필수) | 차트 이름. Web은 `aria-label`로 나간다 |
| `formatValue` | `(value: number) => string` | — (필수) | 축 눈금·텍스트 대안·포커스 값 서식 |
| `missingLabel` | `string` | — (필수) | 텍스트 대안에서 빈 값을 읽는 문구 |
| `height` | `number` | `chartRecipe.heights.regular` 180 | 가로는 부모 폭을 채운다 |
| `curve` | `linear` · `monotone` · `step` | `linear` | `monotone`은 데이터 밖으로 넘지 않는 곡선 |
| `missingConnection` | `none` · `dotted` · `bridge` | `none` | `none`은 선을 끊어 둔다. `dotted`는 앞·중간·뒤 빈 구간에 인접한 관측값에서 각자의 x 위치를 유지한 채 plot 하단까지 수직 점선을 내리며 양쪽 점선을 서로 연결하지 않는다. 하단은 결측 표시이며 0이 아니다. 값·포커스·영역 채움은 만들지 않으며 앞/뒤 결측을 외삽하지 않는다. Web·Native 지원. `bridge`는 관측 구간 끝과 다음 관측 시작을 옅은 점선으로 안내한다. 원본 null·포커스·영역 채움을 변경하지 않으며 제품은 점선이 미수집 구간이라는 설명을 표시한다. `bridge`는 1.39.0부터 |
| `area` | `boolean` | 계열이 하나면 `true` | 선 아래 그라데이션(0.32 → 0) |
| `stacked` | `boolean` | `false` | 쌓은 영역. 0을 항상 포함하고 끝을 눈금에 맞춰 올림 |
| `invert` | `boolean` | `false` | 작을수록 위(순위·평균자책점) |
| `domain` | `readonly [number, number]` | 관측 범위 | 값 범위 고정 |
| `includeZero` | `boolean` | `false` | 선 범위에 0을 포함 |
| `referenceValue` | `number` · `"first"` | — | 점선 가로 기준선(`"first"`는 첫 관측값) |
| `extremes` | `{ high: string; low: string }` | — | 포커스가 없을 때 첫 계열 최고·최저 표시와 라벨 |
| `showAxis` | `boolean` | `false` | 왼쪽 y 눈금 + plot 아래 범주 라벨(폭에 맞춰 고름, 아래 「범주 축 라벨」) |
| `focusIndex` | `number \| null` | — | 제어 포커스 |
| `defaultFocusIndex` | `number \| null` | 마지막 관측 index | 비제어 시작 포커스 |
| `onFocusChange` | `(index: number \| null, detail: { scrubbing: boolean }) => void` | — | 스크럽 중 `scrubbing: true`, 손을 떼면 `false` |
| `showFocusLabel` | `boolean` | `false` | LineChart·BarChart에서 누름을 놓은 뒤에도 선택한 점의 말풍선 유지 (2026-10-29 기록 차트 요청) |
| `cursorLabel` | `(index: number) => string` | `categories[index]` | 스크럽 중 커서 위 말풍선 문구. BarChart에도 같은 prop이 있다 |
| `showLegend` | `boolean` | 계열이 둘 이상이고 `summary`가 없으면 `true` | plot 위 한 줄 범례(이름·색). `summary`가 있으면 요약이 범례를 그린다. 제품이 `ChartLegend`를 따로 그리면 `false` (개발 소스, 미게시) |

#### 강조 선과 표본 적은 점 (개발 소스 · 미게시)

2026-11-26 오늘야구 월별 비교에서 시즌마다 축을 따로 둔 작은 차트 세 개는 같은 높이가 다른 값을 뜻해 비교가 어려웠다.
한 축에 겹치려면 주 계열과 비교 계열을 선 모양으로 구분하고, 표본이 적은 한 점(1타석 타율 1.000)이 축을 늘리지 않아야 해서 계열 필드 셋을 더했다.

- `emphasis: "context"`는 `chartRecipe.line.contextStrokeWidth`(1.5) 선으로 그리고 영역을 채우지 않으며 포커스 점에 후광을 붙이지 않는다. 그리는 순서는 `context` 계열이 먼저라 `primary` 선이 위에 놓인다. 기본값은 `primary`다.
- `stroke: "dashed"`는 `chartRecipe.line.dash`(5·4) 점선이다. 색만으로 계열을 구분하지 않도록 비교 계열이 둘 이상이면 하나를 점선으로 둔다.
- `lowSample`은 값마다 표본이 적은지 표시하는 `boolean[]`이며 길이가 `values`와 다르면 오류다. 표시한 값은 선에서 빠져 속 빈 점(`lowSampleRadius` 3.5)으로 그려지고 자동 값 범위 계산에서 빠지며, 범위 밖이면 plot 가장자리에 고정된다. 포커스·텍스트 대안에는 그대로 남는다. 판정 기준과 설명 문구는 제품이 정한다. `stacked`에서는 적용하지 않는다.
- 범례를 표로 대신하는 제품은 `showLegend={false}`를 주고 표에 선 색·모양을 함께 둔다.

```tsx
<LineChart categories={months} showLegend={false} area series={[
  { id: "2026", label: "2026 시즌", values: current, color: gain },
  { id: "2025", label: "2025 시즌", values: last, color: flat, emphasis: "context", lowSample: lastLowSample },
  { id: "2024", label: "2024 시즌", values: older, color: silver, emphasis: "context", stroke: "dashed" },
]} accessibilityLabel={t("monthlyComparison")} formatValue={formatRate} missingLabel={t("missing")} />
```

### BarChart

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `categories`·`series`·`accessibilityLabel`·`formatValue`·`missingLabel` | LineChart와 같음 | — (필수) | — |
| `height` | `number` | `chartRecipe.heights.regular` 180 | — |
| `orientation` | `vertical` · `horizontal` | `vertical` | 범주 이름이 길면 `horizontal`. 가로 막대의 왼쪽 범주 글자 자리는 가장 긴 이름만큼 잡고 차트 폭의 `chartRecipe.bar.categoryMaxRatio`(1/3)에서 멈추며, 넘는 이름은 `…`로 줄인다(2026-12-16 Utilverse QA: 고정 72px이 "수학" 옆을 비우고 긴 이름을 잘랐다. 두 렌더러 공통, 개발 소스·미게시) |
| `layout` | `grouped` · `stacked` | `grouped` | 범위는 항상 0을 포함. 두 배치 모두 값이 0인 막대·조각은 그리지 않는다(길이 0). 0이 아닌 값은 최소 1px. 2026-12-19 Utilverse 「추세」에서 모든 값의 1px 하한이 빈 날의 바닥과 쌓은 막대 꼭대기(0인 계열)에 색 선을 그렸다. 0과 `null`은 말풍선·텍스트 대안·`showValues` 글자로 구분한다. 개발 소스·미게시 |
| `domain` | `readonly [number, number]` | 0을 포함한 관측 범위. 세로 막대는 끝을 눈금에 맞춰 올림(최대 39 → 40) | 주면 그대로 쓴다 |
| `showAxis` | `boolean` | `false` | — |
| `showValues` | `boolean` | `false` | 막대 끝 값 글자. 가로 막대는 가장 긴 값 글자만큼 오른쪽 자리를 둔다(2026-12-14, 고정 48px이 "1시간 30분"을 잘랐다). 두 계열 이상을 나란히 세운 세로 막대는 값 글자가 하나라도 다른 막대나 다른 값 글자에 겹치면 그 그래프의 값 글자를 모두 그리지 않는다. 그때 값은 누를 때의 말풍선·`summary`·화면 읽기 설명으로 읽는다(2026-12-24, 320px에서 "60점"이 옆 막대 위에 놓였다) |
| `focusIndex`·`defaultFocusIndex`·`onFocusChange` | LineChart와 같음 | — | 누름·끌기로 범주 선택, 나머지 막대는 `chartRecipe.bar.restOpacity` 0.4로 흐려진다. Native는 바탕과 섞은 불투명 색(`resolveChartRestFill`, 미게시)이라 격자선이 비치지 않으며, `#rrggbb`가 아닌 계열색만 투명도로 그린다 |
| `showFocusLabel`·`holdOnRelease` | LineChart와 같음 | `false` | 손을 뗀 뒤에도 고른 막대의 말풍선 유지. 세로 막대는 plot 위에 말풍선 줄을 둔다(LineChart와 같음, 2026-12-19 막대를 덮던 말풍선). Native 말풍선은 글자 폭만큼 넓다. 개발 소스·미게시 |
| `cursorLabel` | `(index: number) => string` | 범주 + 값(Native `"3월 12 · 4"`, Web은 slider 값 문구와 같음) | 누른 세로 막대 위 말풍선 문구. LineChart의 `cursorLabel`과 같은 시그니처다. 날짜 전체·단위처럼 제품 문구가 필요하면 준다(2026-12-19 Utilverse 「추세」). 가로 막대는 말풍선이 없다. 개발 소스·미게시 |
| `showLegend` | `boolean` | 계열이 둘 이상이고 `summary`가 없으면 `true` | LineChart와 같음. 쌓은 막대가 범례 없이 그려져 색의 뜻을 읽을 수 없던 문제(2026-11-06 검수)로 기본값을 켰다 (개발 소스, 미게시) |

### 범주 축 라벨

`LineChart`(`showAxis`)와 세로 `BarChart`(항상)는 plot 아래 범주 라벨을 같은 계약 함수 `resolveChartCategoryLabels(categories, positions, bounds, fontSize)`로 고르고 놓는다. 반환값은 `{ index, x }[]`이며 렌더러는 `x`에 가운데 정렬로 그린다.

- `positions`는 범주마다의 x(선은 점 위치, 세로 막대는 막대 중심)다. `bounds`는 라벨이 쓸 수 있는 가로 범위로, 두 렌더러 모두 그래프 전체 폭 `[0, width]`를 준다.
- 라벨은 자기 범주 가운데에 놓되 끝을 넘으면 넘지 않을 만큼만 안으로 당긴다. 선의 첫·끝 점은 plot 양끝에 있지만 값 축 칸과 오른쪽 여백에 자리가 있으면 점 가운데에 놓는다. 세로 막대는 당기지 않는다: `resolveBarGeometry({ categoryLabels })`가 처음·끝 라벨이 자기 막대 가운데에 그래프 폭 안으로 들어가도록 plot 양끝을 모자란 만큼만 줄이고, 렌더러는 `bounds`로 `[0, width]`를 준다. 28개 막대(한 칸 약 11pt)에서 당겨진 "12/19"가 한 칸 넘게 들어와 12/18 막대 밑에 섰고, 그 막대의 말풍선 "12월 18일"이 하루 어긋나 보였다(2026-12-19 Utilverse 「추세」 QA 30회차). 칸이 넓은 7개 막대는 줄지 않는다. 개발 소스·미게시. 막대의 끝 막대 중심은 plot 끝에서 반 칸 안쪽이라, 가운데 정렬만 하던 끝 라벨 "12. 19."가 오른쪽 끝에서 "12. 19"로 잘렸다(2026-12-19 Utilverse 「추세」, 막대 26·28개, 402pt). 값 축이 없으면 첫 라벨이 왼쪽 밖으로 나갔다.
- 보일 라벨: 양 끝을 포함해 고르게 고르되, 먼저 범주 수의 약수 간격(라벨 사이 범주 수가 모두 같은 간격) 중 가장 촘촘한 것을 쓰고, 그런 간격이 없을 때만(구간 수가 소수 등) 가장 작은 정수 개수로 나눠 반올림한 자리를 쓴다. 반올림 자리만 쓰면 28개 막대에서 간격이 5·6일로 번갈아 "12/8 → 12/14"처럼 보였다(2026-12-19 Utilverse 「추세」 QA 31회차). 이웃 둘은 이웃 둘이 (1) 범주 위치로 가장 긴 라벨 폭(`estimateChartLabelWidth`, 아래 「라벨 폭 어림」) + `spacing.sm` 12 이상 떨어지고 (2) 당겨진 뒤 그린 글자 상자 사이가 `spacing.xxs` 4 이상이어야 한다. (1)은 2026-11-06부터의 리듬 그대로다. (2)가 없으면 안으로 당긴 끝 라벨이 이웃에 닿았다(약 49px 폭 "11. 22."가 반 칸 넘게 당겨짐). (2)를 12로 두지 않은 것은 이 검사가 닿지 않게 하는 것만 맡기 때문이다. 12로 두면 300px plot의 시즌 8개월이 4개로 줄어든다(당겨진 "10월"과 "9월" 사이 7px, 2026-11-06 모든 월 표시 요청). 끝 라벨 둘도 통과하지 못하면 첫 라벨만 남는다.
- 8개월 선 차트는 plot 258px부터 모든 달을, 그보다 좁으면 넷을 보인다(값 축 칸 28px, caption 11 기준).
- 라벨 폭 어림: SVG 글자는 Native에서 그리기 전에 잴 수 없어 `estimateChartLabelWidth(label, fontSize)`가 글자 종류별 폭(`chartRecipe.axis.labelAdvance`, em)을 더한다. 각 값은 Pretendard와 Pretendard 없이 그리는 글꼴(SF, Apple SD Gothic Neo, Noto Sans CJK KR, Helvetica, Arial)의 보통·중간 굵기에서 가장 넓은 글자를 올림한 값이고, 고정폭 UI 글꼴(`terminal` 프로필)로 센 합과 비교해 큰 쪽을 쓴다. 잘리거나 겹치지 않도록 실제보다 넓은 쪽으로만 어긋난다. 값 축 칸, 가로 막대의 값·이름 칸, 이름 줄임도 같은 함수를 쓴다.
- 그림과 그 안의 라벨 위치는 RTL 화면에서도 왼쪽에서 오른쪽 좌표다. 라벨 안의 읽는 순서는 그 라벨의 첫 글자를 따르고, 범례·말풍선·요약은 화면 방향을 따른다. 산점도 축 이름은 자리만 축을 따르고(세로축 이름 왼쪽) 글자는 이름마다 첫 글자의 방향으로 읽힌다.
- Web 요약·범례·말풍선의 값 글자는 RTL 화면에서도 값 자신의 방향으로 읽힌다(`.934`가 `934.`로 보이지 않는다). 표·통계·`Text numeric`도 같다. 제품이 노드로 직접 그린 값은 `Text numeric`이나 `<bdi>`로 감싼다.
- `fontSize`는 렌더러가 실제로 그리는 라벨 크기(프로필 글자 크기 × 글자 배율)다. 생략하면 계약 caption 11이다.
- 가로 막대는 줄이지 않는다. 높이를 주지 않으면 범주마다 36씩 늘어나 모든 이름이 한 줄씩 나온다.
- 숨은 범주도 누르면 말풍선(`cursorLabel`)과 텍스트 대안에서 읽힌다.
- `resolveChartCategoryTicks(categories, width, fontSize)`는 2.8에 게시된 API라 그대로 두지만 deprecated다. 라벨 중심 간격만 보고 끝 라벨의 위치는 호출자에게 맡겨서 위 두 결함의 원인이 됐다.

2026-12-19 Utilverse 「추세」에서 막대 26·28개가 약 300pt에 라벨 9~10개를 겹쳐 그렸다. 막대는 폭을 보지 않는
`n/12`개마다 하나 규칙을 썼고, 공통 함수도 평균 간격으로 개수를 정해 정수 위치로 반올림하면 이웃 둘이 한 칸 가까워질 수
있었다(12개월 250pt에서 "9월"·"10월"이 맞닿음). 두 원인을 함께 고쳐 이제 막대·선 모두 이웃 간격을 보장한다.
같은 날 끝 라벨 잘림을 고치며 라벨의 위치까지 계약 함수가 정하게 했다(위).

### PieChart

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `data` | `{ id, label, value: number \| null, color? }[]` | — (필수) | 0 이하·`null`은 조각에서 빠진다 |
| `accessibilityLabel` | `string` | — (필수) | — |
| `formatValue` | `(value: number) => string` | — (필수) | 범례 값 서식 |
| `donut` | `boolean` | `true` | 안쪽 반지름 비율 `chartRecipe.pie.donutRatio` 0.62 |
| `size` | `number` | 180 | 정사각 지름 |
| `centerContent` | `ReactNode` | — | 도넛 가운데(합계 등) |
| `selectedId` | `string \| null` | — | 제어 선택 |
| `defaultSelectedId` | `string \| null` | `null` | 비제어 선택 |
| `onSelect` | `(id: string \| null) => void` | — | 조각·범례 선택 |
| `showLegend` | `boolean` | `true` | 견본 + 이름 + 서식 값 + 백분율 행 |

### RadarChart

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `categories` | `readonly string[]` (3개 이상) | — (필수) | 축 이름. 이름은 그래프가 놓인 폭 전체를 쓴다. 그 폭에 다 들어가지 않을 때만 도형을 줄이고(`chartRecipe.radar.minRadiusRatio` 0.6까지), 그래도 모자라면 이름을 `…`로 줄인다. 화면 읽기 설명은 전체 이름을 읽는다 |
| `series`·`accessibilityLabel`·`formatValue`·`missingLabel` | LineChart와 같음 | — (필수) | — |
| `domain` | `readonly [number, number]` | `[0, 모든 계열 최댓값]` | 모든 축이 같은 범위 |
| `levels` | `number` | `chartRecipe.radar.levels` 4 | 격자 고리 수 |
| `size` | `number` | 240 | 높이와 도형의 기준, 부모에게 요구하는 폭. 놓인 폭이 더 넓으면 이름만 그 폭까지 쓴다. 가로 줄이나 내용 폭 부모에서는 `size`가 놓인 폭이다 |
| `showLegend` | `boolean` | 계열이 둘 이상이면 `true` | — |

### ScatterChart

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `points` | `{ id, label, x, y, seriesIndex? }[]` | — (필수) | — |
| `accessibilityLabel` | `string` | — (필수) | — |
| `xLabel`·`yLabel` | `string` | — (필수) | 축 이름 |
| `formatX`·`formatY` | `(value: number) => string` | — (필수) | 축 눈금·포커스 값 서식 |
| `height` | `number` | `chartRecipe.heights.tall` 240 | — |
| `seriesLabels` | `readonly string[]` | — | `seriesIndex`별 범례 이름 |
| `focusId` | `string \| null` | — | 제어 포커스 |
| `onFocusChange` | `(id: string \| null) => void` | — | 가장 가까운 점(32 안) 포커스 |

### Sparkline · ChartLegend

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `values`(`Sparkline`) | `readonly (number \| null)[]` | — (필수) | 빈 값은 0으로 바꾸지 않는다. 앞뒤 관측 사이만 옅은 점선으로 잇고, 홀로 남은 관측은 점으로 그린다 |
| `missingConnection`(`Sparkline`) | `bridge` · `none` | `bridge` | 72×28에서 끊긴 선이 깨진 그림으로 읽혀(2026-11-06 검수) 기본으로 잇는다. `none`은 끊어 둔다 (개발 소스, 미게시) |
| `color`(`Sparkline`) | `string` | 첫 dataviz 계열색 | — |
| `tone`(`Sparkline`) | `dataviz` · `brand` | `dataviz` | `brand`면 `color`가 없을 때 브랜드 글자색 (개발 소스, 미게시) |
| `invert`(`Sparkline`) | `boolean` | `false` | 작을수록 위 |
| `domain`(`Sparkline`) | `readonly [number, number]` | 관측 범위 | 여러 행의 스파크라인을 같은 척도로 비교할 때 고정 |
| `width`·`height`(`Sparkline`) | `number` | 72 · 28 | `chartRecipe.sparkline` |
| `accessibilityLabel`(`Sparkline`) | `string` | — | 없으면 장식(보조 기술에서 숨김) |
| `items`(`ChartLegend`) | `{ id, label, color, value?: string }[]` | — (필수) | `value`는 서식이 끝난 문자열 |
| `layout`(`ChartLegend`) | `stack` · `inline` | Web: `onSelect` 없으면 `inline`, 있으면 `stack` · Native: `stack` | `stack`은 계열마다 한 행(Native 최소 높이 `chartRecipe.legend.layouts.stack.rowMinHeight` 32, 값은 끝 정렬). `onSelect`가 있으면 두 배치 모두 줄 높이가 44(`control.minTouchTarget`) 이상이다. `inline`은 항목을 한 줄로 흘리고 넘치면 다음 줄로 감는다(항목 사이 `spacing.md` 16, 줄 사이 `spacing.xxs` 4, 견본·이름·값 사이 `spacing.xs` 8). 지도·차트 아래 짧은 범례에 쓴다(개발 소스, 미게시) |

## 배치

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 크기 | 선·막대·산점도는 부모 폭을 채우고 높이는 `chartRecipe.heights`(`compact` 128 · `regular` 180 · `tall` 240)에서 고른다. 파이 180, 레이더 240 정사각. Sparkline 72 × 28 | `src/chart.ts` `chartRecipe.heights`·`sparkline` |
| 간격 | plot 안쪽 여백: 축 없음 위 `spacing.lg` 20 · 나머지 `spacing.xs` 8, 축 있음 위 `spacing.md` 16 · 아래 `spacing.lg` 20 · 왼쪽 `spacing.xs` 8 + y 눈금 칸. y 눈금 칸은 `formatValue`로 만든 가장 긴 눈금 글자 폭(`estimateChartLabelWidth`) + `chartRecipe.axis.labelGap` 6이다. 2026-12-08 고정 36px 칸이 "4,000원"을 "000원"으로 잘라 글자에서 계산하도록 바꿨다(LineChart·BarChart 세로·ScatterChart 공통). 차트와 위 제목·현재 값, 아래 범례 사이는 부모 [Stack](stack.md)의 gap으로 준다 | `chartRecipe.insets`·`chartRecipe.axis` |
| 순서·정렬 | 위에서 제목([Section](section.md)·[Heading](heading.md)) → 현재 값 텍스트(제품, `onFocusChange`로 갱신) → 차트 → 범례. y 눈금은 왼쪽, 범주 라벨은 plot 아래([범주 축 라벨](#범주-축-라벨)) | [계약 스크럽 절](../../chart.md#스크럽linechart) |
| 고정·스크롤 | 차트는 스크롤하지 않는다. 가로로 끌면 스크럽, 세로로 끌면 페이지 스크롤이다. 가로 스크롤 컨테이너·[Carousel](carousel.md) 안에 `LineChart`를 두지 않는다(제스처 충돌) | 계약 스크럽 3단계 |
| 좁은 폭·큰 글자 | 높이는 `height`로 고정되고 가로만 줄어든다. 축 글자는 caption 변형(`chartRecipe.chrome.labelVariant`)이다. 범주가 많으면 축 라벨은 폭에 들어가는 만큼만 고르게 나오고 높이는 그대로다([범주 축 라벨](#범주-축-라벨)). 범주 이름이 긴 막대는 `orientation="horizontal"` | `datavizChromeTokens` |

```text
┌ Section 제목 ───────────────────────────────┐
│ 0.312  (현재 값, 제품 텍스트)                │
│ ┌ LineChart ─────────────────── height 180 ┐ │
│ │ .350┤        ╭─●╮   ┆ (커서)            │ │
│ │ .300┤ ╭──╮  ╱   ╰───┆──                 │ │
│ │ .250┤─╯  ╰─╯        ┆                    │ │
│ │      2021            2025                │ │
│ └──────────────────────────────────────────┘ │
│ ● 타율   ● 출루율   (ChartLegend)            │
└──────────────────────────────────────────────┘
```

## 꼭 지킬 것

- 모든 차트에 `accessibilityLabel`을 준다. 값의 텍스트 대안은 `formatValue`·`missingLabel`로 `describeChart`가 만든다.
  숫자 서식·빈 값 문구는 i18n과 제품 formatter로 공급한다.
- 빈 관측은 `null`로 넘긴다. 0으로 채우면 "기록 0"이 되고, 앞뒤 값을 이어 붙이면 없는 추세가 생긴다.
- 계열 색은 제품 `color`, dataviz 팔레트, 또는 단일 계열의 `tone="brand"`만 쓴다. `success`·`warning` 같은 상태색을 계열색으로 쓰지 않는다.
- 순위·평균자책점처럼 작을수록 좋은 값은 `invert`로 그린다(데이터를 음수로 바꾸지 않는다).
- 막대·쌓기의 0 기준선을 `domain`으로 빼지 않는다. 막대 길이가 값의 크기다.
- 자동 범위는 음수가 없는 데이터에서 0 아래로 내려가지 않고, 값이 모두 정수이면 눈금도 정수만 쓴다. 값이 모두 0이면 `[0, 1]`(눈금 0·1)이다. 2026-12-08 지출이 없는 주가 −1원…1원, 0.5원 간격으로 그려진 결함을 고쳤다.
- 현재 값 텍스트는 차트 밖에 두고 `onFocusChange`로 갱신한다. 차트 안 툴팁에 제품 컴포넌트를 넣는 경로는 없다.
- 레이더는 한 척도의 값만 넣는다. 단위가 다른 축을 섞어야 하면 [DataTable](data-table.md)이나 막대 여러 개를 쓴다.

## 플랫폼 차이

| 항목 | Web | Native |
| --- | --- | --- |
| 그리기 | SVG DOM | `react-native-svg` |
| 스크럽 입력 | pointer event + `touch-action: pan-y` | `PanResponder`, `\|dy\| > \|dx\|`이면 부모 스크롤에 응답권을 넘김 |
| 끌지 않는 탐색 | `role="slider"`, `aria-valuetext`, ArrowLeft/ArrowRight/Home/End | `accessibilityRole="adjustable"`, increment/decrement |
| 차트 이름 | `aria-label` | `accessibilityLabel` |

## 함정

- `onFocusChange`는 손을 뗄 때도 불린다(`scrubbing: false`, 기본 포커스 index). 이 호출을 "사용자가 고른 값"으로 저장하면 스크럽이
  끝날 때마다 마지막 값으로 덮인다. `detail.scrubbing`으로 구분한다.
- 스크럽과 화살표 이동은 관측값이 있는 index만 지난다. 모든 계열이 `null`인 범주에는 포커스가 가지 않는다.
- 2026-10-14 작성 시점에 Web·Native renderer와 Storybook 항목은 구현 중이다. prop 표는 공유 사양 기준이며 renderer가 들어온 뒤
  실제 Props 타입과 다시 대조한다.

## 도넛 범주를 실제로 제외하기

분모에서 빼는 확인란은 Checkbox와 같은 표시(20)이고 범례 시작선에 맞는다. 꺾은선의 그림 여백은 초점 고리 반지름 9 이상이라 끝 점의 고리가 잘리지 않는다(2026-12-23 미게시).

범주를 강조하려면 selectedId/onSelect, 분모에서 빼려면 exclusion을 쓴다. 기존 강조 API의 의미는 바꾸지 않았다.

```tsx
// Web — Native는 @hjmds/react-native/chart에서 같은 PieChart를 가져온다.
<PieChart data={data} accessibilityLabel={t("share")} formatValue={formatCount}
  exclusion={{ excludedIds, onExcludedIdsChange: setExcludedIds,
    label: (datum, included) => t(included ? "included" : "excluded", { name: datum.label }) }}
  centerContent={summary => <span>{formatCount(summary.total)}</span>} />;
```

Native centerContent에는 Text 등 Native 노드를 쓴다. 모두 제외하거나 합계 0이면 조각을 그리지 않는다.
항목 ID·색 인덱스는 그대로 보존하고 실제 포함값으로 비율을 재계산한다. 차트 의미 전달에는 수치·checkbox 상태도 사용한다.

## 데이터 전환과 스크럽 분할 강조

실제 기간 필터 결과를 교체할 때 `LineChart`·`BarChart`에 `animateChanges`를 준다.
`LineChart`는 `scrubEmphasis="before"`(또는 `"after"`)로 포커스 한쪽만 계열 색으로
강조할 수 있다. 축·접근성 값은 최신 데이터이며 전환 경로 자체는 관측값이 아니다.
고주기 스트림에서는 기본값 false를 유지한다. 큰 자료(선 구간 양쪽 합계 1,024점 초과,
막대 200개 초과)·reduced motion은 즉시 교체한다. 제어 포커스는 제품이 범주 변경 후
새 index로 맞추고, 비제어 포커스는 같은 범주 레이블을 따라간다.

비제어 선택(누른 막대·점)은 위치가 아니라 범주다. 데이터가 바뀌면 같은 레이블(같은 문자열이 여럿이면 몇 번째인지까지)의
새 위치로 옮겨 가고, 그 레이블이 없어지면 그때 영구히 해제되며 `onFocusChange(null, { scrubbing: false })`가 불린다.
나중에 같은 레이블이 다시 나와도 되살아나지 않는다. 해제 뒤 `LineChart`는 기본(마지막 관측)으로, `BarChart`는 포커스 없음으로 돌아간다.
2026-12-19 Utilverse 「추세」에서 7일에 누른 날의 말풍선이 그날이 없는 13주·26주를 지나 4주에서 다시 나왔다. 구현이 없는
레이블의 선택을 숨기기만 하고 저장해 둔 것이 원인이었고, 계약(「삭제되면 해제」)대로 고쳤다.

데이터가 바뀔 때마다 무조건 푸는 규칙은 택하지 않았다. 재정렬·기간 이동에서 같은 index는 다른 범주를 가리키고, 고른 범주를
계속 보여 주는 것이 막대 정체성(계열 id + 범주 레이블) 규칙과 맞기 때문이다. 같은 문자열이 기간마다 다른 것을 뜻하면
(일 "12. 13."과 주 "12. 13.") 그 사실은 제품만 알므로, 그런 제품은 `focusIndex`·`onFocusChange`로 포커스를 제어하고
기간을 바꿀 때 `null`로 둔다(개발 소스·미게시).

```tsx
// Web: API가 돌려준 기간별 실제 데이터다.
<LineChart categories={period.labels} series={period.series}
  accessibilityLabel={t("trend")} formatValue={formatValue} missingLabel={t("missing")}
  animateChanges scrubEmphasis="before" holdOnRelease />
<BarChart categories={comparison.labels} series={comparison.series}
  accessibilityLabel={t("comparison")} formatValue={formatValue} missingLabel={t("missing")}
  animateChanges showAxis />
```

```tsx
// Native: 같은 데이터와 옵션을 @hjmds/react-native/chart에 전달한다.
<LineChart categories={period.labels} series={period.series}
  accessibilityLabel={t("trend")} formatValue={formatValue} missingLabel={t("missing")}
  animateChanges scrubEmphasis="before" holdOnRelease />
<BarChart categories={comparison.labels} series={comparison.series}
  accessibilityLabel={t("comparison")} formatValue={formatValue} missingLabel={t("missing")}
  animateChanges showAxis />
```

### 테마와 글자

원형 차트의 비율 라벨은 `chartRecipe.chrome.labelSurface`(`bg`) 판 위에 `labelContent`(`text`)로 표시한다. 제품이 계열색을 바꾸거나 선택하지 않은 조각을 흐리게 해도 라벨 대비가 유지된다. Native SVG 라벨은 프로필의 `caption` 크기와 `ui` 글꼴, Provider의 글자 배율을 따르며 범례 값과 커서 안내도 공통 Text를 사용한다.

2026-10-21 포트폴리오의 성긴 일별 관측이 끊겨 읽기 어렵다는 사용자 요청으로 `bridge`를 추가했다. 실제 관측선과 결측 연결 안내선을 구분하며 0 채움·수치 보간은 수행하지 않는다.

2026-10-23 오늘야구 선수 최근 7시즌 화면에서 앞쪽 결측의 경계 점선이 빠진 문제를 수정했다(개발 소스, 미게시). 앞·뒤 결측도 실제 관측값 위치에서 하단까지 표시하며, 관측값이 전혀 없으면 점선을 만들지 않는다.

2026-10-23 소비 감사: 선택의창 지도 하단의 한 줄 범례(`RouteMapScreen`의 PlaceDot + caption 묶음)는 Native ChartLegend가
행을 세로로만 쌓아 채택하지 못했다. `layout="inline"`으로 항목을 가로로 흘려 감고, 견본·간격·흐린 정도는
`chartRecipe.legend`가 소유한다. 알약 모양 바탕은 범례가 아니라 지도 위에 띄우는 제품 구성이므로 `Surface radius="full"`로
감싼다. Web의 기본값(선택 버튼이 없으면 가로)은 1.41 동작 그대로이며, Native 기본값은 기존 소비 화면(야잘알 StockChart)을
바꾸지 않도록 `stack`으로 둔다. 두 플랫폼 기본값의 차이는 기존 동작이며 통일은 별도 결정이다.

```tsx
// Native: 선택의창 지도 범례
<Surface tone="raised" radius="full" padding="xs">
  <ChartLegend layout="inline" items={[
    { id: "left", label: t("mapLegendLeft"), color: mapColors.leftExposure },
    { id: "right", label: t("mapLegendRight"), color: mapColors.rightExposure },
    { id: "neutral", label: t("mapLegendNeutral"), color: mapColors.neutralExposure },
  ]} />
</Surface>
```
