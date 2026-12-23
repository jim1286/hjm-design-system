---
"@hjmds/design-contracts": minor
"@hjmds/react": minor
"@hjmds/react-native": minor
---

Native `TimePicker`의 기본 `selectionStyle`을 `list`에서 `wheel`로 바꿨다. 목록이 휠과 똑같이 보여 돌리면 골라지는 줄 알고 이전 시각을 저장하는 일이 있었다. 눌러서 고르는 목록이 필요하면 `selectionStyle="list"`를 준다. Web 기본은 `list` 그대로다.

휠은 도는 동안 가운데를 지나는 시각을 따라간다. 도는 중에 「선택 완료」를 누르면 두 열이 멈춘 뒤 멈춘 시각이 저장된다. 빈 `field`의 휠은 지금 시각에서 열리고, 아직 고르지 않은 열에는 가운데 테두리를 그리지 않는다.

`ref`로 받는 `TimePickerHandle.settle()`을 더했다. `inline` 휠을 자기 버튼으로 확정하는 폼이 휠이 멈춘 시각을 기다려 받는다. 다시 만지거나 바깥에서 값이 바뀌거나 잠기거나 사라지면 `null`이다.

Web 휠에서 PageUp·PageDown이 화면만 옮기고 값은 그대로 두던 것을 고쳤다. 보이는 줄 수만큼 옮겨 고른다.

휠이 도는 중에 바깥에서 값을 바꾸면(프리셋 등) 두 열이 바로 그 시각에 선다. 지나가던 분이 새 시에 섞이거나, 분이 우연히 같은 열이 계속 구르던 것을 고쳤다.
