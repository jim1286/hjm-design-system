---
"@hjmds/design-contracts": minor
"@hjmds/react-native": minor
"@hjmds/react": patch
---

Native `OverlayScopeProvider`(`@hjmds/react-native/overlay-scope`)를 추가했다. 앱 루트에 한 번 두고 라우터의 라우트 context와 focus hook을 넘기면, 시트·메뉴·대화상자·사진 보기·상황별 메뉴·메시지 반응·`GestureSheet`를 연 화면이 가려지거나 다른 대상으로 바뀔 때 그 창이 함께 닫힌다(`programmatic`). 처리 중이거나 닫을 수 없는 창은 숨었다가 돌아오면 다시 보이고, 아직 실행하지 않은 메뉴 행동과 초점 이동은 버린다. 공급자가 없으면 창은 화면 이동에 반응하지 않는다. 아래의 겹친 창·`AlertDialog`·`ImageViewer` 변경은 공급자가 없어도 적용된다.

- 화면이 다른 대상으로 바뀐 닫기에는 `onOpenChange` detail에 `moved: true`가 붙는다. 소유자는 이 닫기를 거절하지 않는다.
- `Dialog`·`ImmersiveOverlay`의 닫힘 이유에 `programmatic`, `Sheet` `onDismissComplete`에 `left`를 더했다.
- 처리 중인 `AlertDialog`를 소유자가 닫으면 초점 복귀와 다시 열기가 빠지던 문제를 고쳤다. 공급자가 없어도 결과가 `cancelled`·`interrupted`로 온다(전에는 오지 않았다). 작업이 실패했거나 실행되지 않았다는 뜻은 아니다.
- 겹친 창은 안쪽이 퇴장까지 마친 뒤 바깥을 내린다(iOS·Android). 바깥 창을 닫으면 안쪽 창도 함께 닫힌다. 두 창을 함께 닫을 때 안쪽 확인 결과가 `left: true`로 오거나 안쪽 `Sheet`의 `onDismissComplete`가 오지 않던 문제를 고쳤다.
- 시트 안 `AlertDialog`가 처리 중일 때 화면을 떠나 시트가 내려가도 작업의 답이 소유자에게 온다. 전에는 돌아오면 같은 질문을 다시 물었다.
- 처리 중인 질문을 둔 채 화면의 대상이 바뀌면 `moved: true`로 닫기를 요청한다. 전에는 작업이 실패하면 새 대상에서 묻지 않은 확인창이 떴다.
- 열자마자 닫은 `Sheet`·`AlertDialog`가 화면에 남아 터치를 막던 문제를 고쳤다. 닫기 시작한 뒤에는 `onShow`를 부르지 않는다.
- `Menu`에서 고른 뒤 닫히는 동안 Android 뒤로 가기를 누르면 고른 행동이 사라지던 문제를 고쳤다.
- 처리 중 닫은 질문의 늦은 성공이 다음 질문을 닫지 않는다. Activity로 숨었다 돌아온 `AlertDialog`의 버튼이 듣지 않던 문제를 고쳤다.
- Web: 닫히는 중에 다시 연 `Sheet`가 닫히지 않던 문제, 거절된 `Dialog`·`SidePanel` 닫기의 사유가 다음 닫기에 남던 문제, 열린 `AlertDialog`의 `mode`가 바뀌면 초점이 원래 버튼으로 돌아가지 않던 문제를 고쳤다.
- 확인한 `AlertDialog`의 결과가 드물게 `cancelled`로 오던 문제를 고쳤다. 닫기를 거절했는지를 타이머가 아니라 커밋된 `open`으로 정한다. Web `AlertDialog`·`Sheet`도 같다. Web에서 확인 뒤 닫기를 거절하면 버튼이 계속 꺼져 있던 문제도 고쳤다.
- 확인이 실패한 뒤 다시 누르면 화면에 보이는 렌더의 `onConfirm`을 부른다(Native·Web). 전에는 창을 열 때의 것을 불렀다. 계약 세션에 `update(request)`를 더했다.
- `AlertDialog` `onResult`는 답한 순간의 렌더 콜백을 부르고, 두 번째 인자 `{ left?: true }`로 답한 뒤 화면을 떠났는지 알린다. 닫기를 받고 바로 언마운트해도 결과가 온다. StrictMode에서 열린 채 마운트되면 버튼이 듣지 않던 문제를 고쳤다.
- `ImageViewer`는 닫을 때 창을 내린 뒤 언마운트한다. 다음에 열면 전과 같이 `initialIndex`에서 시작한다.
