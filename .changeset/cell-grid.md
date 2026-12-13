---
"@hjmds/design-contracts": minor
"@hjmds/react-native": minor
---

`CellGrid`(`@hjmds/react-native/cell-grid`, 베타, root 아님)를 추가했다. 열 수가 정해진 누르는 칸 격자로, 판(`variant="board"`, 2~10열)과 키패드(`variant="keypad"`, 3~5열) 두 모양이 있다. 칸 크기는 창이 아니라 자기 자리의 폭(높이가 묶이면 높이도)에서 내림으로 정하고 첫 측정 전에는 그리지 않는다. 판 칸은 32pt, 키패드 키는 44×52pt보다 작아지면 거절한다. 칸마다 `button` 역할·선택·비활성 상태를 알리고, 눌림은 상태 층만 바로 켜고 `motion.fast`로 지운다. 계약은 `@hjmds/design-contracts/components/cell-grid`(`cellGridRecipe`·`validateCellGrid`·`resolveCellGridLayout`·`resolveCellGridTone`).

`resolveInnerRadius(outer, padding)`(`@hjmds/design-contracts/foundations`)를 추가했다. 바깥 반경에서 안쪽 여백을 뺀 값 이하의 가장 큰 radius 토큰을 돌려주는 동심 반경 규칙이다. 기존 recipe 값은 바꾸지 않았다.
