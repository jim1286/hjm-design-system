---
"@hjmds/design-contracts": minor
"@hjmds/react-native": minor
---

`DataTable`의 행 묶음 이름이 고정 열보다 길어도 고정 구역이 넓어져 첫 스크롤 열을 덮지 않는다. 이름은 Web처럼 표 폭까지 이어진다.

행 누름이 없거나 `disabled`인 행에서 글자가 아닌 셀은 `getCellText`를 줘도 화면 읽기 도구에서 숨기지 않아, 셀 안의 버튼·링크에 닿을 수 있다.

열에 선택 속성 `readAsText`를 더했다. `getCellText`가 셀 전체를 대신하고 누를 것이 없는 열이라는 표시이며, Native는 그 셀을 행 이름으로 한 번만 읽는다. 주지 않으면 지금처럼 따로 닿는다. Web은 셀을 제자리에서 읽어 바뀌지 않는다.
