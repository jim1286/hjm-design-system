---
"@hjmds/design-contracts": minor
"@hjmds/react-native": minor
---

`TimerDisplay`(Native)에 선택 prop `announceStatus?: boolean`(기본 `true` = `timerRecipe.defaults.announceStatus`, 지금과 같음)을 더했다. `false`면 상태 변화를 읽어 주지 않고 `statusLabels`도 생략할 수 있다. `announceRemainingAt`은 그대로 알린다. 2026-12-13 Utilverse QA에서 스톱워치 랩 줄마다 같은 상태가 겹쳐 읽혔다.
