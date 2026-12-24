---
"@hjmds/react-native": patch
---

Android 3버튼 내비게이션에서 화면 바닥 버튼(`ScreenLayout` footer, `BottomCTA`, `AuthScreen`, 전체 화면 조작 줄)이 시스템 막대에 딱 붙던 것을 고친다. 막대가 버튼으로 찬 높이(40dp 이상)이면 화면 여백을 막대 위에 더한다. 제스처 막대와 iOS는 지금처럼 여백과 안전 영역 중 큰 쪽이다.
