---
"@hjmds/design-contracts": patch
"@hjmds/react": patch
"@hjmds/react-native": patch
---

세로 `BarChart`의 범주 라벨이 모두 자기 막대 가운데에 선다. `resolveBarGeometry`가 세로 막대에서도 `categoryLabels`를 받아, 처음·끝 라벨이 그래프 폭 안에 가운데로 들어가도록 plot 양끝을 모자란 만큼만 줄인다. 두 렌더러는 라벨을 `[0, width]` 안에 둔다. 28개 막대에서 plot 안으로 당겨진 끝 라벨 "12/19"가 12/18 막대 밑에 서서, 그 막대의 말풍선 "12월 18일"이 하루 어긋나 보였다(2026-12-19 Utilverse 「추세」 QA 30회차). 칸이 넓은 차트(7개 막대 등)는 바뀌지 않는다.

`showFocusLabel`인 세로 `BarChart`는 `LineChart`처럼 plot 위에 말풍선 줄(`spacing.xxxl`)을 둔다. 말풍선이 맨 위 가로선과 가장 높은 막대를 덮었다. Native 말풍선(`LineChart`·`BarChart`)은 고정 88pt 상자 대신 글자 폭만큼 넓어 "12월 13일 · 열기 54" 같은 문구가 잘리지 않는다.
