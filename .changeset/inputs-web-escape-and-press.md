---
"@hjmds/design-contracts": patch
"@hjmds/react": patch
---

Web 모달의 Escape를 안쪽이 먼저 쓴다. Dialog·Sheet·SidePanel 안에서 열린 DatePicker 달력·TagsInput 추천·InlineConfirm·InlineEdit·ColorPicker의 HEX 초안과 Popover·ContextMenu·펼친 SwipeActions 행은 첫 Escape로 자기만 닫히고, 다음 Escape가 맨 위 모달을 닫는다. 처리 중인 InlineConfirm·InlineEdit에서는 Escape를 무시한다. 제품 입력은 `preventDefault()`로 Escape를 썼다고 알리며, `stopPropagation()`만 한 입력 안에서도 가장 안쪽에 열린 것이 닫힌다. 모달 뒤 화면의 처리기에는 이 Escape가 `defaultPrevented`로 보인다.

DatePicker는 달력 안의 월 제목·요일·여백·월 이동 버튼을 마우스로 눌러도 닫히지 않는다. CommandPalette·TagsInput 추천·Mentions 후보는 누르는 순간이 아니라 click에서 실행해 오른쪽·가운데 누름에 반응하지 않고, 누른 채 밖으로 끌면 취소되며, 화면 읽기 도구의 click으로도 실행된다.
