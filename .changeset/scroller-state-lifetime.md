---
"@hjmds/react-native": patch
---

스크롤을 내린 채 닫았다가 다시 연 Sheet가 화면을 돌리거나 키보드가 오를 때 맨 위 본문을 끝으로 보내거나 쓰던 입력칸을 가리지 않는다. ScreenLayout의 `scroll`이나 AuthScreenLayout의 `arrangement`를 바꿔 스크롤러가 새로 생겼을 때도 지난 위치로 계산하지 않는다. 닫히는 중에 다시 연 Sheet는 내려가 있던 본문을 당겨도 닫히지 않고 본문이 먼저 올라오며, 한 Sheet 안에서 목록이 바뀌면 새 목록의 맨 위에서 바로 당겨 닫을 수 있다. 비었다가 다시 채워진 ShortcutRail과 줄바꿈에서 가로 스크롤로 돌아온 선택 줄은 고른 항목을 보이는 곳으로 옮긴다. 공개 API는 그대로다.
