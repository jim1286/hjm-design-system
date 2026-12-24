---
"@hjmds/design-contracts": patch
"@hjmds/react-native": minor
---

Native `ListRow`의 `trailingText`가 문자열 말고 조각(`{ text, tone }`)의 배열도 받는다. "3,000원 · 2개"처럼 두 값을 한 글자로 이어 쓴 줄에서 하나만 칠할 수 있다. 색이 없는 조각은 `trailingTextTone`을 따르고, 접근성 이름은 조각을 이은 글이다. 문자열을 주던 줄은 그대로다. 타입 `ListRowValuePart`를 함께 내보낸다.
