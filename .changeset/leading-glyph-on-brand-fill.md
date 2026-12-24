---
"@hjmds/react-native": patch
---

`SegmentedControl`의 항목 `leading`과 브랜드색으로 채워진 선택 항목의 `leading`에 색을 정하지 않은 아이콘을 넣으면 글자색을 따른다. 밝은 테마에서 흰 글자 옆 아이콘이 검게 남던 문제를 고쳤다. `SegmentedControl`에서는 크기를 정하지 않은 아이콘이 `renderLeading`과 같은 `sm`으로 그려진다.
