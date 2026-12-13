---
"@hjmds/design-contracts": minor
"@hjmds/react": minor
"@hjmds/react-native": minor
---

`LineChart`·`BarChart`·`Sparkline`에 선택 prop `tone?: "dataviz" | "brand"`(기본 `dataviz`, 지금과 같음)를 더했다. `brand`면 계열이 하나뿐인 차트에서 `color`가 없는 그 계열을 테마의 브랜드 글자색(`chartRecipe.brandSeries` = `content.brand`)으로 그린다. 계열이 둘 이상이면 팔레트를 그대로 쓴다. 2026-12-13 Utilverse QA에서 초록 포인트 색 화면의 단일 계열 기록 그래프가 팔레트 파랑으로 그려져 겉돌았다. 계약: `ChartTone`·`usesChartBrandSeries`·`chartRecipe.defaults.tone`. Web은 provider CSS 변수로 칠한다.
