---
"@hjmds/design-contracts": minor
"@hjmds/react": minor
"@hjmds/react-native": minor
---

`NumberField`에 선택 prop 두 개를 더했다(2026-12-13 Utilverse 더치페이 QA). 생략하면 지금과 같다.

- `grouping?: "none" | "thousands"`(기본 `none`): `thousands`면 입력하는 동안에도 정수 부분에 세 자리마다 ASCII 쉼표를 보인다(`100000` → `100,000`). 쉼표는 표시만이고 draft·parse·`onValueChange`는 그대로다. 붙여 넣은 `1,234,567`은 1234567, 쉼표 바로 뒤에서 지우면 그 앞 숫자를 지운다. 커서는 방금 친 숫자 뒤에 둔다(Web `setSelectionRange`, Native는 한 번만 `selection`을 주고 다음 선택 이벤트에서 놓는다). 계약: `groupNumberFieldDraft`·`ungroupNumberFieldText`·`editGroupedNumberFieldText`·`numberFieldGroupSeparator`.
- `stepperVisibility?: "visible" | "hidden"`(기본 `visible`): `hidden`이면 −/+ 버튼을 그리지 않고 값을 TextField처럼 시작 쪽 `spacing.md` 안쪽에 둔다(`numberFieldRecipe.stepperless`). ↑/↓ 키와 Native 접근성 증감 행동은 남는다. Web은 `data-steppers` 속성으로 CSS를 고른다.
