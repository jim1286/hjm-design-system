---
"@hjmds/design-contracts": patch
"@hjmds/react-native": minor
"@hjmds/react": minor
---

`Progress`의 값이 바뀌면 막대·고리·`segments`가 튀지 않고 지금 자리에서 새 값까지 `motion.normal` 200ms·`easing.standard`로 이어진다(Native·Web 기본 동작, 새 prop 없음). 첫 표시와 불확정에서 처음 알게 된 값은 바로 그리고, 동작 줄이기에서는 바로 바뀐다. `ScrollProgress`는 스크롤을 그대로 따라가도록 움직임에서 뺐다. Web의 `--hjm-progress-sweep`는 등록된 속성(`@property`)이 됐고 불확정에서는 `none`이다.
