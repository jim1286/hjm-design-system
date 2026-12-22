---
"@hjmds/design-contracts": minor
"@hjmds/react": minor
"@hjmds/react-native": minor
---

새 베타 부품을 Web과 Native에 함께 추가했다. 모두 root가 아닌 자기 subpath로 가져온다.

- `ProportionBar`: 하나의 합을 이름 있는 부분으로 나눈 막대. 정수 퍼센트의 합은 100이고 아주 작은 부분은 `<1%`로 적는다.
- `JourneyProgress`: 두 곳 사이를 가는 표식. 계산한 위치(`certainty="estimated"`)는 점선이고 도착으로 그리거나 숫자로 알리지 않는다.
- `RefreshingContent`: 새로 받는 동안 내용을 흐리게 두고 계속 쓰게 한다.
- `SheetSteps`: 열린 시트 안의 단계 이동. 방향, 뒤로 줄, 포커스를 맡는다.
- `CompletionScreen`: Result와 아래에 고정된 BottomCTA를 묶은 흐름의 마지막 화면.
- `ListMotion`·`ListMotionRow`: 짧은 목록에서 한 줄을 넣고 빼고 옮길 때의 움직임.
- Web `IconTransition`: Native와 같은 아이콘 교체 전환.
