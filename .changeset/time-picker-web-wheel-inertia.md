---
"@hjmds/design-contracts": patch
"@hjmds/react": patch
---

Web TimePicker 휠이 도는 중에 프리셋을 누르면 뒤늦게 온 관성이 프리셋 값을 덮던 문제를 고쳤다. 이제 wheel 이벤트의 입력 시각 간격으로 옛 회전과 새 회전을 가른다. 옛 관성이 오는 동안 휠은 프리셋 줄에 머물고, 잠깐 쉰 뒤 굴리면 바로 먹는다.
