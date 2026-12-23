---
"@hjmds/react-native": patch
---

`DataTable`의 행 묶음 이름이 고정 열보다 길어도 고정 구역이 넓어져 첫 스크롤 열을 덮지 않는다. 이름은 Web처럼 표 폭까지 이어진다.

행 누름이 없거나 `disabled`인 행에서 글자가 아닌 셀은 `getCellText`를 줘도 화면 읽기 도구에서 숨기지 않아, 셀 안의 버튼·링크에 닿을 수 있다.
