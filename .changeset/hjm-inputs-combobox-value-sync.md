---
"@hjmds/design-contracts": minor
"@hjmds/react": minor
"@hjmds/react-native": minor
---

`Combobox`가 제품이 바꾼 확정 값을 입력칸에 보여 준다(Web·Native). 폼 초기화나 서버 값 불러오기로 `value`/`selectedKey`가 바뀌어도 입력칸에는 이전 라벨이 남아 있었다. 번역처럼 라벨만 바뀐 경우에도 입력칸이 옛 라벨 그대로면 새 라벨로 바뀐다. Web에서 사용자가 입력해 값이 지워질 때는 입력 중인 글자를 지우지 않고, 글자 조합 중(Web)이나 검색 중(Native)에는 끝난 뒤에 맞춘다. `inputValue`를 제어하면 바꾸지 않으며, 이 맞춤은 `onInputValueChange`를 부르지 않는다. 규칙은 새 계약 함수 `resolveComboboxInputSync`(타입 `ComboboxInputSync`) 하나를 두 renderer가 함께 쓴다.

Web `Combobox`는 `items`가 빈 배열이어도 오류를 던지지 않고 `emptyMessage`나 `loadingMessage`를 보인다. 중복·빈 값 검사는 그대로다. 목록을 새로 받아 고른 항목이 빠져도, 고르는 순간 목록이 바뀌어도 값과 라벨을 유지한다(Web·Native). 불러온 목록에 처음부터 없던 값은 지금처럼 `RangeError`다.
