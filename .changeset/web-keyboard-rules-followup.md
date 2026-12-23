---
"@hjmds/react": patch
"@hjmds/design-contracts": patch
---

Web 키보드 규칙을 바로잡는다. `Slider`는 Alt·Ctrl·⌘를 함께 누른 방향키·Home·End·PageUp·PageDown에 값을 바꾸지 않는다. `TagsInput`은 후보가 열린 채 태그 ×나 틀의 빈 곳을 눌러도 초점과 목록을 유지하고, 입력칸을 떠나 닫힌 목록은 돌아오면 다시 열린다(Escape로 닫은 목록은 닫힌 채다). 태그 삭제 버튼은 다시 칩 높이를 다 채운다. `Select`의 글자 찾기는 `locale`의 대소문자 규칙을 따른다(터키어 I와 İ). `Menu`·`ContextMenu`·`Menubar`·`MorphingMenu`도 `Select`·`Tree`와 같은 비교를 써서, 브라우저 언어의 규칙으로 대소문자와 악센트를 가리지 않고 찾는다.
