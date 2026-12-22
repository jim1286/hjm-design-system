---
"@hjmds/design-contracts": minor
"@hjmds/react": minor
"@hjmds/react-native": minor
---

Carousel에 `reserveHeight`(가장 높은 슬라이드 높이를 유지)와 `indicator`(`density`·`maxVisibleDots`)를, AttachedPhoto에 주소를 받는 동안의 로딩 액자(`photo.uri` 생략)를 추가했다. Native AlertDialog의 두 행동은 공통 Button으로 그린다. Native 아래쪽 토스트는 키보드가 실제로 덮은 높이만큼만 올라간다. TimePicker·DatePicker·사진 출처·공유 시트는 본문이 길면 스크롤한다. CompositionLayout의 행동은 다음 줄로 내려가도 끝에 붙는다. Native ScreenLayout·CompositionLayout의 빈 결과·오류·제한 상태는 iOS에서도 한 번 음성으로 알린다. Native 가로 Tabs의 탭 줄은 Tabs에 높이를 주어도 늘어나지 않고 패널이 남은 높이를 받는다.
