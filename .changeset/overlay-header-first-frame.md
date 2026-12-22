---
"@hjmds/react-native": patch
---

`ScreenLayout headerPosition="overlay"`가 첫 화면부터 본문을 머리줄 아래에 둔다. 머리줄 높이를 `onLayout` 뒤에야 알아 무거운 화면에서 본문이 머리줄에 겹쳤다가 내려앉던 문제를 고쳤다.

첫 배치부터 직전 화면의 머리줄 높이로 시작해, 로딩 틀에서 본문 틀로 바뀌는 순간의 짧은 겹침도 없앤다.
