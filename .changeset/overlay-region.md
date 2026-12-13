---
"@hjmds/design-contracts": minor
"@hjmds/react-native": minor
---

Native `OverlayRegion`(`@hjmds/react-native/overlay-region`)을 추가했다. 그 아래에서 연 `Sheet`·`Dialog`·`AlertDialog`·`Menu`·`ImageViewer`(와 이들을 여는 `Select`·`DatePicker`·`TimePicker` 등)는 창 단위 `Modal` 대신 region 안의 층에 그려지고 region 밖으로 잘린다. 열린 동안 region 본문의 터치·접근성을 막고, Android 뒤로 가기를 맨 위 오버레이로 보내며, safe area·키보드 회피를 region 기준으로 준다. 선택 peer `react-native-teleport`(>=1.2.0)를 쓰고 루트 진입점에서는 내보내지 않는다. region 밖의 동작은 바뀌지 않는다. catalog에서는 `Dialog`의 companion이다.
