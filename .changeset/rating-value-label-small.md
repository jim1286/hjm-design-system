---
"@hjmds/design-contracts": minor
"@hjmds/react": minor
"@hjmds/react-native": minor
---

`Rating`에 선택 prop 두 개를 더했다(2026-12-13 Utilverse QA). 생략하면 지금과 같다.

- `valueLabelVisibility?: "visible" | "hidden"`(기본 `visible`): `hidden`이면 별 옆(입력형은 별 아래)의 값 글자를 그리지 않는다. 읽기 전용의 접근성 이름 `label: 값`과 입력형 radio의 점수 이름은 그대로다.
- `size?: "small" | "medium"`(기본 `medium`): `small`은 읽기 전용 줄 크기(별 `glyph.xs` 14, 간격 `spacing.xxs` 4, 값 글자 `caption`, 별과 글자 가운데 정렬). 입력형은 타입과 `resolveRating`이 `small`을 거부한다. 계약: `ratingRecipe`·`resolveRatingSize`·`RatingSize`·`RatingValueLabelVisibility`.
