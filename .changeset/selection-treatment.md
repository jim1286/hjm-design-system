---
"@hjmds/design-contracts": minor
"@hjmds/react": minor
"@hjmds/react-native": minor
---

선택 행의 모양을 뜻에 따라 세 종류로 하나씩만 정의했다(2026-12-08, 설계: 포트폴리오 `docs/design/HJM_SELECTION_TREATMENT_DESIGN.md`). 같은 "선택"이 컴포넌트마다 회색 면·각진 테두리·브랜드 글자·굵기로 갈라져 고른 값·지금 보는 항목·키보드 위치가 구분되지 않았기 때문이다.

- `chosen`(고른 값): 행 끝 브랜드색 Lucide `check`(`glyph.sm`, Icon `strong`, `content.brand`)만 그리고 면·굵기는 바꾸지 않는다. 고르지 않은 행도 같은 빈 상자를 둔다. Select·Combobox·Menu(radio·다중) 옵션의 회색 면과 굵은 글자를 없앴고(사용자 결정), Web Combobox·Menu에 없던 체크를 더했다. ChoiceRow 시트는 끝 체크를 ListRow `selected`에 맡기고 Web 낭독을 `aria-current`에서 `aria-pressed`로 바꿨다. TransferList는 앞 체크박스만 남기고 행 면·테두리를 뺐다.
- `current`(지금 보는 항목): 테두리 없는 `selection.background` 면 + 주 글자 600. Tree 선택 노드, 선택형 Timeline 기록, DataTable 선택 행(Native는 첫 열 이름 칸만 600), Sidebar 현재 항목(브랜드 테두리·글자에서 바꿈, 사용자 결정). Web 강제 색에서는 1px `Highlight` outline을 더한다.
- `active`(키보드 위치): Web 캔버스 면 + 브랜드 1px 안쪽 테두리로 모양은 그대로이고, Select·Combobox·Menu·ContextMenu·Menubar·CommandPalette·Mentions·TagsInput이 같은 규칙 하나를 쓴다. Native는 누름 면 그대로다.
- TimePicker 휠 칸은 칸 관용 표현이라 면을 유지하는 예외다.

contracts: `selectionTreatmentContract`·`SelectionTreatmentKind`를 추가했다. `collectionItemContract`의 키 이름은 그대로이며 값은 이 계약을 가리킨다(`selectedIndicator` 값이 `selection.content`에서 `content.brand`로 바뀜). `listRowRecipe.selectionMark`·`selectRecipe/comboboxRecipe.selectionIndicator`·`menuRecipe.indicator`가 `chosen.mark`를 가리키고(`menuRecipe.indicator.color`가 `content.brand`로 바뀜), `selectRecipe/comboboxRecipe.optionLabel.selectedFontWeight`와 `timelineRecipe.item.selected.border`·`borderWidth`를 뺐다. Web CSS 변수 `--hjm-list-row-selection-gap`(미게시)은 `--hjm-selection-mark-gap`으로 합쳤다. 공개 prop과 renderer export 이름은 바뀌지 않았다.
