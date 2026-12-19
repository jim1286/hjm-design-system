---
"@hjmds/design-contracts": minor
"@hjmds/react": patch
"@hjmds/react-native": patch
---

`BarChart`의 값 0 막대를 그리지 않는다(쌓기·묶음 모두, 길이 0). 모든 값에 둔 1px 하한이 빈 날의 바닥과 쌓은 막대 꼭대기(0인 계열)에 색 선을 그렸다(2026-12-19 Utilverse 「추세」). 0이 아닌 값은 계속 최소 1px이고, 0 막대도 포커스·`showValues`·모션에는 남는다. Web 쌓은 막대의 둥근 끝은 0인 계열을 건너뛰어 실제로 보이는 맨 위 조각에 붙는다.

새 계약 함수 `resolveChartCategoryLabels(categories, positions, bounds, fontSize?)`와 `ChartCategoryLabel` 타입을 더했다. 범주 라벨을 고르고 위치까지 정한다: 라벨은 가운데 정렬하되 plot 끝을 넘으면 그만큼 안으로 당기고, 이웃은 기존 리듬(가장 긴 라벨 + `spacing.sm`)과 당겨진 뒤 글자 상자 사이 `spacing.xxs`를 함께 지킨다. 세로 `BarChart`의 끝 라벨이 오른쪽 끝에서 잘리던("12. 19." → "12. 19") 결함과 값 축 없이 첫 라벨이 왼쪽 밖으로 나가던 결함을 고친다. `LineChart`도 같은 함수를 쓰며 끝 라벨 자리는 예전 시작·끝 정렬과 같다. 끝 라벨이 이웃에 붙던 좁은 폭에서는 라벨이 줄 수 있다(8개월 선 차트는 plot 300px부터 모두, 276px에서 넷). `resolveChartCategoryTicks`는 2.8 게시 API라 남기되 deprecated다.

비제어 차트 포커스(`LineChart`·`BarChart`)는 계약대로 범주 레이블을 따라가다 그 레이블이 없어지면 영구히 해제되고 `onFocusChange(null, { scrubbing: false })`로 알린다. 전에는 없는 동안 숨겨 두었다가 같은 레이블이 다시 나오면 되살아났다(7일에 고른 날이 13주·26주를 지나 4주에서 다시 나옴).
