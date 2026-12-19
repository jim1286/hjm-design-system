---
"@hjmds/design-contracts": minor
"@hjmds/react": patch
"@hjmds/react-native": patch
---

Native `NumberField`가 격자 밖 글자를 치는 동안에도 blur가 확정할 값을 알린다(2026-12-19 Utilverse QA 29회차 B). step 0.1 칸에 `62.47`을 적고 키보드를 연 채 시트의 저장을 누르면, 그때까지 마지막으로 격자에 맞았던 62.4만 `onValueChange`로 알려져 62.4가 저장됐다. Native는 다른 버튼을 눌러도 blur가 오지 않는다(`keyboardShouldPersistTaps`). 이제 글자는 `62.47` 그대로 두고 가장 가까운 격자 값 62.5를 바로 알린다. 자릿수는 막지 않는다.

- 계약: `resolveNumberFieldTypedValue(input, descriptor)`가 한 번의 입력이 알릴 값을 정한다. 반환은 `{ value, settle }` 또는 `undefined`(미완성 글자, 또는 더 치면 범위에 들어올 수 있는 min 아래 글자)이며, `settle`이 참이면 경계 밖 글자를 그 경계로 바꾼다(2026-12-09 결정 그대로).
- Web은 누르기 전에 blur가 먼저 일어나므로 타이밍이 그대로다. 경계 밖 글자를 맞추는 부분만 같은 함수를 쓴다.
