---
"@hjmds/design-contracts": minor
"@hjmds/react-native": minor
---

`SwipeDeck`(`@hjmds/react-native/swipe-deck`, 베타, root 아님)를 추가했다. 맨 위 카드를 좌우(선택적으로 위)로 밀어 고르는 카드 더미로, 같은 일을 하는 `IconButton` 줄과 방향별 접근성 행동을 함께 둔다. controlled다: 제품이 `onCommit`에서 항목을 빼고, 날아간 뒤에도 맨 위에 남은 카드(거절)는 제자리로 돌아온다. 그리는 카드는 세 장 이하, 동작 줄이기에서는 밀기를 끄고 버튼만 남긴다. 판정은 계약 `@hjmds/design-contracts/components/swipe-deck`의 `"worklet"` 순수 함수(`lockSwipeDeckAxis`·`resolveSwipeDeckRelease`·`swipeDeckHint` 등)가 UI 스레드에서 한다. Gesture Handler·Reanimated·Worklets가 필요하다(선택 peer, `./sheet-panel`과 같은 경계).
