---
"@hjmds/design-contracts": patch
"@hjmds/react": patch
"@hjmds/react-native": patch
---

입력 부품이 같은 틀을 쓴다. Select·Combobox·NumberField·DatePicker·TimePicker·TagsInput·OtpField·ColorPicker HEX의 안쪽 면이 화면 배경(`bg`)이 아니라 `surface`다. Native 한 줄 입력의 높이는 테두리를 포함해 44다. 라벨·도움말·오류의 글자와 간격을 맞췄고, 오류가 나도 도움말이 남는다. DatePicker는 값을 골라도 폭이 줄지 않고, OtpField·TagsInput은 다른 입력과 같은 포커스 표시를 그린다. Native 가로 RadioGroup·CheckboxGroup은 줄을 바꾸고, SegmentedControl은 고를 때 폭이 변하지 않으며, Slider·Progress·Agreement의 긴 라벨이 넘치지 않는다. Web 알약 SegmentedControl의 `overflow="scroll"` 레일이 다시 스크롤된다.
