---
"@hjmds/react-native": patch
---

스크롤을 내린 채 닫았다가 다시 연 Sheet가 화면을 돌리거나 키보드가 오를 때 맨 위 본문을 끝으로 보내거나 쓰던 입력칸을 가리지 않는다. ScreenLayout의 `scroll`이나 AuthScreenLayout의 `arrangement`를 바꿔 스크롤러가 새로 생겼을 때도 지난 위치로 계산하지 않는다. 닫히는 중에 다시 연 Sheet는 내려가 있던 본문을 당겨도 닫히지 않고 본문이 먼저 올라오며, 한 Sheet 안에서 목록이 바뀌면 새 목록의 맨 위에서 바로 당겨 닫을 수 있다. 한 Sheet에 함께 놓인 목록은 저마다 자기 위치로 판단하고 자기 `onScroll`만 부르며, 다른 목록이 아직 흐르고 있어도 손가락이 당긴 목록으로 Sheet를 닫을 수 있다. React Activity로 숨겼다 다시 보인 목록은 위치와 `onScroll`을 잃지 않는다. 비었다가 다시 채워진 ShortcutRail과 줄바꿈에서 가로 스크롤로 돌아온 선택 줄은 고른 항목을 보이는 곳으로 옮긴다. Activity로 숨긴 ToastRegion은 알림을 끊지 않고 시간을 멈춘 채 갖고 있다가 다시 보인다. 숨은 동안의 `publish`와 `dismiss`는 제품이 넘긴 목록에서 이어지고, 사라지던 중에 숨은 알림은 원래 이유로 끝난다. 다시 보인 ScreenLayout은 머리의 자리를 위쪽 ToastRegion에 다시 알려 알림이 머리를 덮지 않는다. 숨는 순간 끊긴 타이머 때문에 Combobox 입력칸이 포커스를 받지 못하거나 DrawingEditor의 굵기 미리보기가 남아 있던 것도 고쳤다. 공개 API는 그대로다.
