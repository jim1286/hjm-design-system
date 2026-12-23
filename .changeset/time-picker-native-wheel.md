---
"@hjmds/design-contracts": minor
"@hjmds/react": minor
"@hjmds/react-native": minor
---

Native `TimePicker`의 기본 `selectionStyle`을 `list`에서 `wheel`로 바꿨다. 목록이 휠과 똑같이 보여 돌리면 골라지는 줄 알고 이전 시각을 저장하는 일이 있었다. 눌러서 고르는 목록이 필요하면 `selectionStyle="list"`를 준다. Web 기본은 `list` 그대로다.

휠은 iOS에서 손을 떼는 순간 멈출 시각을 바로 골라, 도는 중에 「완료」를 눌러도 이전 값이 저장되지 않는다. 빈 `field`의 휠은 지금 시각에서 열리고, 아직 고르지 않은 열에는 가운데 테두리를 그리지 않는다.
