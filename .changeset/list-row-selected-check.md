---
"@hjmds/design-contracts": minor
"@hjmds/react": minor
"@hjmds/react-native": minor
---

`ListRow selected`의 기본 모양을 바꿨다(2026-12-08 사용자 결정). 선택된 행은 회색 배경(`selection.background`)과 각진 1pt `borderControl` 테두리 대신, 배경·테두리 없이 행 끝에 브랜드색 Lucide `check`(`glyph.sm`, Icon `strong`, `content.brand`)를 그린다. 둥근 `List appearance="filled"` 카드 안에서 각진 회색 상자가 거칠어 보였기 때문이다. 순서는 trailing → check → disclosure chevron이며 체크가 chevron을 대신하지 않는다. `selected={false}`인 행은 같은 크기의 빈 상자를 미리 둬서 선택이 바뀌어도 trailing 위치·제목 줄바꿈·행 높이가 움직이지 않고, `selected`를 생략한 행은 상자가 없다. 체크는 장식이며 선택 상태는 기존 `aria-pressed`·`aria-current`·`accessibilityState.selected`가 전한다.

recipe: `listRowRecipe.selectionMark`를 추가하고 더 그리지 않는 `listRowRecipe.states.selectedBackground`를 뺐다. Native ListRow는 선택 테두리 자리였던 투명 1pt 테두리를 없애고 recipe 여백을 그대로 쓴다(글자 위치·행 높이 동일). Web은 `.hjm-list-row[data-state="selected"]`·`.hjm-list-row-frame[data-state="selected"]`의 배경·inset 테두리를 지웠다. 체크 간격 변수는 같은 릴리스의 선택 종류 정리(`selection-treatment.md`)에서 공통 `--hjm-selection-mark-gap`으로 합쳤다. 공개 prop은 바뀌지 않았다.
