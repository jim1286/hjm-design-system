---
"@hjmds/react": patch
"@hjmds/react-native": patch
"@hjmds/design-contracts": patch
---

Web 키보드 초점 테두리를 한 규칙으로 맞춘다. 코드 상자의 테두리는 둥근 모서리를 따르고, 배경 그림 카드의 `backgroundInteraction`과 `mediaAction`은 어떤 사진 위에서도 보이는 흰 선·검은 선 테두리를 카드 모서리를 따라 그린다. 탭·가상 목록·반응·바로가기 줄·첨부·색 견본처럼 스크롤 상자 가장자리에 붙은 항목의 테두리가 잘리지 않고, 반쯤 가려진 항목에 키로 닿으면 온전히 보인다. 브라우저 기본 테두리가 나오던 코드·표·분할 창·회전판·사진 보기·밀기 버튼 등은 HJM 테두리를 쓰고, `Switch`와 누르는 `Card`의 겹친 테두리와 건너뛰기 도착점·처리 결과의 테두리는 사라진다.

긴 글이 여러 줄이 되는 `CommandPalette`·`TransferList`·`Sidebar`·`TagsInput` 항목에 위아래 여백이 생기고, `Checkbox`·`RadioGroup`·`TaskList`·`Menu`·`Menubar`·`EmptyState`의 긴 주소는 상자 안에서 줄바꿈된다. `CommandPalette`는 결과 수와 관계없이 위에서 10vh 자리에 머문다. `ListRow`는 Web·Native에서 긴 글자 값이 제목을 한 글자 폭으로 밀지 않고 줄바꿈된다. 낮은 화면에서는 남은 높이까지 줄어 마지막 항목까지 닿는다. `Checkbox`·`RadioGroup`·`CheckboxGroup`·`Switch`·`EmptyState`의 이름·제목·설명은 옆에 긴 글이 있어도 낱말 중간에서 끊기지 않는다. 6em까지만 지키고 긴 주소는 폼·격자·가로 줄에서도 화면을 넘지 않는다. `Text`·`Link`·굵은 글씨 같은 노드로 줘도 문자열과 같다. 제품 컴포넌트·클래스를 준 요소·두 칸짜리 라벨은 읽지 않고 낱말을 지키며, 거기에 넣은 긴 주소는 제품이 `overflow-wrap`을 정한다. `lang`이 일본어·중국어인 글은 띄어쓰기가 없어도 글자 사이에서 줄바꿈된다. 입체 버튼·채팅 줄·스크롤되는 `Carousel`·`Splitter` 칸·`CollectionRail`의 초점 테두리는 내용이나 그 안에 고정된 줄에 가려지지 않는다. 입체 `outline` 버튼의 면은 평면과 같은 배경·테두리를 가져 두께 색이 비치지 않는다. 가로로 넘기는 칩과 알약 `SegmentedControl`은 좌우 여백 없는 화면을 옆으로 밀지 않는다. 여러 줄 태그의 글자가 둥근 모서리에 닿지 않는다. RTL Native `ListRow`의 줄바꿈된 값이 끝 쪽에 붙는다. `ColorPicker`의 막대는 Alt·Ctrl·⌘를 함께 누른 방향키에 값을 바꾸지 않는다. 한 줄짜리 화면은 그대로다.
