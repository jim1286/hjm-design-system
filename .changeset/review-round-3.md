---
"@hjmds/design-contracts": patch
"@hjmds/react": patch
"@hjmds/react-native": patch
---

`JourneyProgress`의 `valueLabel`이 표식과 함께 움직이고, 표식이 닿기 전에 도착점이 채워지지 않는다. `MessageComposer`는 답장 대상을 골라도 입력창 폭이 그대로다(카드가 바깥으로 12 넓어진다). Native `Dialog`의 제목 첫 줄과 Web `Popover`의 여러 줄 제목 첫 줄이 닫기 버튼과 가운데가 맞는다. Native 가로 `RadioGroup`·`CheckboxGroup` 아래에 선택지 줄 수만큼 빈 높이가 남지 않는다. Native `CodeBlock`의 강조 글자는 글자용 브랜드 색을 쓰고, `Avatar`는 사진을 받는 동안 비어 보이지 않는다. `ChatMessage` 사진 칸은 바탕을 칠하지 않아 투명한 그림이나 덜 채우는 사진 뒤에 회색이 보이지 않는다(받는 중 표시는 `preview`가 그린다).

오른쪽에서 왼쪽으로 쓰는 기기에서 Native `Tabs`·`SegmentedControl`·`BottomNavigation`의 선택 표시와 `Slider`·`Menu`·차트 말풍선 등 잰 위치에 놓는 부분이 반대편에 놓이지 않는다. 탭 줄은 이동 중 폭이 바뀌어도 끊기지 않고 이어 간다. 카드 안의 Native `List` `grouped`는 자기 틀을 지킨다. Web `Surface`·`Card`의 `raised`는 그림자가 보이지 않는 테마에서 선을 그리고, 누른 카드는 원래 테두리 안에서 놓으면 실행되고 밖에서 놓으면 취소된다. 닫히는 중 다시 연 Web `CommandPalette`는 고른 명령을 그때 한 번 실행하고, Native `Select`·`Combobox`는 버린다. 오버레이가 자신을 연 카드·바닥글의 크기와 여백을 물려받지 않는다. Native `SpinWheel`의 오른쪽·아래 가장자리가 소수 폭에서 잘리지 않는다.

Native 오버레이(`Dialog`·`Sheet`·`AlertDialog`·`Menu`·`ImmersiveOverlay`·`ContextMenu`·`ImageViewer`·사진 자르기·길게 누른 메뉴)는 선언된 자리의 글자색·정렬·카드·목록 행·화면 바닥글·키보드 회피 값을 물려받지 않는다. 보낸 말풍선 안에서 연 대화상자의 글자가 흰 바탕에 흰색이던 것과, 바깥 목록의 구분선 시작 위치가 바뀌던 것이 함께 고쳐진다. Web 포털도 같은 기준으로 끊는다. 화면이 Suspense로 잠시 숨었다 돌아와도 바닥글 위 흐림이 남고, 오른쪽에서 왼쪽으로 쓰는 iOS의 탭 줄은 첫 이동부터 끊기지 않는다.
