---
"@hjmds/design-contracts": minor
"@hjmds/react": minor
"@hjmds/react-native": minor
---

`DatePicker`·`Calendar`·`DateRangePicker`·`TimePicker`가 날짜나 시각으로 읽을 수 없는 값(`""` 등)에서 오류를 던지지 않고 고르지 않은 것으로 그린다. `DateRangePicker`는 시작 없는 `end`와 `start`보다 앞선 `end`도 같게 다루고, `maxRange`를 넘는 `value`는 그대로 보인다. React Native는 개발 때 경고를 한 번 남긴다. 제품이 든 값은 바꾸지 않으며, `validate*` 함수는 계속 던진다.
