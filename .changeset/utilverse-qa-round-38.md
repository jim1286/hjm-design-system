---
"@hjmds/design-contracts": minor
"@hjmds/react": minor
"@hjmds/react-native": minor
---

Native `ColorPicker`는 적고 있는 HEX가 올바른 색이면 완료·blur를 기다리지 않고 `onValueChange`로 알린다(Web은 지금처럼 Enter·blur). 색이 아닌 글자인 동안은 둘 다 `onDraftValidityChange(false)`로 알린다. Native 색 판을 끌어도 시트가 따라 내려가지 않는다. `DateRangePicker`의 `summary` 칸을 누르면 다음 날짜가 그 쪽 끝만 바꾼다(`collapsible`은 지금처럼 줄 전체가 펼침 버튼). Native `Menu`의 `trigger`에 `IconButton`을 넣어도 메뉴가 열린다.
