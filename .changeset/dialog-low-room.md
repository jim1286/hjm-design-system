---
"@hjmds/design-contracts": patch
"@hjmds/react-native": patch
---

Native Dialog와 AlertDialog에 남은 높이가 작을 때(iPhone 가로에서 키보드가 오른 경우) 본문이 0으로 눌려 쓰고 있던 입력칸이 사라지던 것을 고쳤다. 본문에 라벨 있는 입력칸 하나만큼도 남지 않으면 제목·본문·버튼을 묶어 카드 전체가 스크롤하고, 포커스한 입력칸은 보이는 곳으로 스크롤한다. 높이가 충분하면 제목과 버튼은 지금처럼 고정된다. 공개 API는 그대로다.
