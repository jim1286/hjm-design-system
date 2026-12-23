---
"@hjmds/design-contracts": minor
"@hjmds/react": minor
"@hjmds/react-native": minor
---

`CalendarFoldHeader`에 `bounds`(`from`·`to`)와 `weekStartsOn`을 추가했다. 한 주(접힘)나 한 달(펼침)을 옮긴 곳에 볼 수 있는 날이 하나도 없으면 그 화살표가 흐려지고 눌리지 않는다. 범위 끝에 걸친 주로는 옮길 수 있고 범위 안의 가장 가까운 날을 돌려준다. 판정은 공용 `resolveCalendarFoldStep`이 한다. `bounds`를 주지 않으면 전과 같다. 월 변경 처리기가 없어 눌리지 않던 `Calendar`의 월 화살표도 같은 흐림으로 그린다.
