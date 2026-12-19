---
"@hjmds/design-contracts": minor
"@hjmds/react": minor
"@hjmds/react-native": minor
---

세로 `BarChart`의 범주 라벨을 `LineChart`와 같은 `resolveChartCategoryTicks`로 폭에 맞춰 고른다(첫·끝 막대 중심 사이 폭 기준). 폭을 보지 않던 `n/12`개마다 하나 규칙이 막대 26·28개에서 약 300pt에 라벨 9~10개를 겹쳐 그렸다(2026-12-19 Utilverse 「추세」). `resolveChartCategoryTicks`는 선택 인자 `fontSize`(렌더러가 그리는 라벨 크기)를 받고, 보이는 이웃 라벨 사이가 항상 가장 긴 라벨 + `spacing.sm` 이상이 되도록 개수를 정수 간격에서 정한다(평균 간격으로 정해 반올림하면 이웃이 한 칸 가까워져 맞닿았다). 그래서 좁은 `LineChart`에서도 라벨이 조금 줄 수 있다. `BarChart`에 선택 prop `cursorLabel?: (index: number) => string`(LineChart와 같은 시그니처, 기본은 지금처럼 범주 + 값)을 더했다.
