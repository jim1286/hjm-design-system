---
"@hjmds/design-contracts": patch
"@hjmds/react": patch
---

Web에서 누르다가 꺼지는 버튼이 키보드 초점을 `body`로 잃던 문제를 고쳤다. 이제 Carousel·Pagination처럼 `aria-disabled`로 꺼서 초점이 그 버튼에 남고, 겉모습과 눌리지 않는 동작은 그대로다.

- 이전/다음: `CalendarFoldHeader`, `CarouselMotion`, `ImageViewer`, 채팅·댓글의 사진 앨범
- `DrawingEditor`의 되돌리기·다시 실행·전체 지우기, `FilterSheet`·`SearchScreen` 필터의 초기화
- `TableColumnSettings`의 순서 버튼(줄이 옮겨질 때 잃던 초점도 되돌린다), `RepeatableFieldGroup`의 추가, `SelectionActionBar`의 해제·행동

이 버튼들은 더 이상 DOM `disabled` 속성을 갖지 않는다. 꺼짐은 `aria-disabled="true"`로 확인한다.
