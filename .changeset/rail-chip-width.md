---
"@hjmds/design-contracts": patch
"@hjmds/react": patch
"@hjmds/react-native": patch
---

가로로 스크롤되는 칩 줄에서 이름이 긴 칩이 화면보다 넓어져 시작도 끝도 보이지 않던 결함을 고쳤다. `ShortcutRail`, `CheckboxGroup`·`RadioGroup` 칩, `SegmentedControl` 알약, `SearchScreen` 필터 줄의 칩은 `chipRecipe.railMaxWidth` 240에서 멈추고 이름을 한 줄 줄임표로 끝낸다. 화면 읽기 이름은 전체이며 줄바꿈하는 배치는 그대로다.
