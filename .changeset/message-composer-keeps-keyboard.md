---
"@hjmds/react-native": patch
---

Native `MessageComposer`가 보내는 중(`pending`)에 키보드를 내리던 것을 고쳤다. 초점과 키보드를 유지하고, 그동안 친 글자는 보낸 글에 섞이지 않게 되돌린다. 입력창을 흐리게 하지도 않는다. Web은 전부터 같다.
