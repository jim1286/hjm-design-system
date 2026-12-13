---
"@hjmds/design-contracts": minor
"@hjmds/react": minor
"@hjmds/react-native": minor
---

`ListRow`에 선택 prop `completed?: boolean`을 더했다(생략하면 지금과 같다). 체크리스트 줄의 완료 상태로, `true`면 제목을 `content.tertiary`(`textSub`, 본문 대비 4.5를 지키는 가장 옅은 글자색) 글자색에 취소선으로 그린다(`listRowRecipe.completed`, tone보다 우선, 행 불투명도는 그대로). 누르는 줄은 Native `accessibilityState.checked`, Web `aria-pressed`로 완료 여부를 알린다. `selected`와 함께 주면 `validateListRowCompletion`이 거부한다. 2026-12-13 Utilverse QA에서 끝낸 항목이 열린 항목과 같아 보였다.
