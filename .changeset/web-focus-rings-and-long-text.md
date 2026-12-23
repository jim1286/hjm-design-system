---
"@hjmds/react": patch
"@hjmds/react-native": patch
"@hjmds/design-contracts": patch
---

Web 키보드 초점 테두리를 한 규칙으로 맞춘다. 탭·가상 목록·반응·바로가기 줄·첨부·색 견본처럼 스크롤 상자 가장자리에 붙은 항목의 테두리가 잘리지 않고, 반쯤 가려진 항목에 키로 닿으면 온전히 보인다. 브라우저 기본 테두리가 나오던 코드·표·분할 창·회전판·사진 보기·밀기 버튼 등은 HJM 테두리를 쓰고, `Switch`와 누르는 `Card`의 겹친 테두리와 건너뛰기 도착점·처리 결과의 테두리는 사라진다.

긴 글이 여러 줄이 되는 `CommandPalette`·`TransferList`·`Sidebar`·`TagsInput` 항목에 위아래 여백이 생기고, `Checkbox`·`RadioGroup`·`TaskList`·`Menu`·`Menubar`·`EmptyState`의 긴 주소는 상자 안에서 줄바꿈된다. `CommandPalette`는 결과 수와 관계없이 위에서 10vh 자리에 머문다. `ListRow`는 Web·Native에서 긴 글자 값이 제목을 한 글자 폭으로 밀지 않고 줄바꿈된다. 한 줄짜리 화면은 그대로다.
