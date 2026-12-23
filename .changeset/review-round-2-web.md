---
"@hjmds/react": patch
---

실제 화면 재검토에서 찾은 Web 결함을 고쳤다. 비활성 `SegmentedControl`(brand, 움직이는 표시)의 고른 글자가 표시 아래로 숨던 문제, 채팅방 사진 수정·선택 해제 배지와 초대 표시의 아이콘이 배지 색을 물려받지 않고 회색이던 문제, `CommandPalette` 검색 초점 테두리가 둥근 모서리에서 잘리던 문제, `ColorPicker` 이름표가 테두리 선에 걸치던 문제를 고쳤다. `ChatMessage`의 아바타 열은 프로필 이동이 있어도 32이며(누르기 영역은 44 유지) `TypingIndicator`와 시작선이 같다.

화면 폭을 넘거나 어긋나던 Web 배치도 고쳤다. `JourneyProgress`의 레일과 `Calendar`의 날짜 창이 페이지를 가로로 넘치게 하지 않고, 화면 안에서 스크롤하는 `ScreenLayout`은 숨긴 이름 때문에 문서가 길어지지 않는다. `CalendarFoldHeader`는 달력과 같은 폭에서 멈춘다. `ContextMenu`는 화면 끝에서 8 떨어지고, 사진만 보낸 `ChatMessage`는 누르기 메뉴가 있어도 말풍선 면을 그리지 않는다. `ShareSheet` 불러오는 중 표시는 가운데에 놓이고, `ScatterChart` 축 이름의 화살표는 글자와 한 줄이며, 막대형 `StatisticGroup`의 증감 표시는 두 줄이 되어도 글자 옆에 붙는다.
