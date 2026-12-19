---
"@hjmds/design-contracts": patch
---

`snapToStep`(NumberField·Slider·Splitter 공통)이 가장 가까운 격자 값을 정확한 십진 정수로 센다(2026-12-19 Utilverse QA 31회차). 부동소수 나눗셈 `6.85 / 0.1`이 68.49999…라 step 0.1 칸에 적은 6.85가 6.8로 저장됐고, 같은 칸의 2.35는 2.4가 됐다. 이제 값·`min`·`step` 중 가장 긴 소수 자릿수에서 BigInt로 세고, 딱 가운데는 0에서 먼 쪽으로 간다(6.85 → 6.9, −6.85 → −6.9, 1.005 → 1.01).
