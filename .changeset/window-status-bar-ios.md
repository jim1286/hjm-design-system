---
"@hjmds/react-native": patch
---

`CircularPhotoCropper`, `ImageViewer`, `ImmersiveOverlay`가 iPhone에서 상태 막대를 창이 놓인 뒤에 정한다. 창이 뜨기 전에 정한 값은 React Native의 iOS Modal이 앱의 색으로 되돌려, 밝은 테마에서 시계와 배터리가 검은 사진 바탕에 묻혔다.
