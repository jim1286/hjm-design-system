---
"@hjmds/design-contracts": minor
"@hjmds/react-native": minor
---

`FlipCard`(`@hjmds/react-native/flip-card`, 베타, root 아님)를 추가했다. 카드 전체를 눌러 다른 면을 보는 두 면 카드다(controlled `face`·`onFaceChange`). 각도 값 하나를 `spring.responsive`로 몰아 앞면 0→180°, 뒷면 180→360°로 돌리고 90°에서 투명도로 면을 바꾼다(`backfaceVisibility`에 기대지 않는다). 동작 줄이기에서는 회전 없이 `motion.fast` 투명도 교체다. 두 면을 함께 마운트하고 안 보이는 면은 터치와 낭독에서 뺀다. `pressToFlip={false}`면 루트는 묶음일 뿐이다. 계약은 `@hjmds/design-contracts/components/flip-card`. 구성 지침 "앞면과 상세 정보 전환"은 버튼으로 오가는 정보 카드로 역할을 좁혔다.
