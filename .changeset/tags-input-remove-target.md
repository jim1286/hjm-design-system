---
"@hjmds/design-contracts": minor
"@hjmds/react": patch
"@hjmds/react-native": patch
---

`TagsInput`의 삭제 터치 영역이 태그 글자와 옆 칩까지 덮어, 글자를 눌러도 태그가 지워지던 문제를 고쳤다. 영역은 44를 지키면서 칩 둘레의 빈틈까지만 넓힌다(`tagsInputRecipe.remove.outset`). 중복으로 거절된 초안은 입력칸에서 비운다(`clearsTagsInputDraft`). 남아 있으면 다음 태그 앞에 붙었다. 개수·규칙 거절은 전처럼 초안을 남긴다. 틀 안쪽 여백은 다른 입력칸과 같은 16이고, 첫 태그가 붙어도 틀 높이가 변하지 않는다. 안내 글도 다른 입력칸과 같은 보조 글자색이다.
