---
"@hjmds/design-contracts": minor
"@hjmds/react-native": minor
---

`PieceBoard`(`@hjmds/react-native/piece-board`, 베타, root 아님)를 추가했다. 여러 칸을 덮는 조각을 받침과 판 사이에서 손가락으로 끌어 옮기는 판이다. 블록 놓기, 차 빼기, 말 옮기기처럼 칸에 맞는 놀이와 작전판, 가구 배치처럼 촘촘한 칸(`surface="plain"`)에 두는 배치를 같은 자리(`{ column, row }`)로 다룬다. 판 밖과 겹침은 판이 막고 놀이의 규칙은 `canPlace`로 받는다. 끌 수 없는 사람은 조각과 갈 자리를 차례로 누르며, 화면 읽기나 접근성 활성화로 고르면 화살표와 놓기 버튼이 나온다. 계산은 `@hjmds/design-contracts/components/piece-board`에 있다.
