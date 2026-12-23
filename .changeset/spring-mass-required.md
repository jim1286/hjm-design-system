---
"@hjmds/design-contracts": patch
"@hjmds/react-native": patch
---

Native `SheetPanel`이 접히고 펴지는 스프링에 `mass`가 빠져 Reanimated 4의 기본값 4로 움직이던 것을 고쳤다. 하단 `Sheet`를 놓았을 때와 같은 `spring.sheet`를 쓴다. 더 빨리 출발하고 끝에서 부드럽게 멎으며, 넘치지 않는 것은 그대로다.

스프링 토큰이 `SpringConfig`(stiffness·damping·mass 모두 필수)를 지키는지 형으로 확인한다. 앱이 `withSpring`에 값을 직접 넣을 때의 주의를 모션 지침에 적었다.
