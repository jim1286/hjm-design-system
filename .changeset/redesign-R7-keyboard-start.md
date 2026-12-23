---
"@hjmds/design-contracts": patch
"@hjmds/react-native": patch
---

iOS에서 키보드가 올라오는 동안 하단 입력칸·버튼이 키보드 뒤로 가리던 것을 고쳤다. ScreenLayout, ChatScreen, AuthScreenLayout, Sheet, Dialog, AlertDialog의 올라가는 움직임이 다시 그리기를 기다리지 않고 키보드 이벤트에서 바로 시작하고, 늦게 시작한 움직임은 키보드가 이미 간 자리부터 곡선을 잇는다. 키보드와 창 크기가 한 번에 바뀌어도(iPad 회전, Android 창 줄이기) 최종 자리는 새 창 크기로 정한다. 공개 API와 최종 자리는 그대로다.
