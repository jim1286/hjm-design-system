---
"@hjmds/react": patch
"@hjmds/design-contracts": patch
---

Web 키보드 동작을 부품끼리 맞춘다. 열린 `Menu`·`ContextMenu`에서 Tab은 메뉴를 연 자리의 다음 요소로 가고(대화상자 안에서도 같다), 열린 `ContextMenu` 안을 우클릭하거나 길게 눌러도 메뉴가 옮겨 가지 않는다. 글자를 이어 치면 이미 맞는 항목에 머문다. `Menubar`는 열린 메뉴에서 글자로 항목을 찾고 닫힌 이름에서 ↑로 마지막 항목부터 열며, 처음부터 열려 있던 메뉴에 들어오면 초점이 그 메뉴로 간다. `MorphingMenu`도 ↑로 열면 마지막 항목이다. 스크롤로 고른 줄이 가려진 뒤에도 키를 누르면 그 줄이 다시 보인다. `TagsInput` 후보 목록은 고른 줄을 따라가고 입력칸을 떠나면 닫힌다. `Combobox`는 고른 줄이 없을 때 ↑가 마지막 줄이고, `Combobox`·`CommandPalette`의 Shift+Home·End는 글자를 선택한다. `Mentions`는 Esc로 닫은 후보를 다음 키에 다시 열지 않는다. Alt·Ctrl·⌘를 함께 누른 방향키·Home·End는 탭·트리·슬라이더·차트 등에서 모두 브라우저에 맡긴다.
