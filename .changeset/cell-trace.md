---
"@hjmds/design-contracts": minor
"@hjmds/react-native": minor
---

Native `CellTrace`(`@hjmds/react-native/cell-trace`, 베타, `react-native-gesture-handler` 필요)를 추가했다. 손가락으로 칸을 따라 끄는 판으로, 손을 댄 뒤 지나간 칸 전부를 `onTrace(path)`와 `onTraceEnd(path)`로 준다. 빠르게 쓸어도 사이 칸이 빠지지 않고, `line`을 주면 칸을 잇는 선을 글자 아래에 그리며, 화면 읽기로는 칸을 차례로 활성화해 같은 path를 만든다. 계약 `@hjmds/design-contracts/components/cell-trace`의 `cellBox`(네모)·`cellLine`(곧은 줄)·`linkCells`(이어진 길)가 path를 흔한 모양으로 바꾼다.

`CellGrid`에 `selectedEdge="inset"`을 추가했다. 색으로 채운 칸(`brand`·`category`)의 고른 테두리를 칸 안으로 2pt 들인다. 기본 `"flush"`는 지금까지와 같다. `resolveCellGridLayout`은 `belowMinimum: "shrink"`를 받으면 최소보다 작은 칸을 거절하지 않고 줄여 그린다(기본 `"reject"`).
