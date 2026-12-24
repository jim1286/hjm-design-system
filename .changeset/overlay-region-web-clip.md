---
"@hjmds/react-native": patch
---

`OverlayRegion`을 웹으로 그릴 때(react-native-web) `Select`를 열면 영역 전체가 위로 밀려 빈 화면이 되던 것을 고친다. 영역은 웹에서 `overflow: clip`으로 잘라 스크롤되지 않는다. iOS·Android는 그대로다.
