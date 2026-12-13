---
"@hjmds/design-contracts": minor
"@hjmds/react-native": minor
---

`SwipeDeck`(Native, 베타)

- 선택 prop `undoPresentation?: "icon" | "text"`(기본 `icon` = `swipeDeckRecipe.defaults.undoPresentation`, 지금과 같음)을 더했다. `text`면 되돌리기를 `undoLabel` 글자의 작은 ghost Button(`swipeDeckRecipe.buttons.undo.text`)으로 그리고 `undoIcon`을 받지 않는다. 2026-12-13 Utilverse 퀴즈에서 되돌리기 그림만으로는 뜻이 읽히지 않았다.
- 결함 수정: 팬 콜백(`onStart`·`onUpdate`·`onEnd`)이 다시 담은 변수에 붙어 있어 worklets Babel 플러그인이 worklet으로 바꾸지 않았고, Gesture Handler가 끌기 전체를 JS 스레드에서 돌렸다(설계는 UI 스레드). 콜백을 `Gesture.Pan()`에 바로 이어 붙였고 실제 플러그인으로 변환 여부를 검사하는 테스트를 더했다.
