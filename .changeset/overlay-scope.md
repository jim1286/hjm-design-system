---
"@hjmds/design-contracts": minor
"@hjmds/react-native": minor
---

Native `OverlayScopeProvider`(`@hjmds/react-native/overlay-scope`)를 추가했다. 앱 루트에 한 번 두고 라우터의 라우트 context와 focus hook을 넘기면, 시트·메뉴·대화상자·사진 보기·상황별 메뉴·메시지 반응·`GestureSheet`를 연 화면이 가려지거나 다른 대상으로 바뀔 때 그 창이 함께 닫힌다(`programmatic`). 처리 중이거나 닫을 수 없는 창은 숨었다가 돌아오면 다시 보이고, 아직 실행하지 않은 메뉴 행동과 초점 이동은 버린다. iOS에서 겹친 창은 안쪽부터 내린다. 공급자가 없으면 창은 화면 이동에 반응하지 않는다. 아래의 `AlertDialog`·`ImageViewer` 변경은 공급자가 없어도 적용된다.

- 화면이 다른 대상으로 바뀐 닫기에는 `onOpenChange` detail에 `moved: true`가 붙는다. 소유자는 이 닫기를 거절하지 않는다.
- `Dialog`·`ImmersiveOverlay`의 닫힘 이유에 `programmatic`, `Sheet` `onDismissComplete`에 `left`를 더했다.
- 처리 중인 `AlertDialog`를 소유자가 닫으면 초점 복귀와 다시 열기가 빠지던 문제를 고쳤다. 공급자가 없어도 결과가 `cancelled`·`interrupted`로 온다(전에는 오지 않았다). 작업이 실패했거나 실행되지 않았다는 뜻은 아니다.
- `AlertDialog` `onResult`는 질문이 마지막으로 열려 있던 렌더의 콜백을 부르고, 두 번째 인자 `{ left?: true }`로 화면을 떠났는지 알린다. StrictMode에서 열린 채 마운트되면 버튼이 듣지 않던 문제를 고쳤다.
- `ImageViewer`는 닫을 때 창을 내린 뒤 언마운트한다. 다음에 열면 전과 같이 `initialIndex`에서 시작한다.
