---
"@hjmds/design-contracts": patch
"@hjmds/react": patch
"@hjmds/react-native": patch
---

Web `LoadMore`의 더 보기·다시 시도는 `loading`·`error`를 거쳐 같은 자리로 돌아오면 여러 번 실패해도 다시 요청한다. 성공한 뒤 다음 커서를 반영하기 전에 또 누르면 같은 페이지를 다시 요청하지 않는다. Native `ScreenLayout`은 빈·오류·제한 상태에서 당겨 새로고침할 때도 `loadingIndicator`를 보이고, 자리표시가 남아 있는 동안에는 겹쳐 그리지 않는다. Native `CircularPhotoCropper`는 끌기와 두 손가락 확대가 겹쳐도 사진의 위치와 배율이 이어진다. Native `SwipeActions`는 처리 중 행이 사라져도 실패를 `onError`로 알린다. `MessageComposer`는 `lengthFeedback`이 없어도 `maxLength`를 넘기는 이모지 칸과 보내기를 막는다.
