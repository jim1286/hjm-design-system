---
"@hjmds/react-native": patch
---

가만히 있는 화면이 끝없이 다시 그려지던 것을 막는다. 가운데 정렬 `ScreenLayout` 머리글, `SwipeDeck`의 되돌리기, `AuthScreen` 안내, `Card` 머리글 명령, 길게 누른 메시지 메뉴는 잰 크기로 자기 자리를 정하는데, Android가 자리에 따라 1픽셀 다르게 반올림한 값을 번갈아 저장했다. 이제 물리 픽셀 1개 이내의 차이는 먼저 잰 크기를 유지한다.
