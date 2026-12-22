# SpinWheel

- 단계: 컴포넌트
- 상태: 배포
- 지원: Native
- 적용: 미게시(2.9.0 이후)
- 검토일: 2026-12-22
- 근거: `src/spin-wheel.ts`, Native `src/spin-wheel.tsx`. 독립 계약 문서 없음(supplemental)
- 스토리북: 없음

## 언제 쓰나

사람이 적은 항목(벌칙·메뉴·차례)을 **돌림판**으로 뽑을 때 쓴다. 결과는 제품이 먼저 정해 `resultId`로 주고, 판은 그 칸이
바늘 아래에 오도록 돌다 멈춘다. 2026-12-22 Utilverse 부품 조사에서 "벌칙 돌림판"이 판 없이 글자만 바뀌는 화면으로 만들어졌다.

베타(개발 소스·미게시) API다. Web renderer는 아직 없다.

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 항목이 24개를 넘거나 하나뿐임, 판을 말하지 않은 뽑기 | [RevealText](reveal-text.md) |
| 비율을 견주는 원 그래프 | [PieChart](chart.md) |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `SpinWheel` | 돌림판. 베타 | 없음 | `@hjmds/react-native/spin-wheel` |
| `SpinWheelProps`·`SpinWheelItem` | 타입 | 없음 | 같은 경로 |
| `resolveSpinWheelSlices`·`resolveSpinWheelRest`·`resolveSpinWheelTarget` | 칸·멈출 각도 계산 | `@hjmds/design-contracts/components/spin-wheel` | 같은 경로 |

## 최소 사용 예

Web: 없음.

```tsx
// Native
import { SpinWheel } from "@hjmds/react-native/spin-wheel";

<SpinWheel label="벌칙 돌림판" items={items} resultId={draw?.id ?? null} spinKey={draw?.key ?? "none"} onSettle={showResult} />
```

## 배치

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 크기 | 자리 폭 그대로, 최대 340. 지름 = 폭 | `spin-wheel.ts` |
| 간격 | 없음 | 없음 |
| 순서·정렬 | 가운데. 항목은 바늘(12시)부터 시계 방향 | 없음 |
| 고정·스크롤 | 부모를 따른다. 결과 글자 자리는 처음부터 두어 멈출 때 판이 밀리지 않게 한다 | 없음 |
| 좁은 폭 | 줄어든 지름대로 칸 이름이 한 줄에서 말줄임된다 | 없음 |

## 꼭 지킬 것

- 결과 글자·진동·결과로 하는 버튼은 `onSettle`에서 보인다. 먼저 보이면 판이 돌기 전에 답을 말한다.
- 첫 `spinKey`는 돌지 않는다. 판은 처음부터 그려 두고 뽑을 때마다 새 key를 준다.
- 도는 동안 `items`를 바꾸지 않는다. 뽑힌 항목을 빼려면 다음에 돌릴 때 뺀다.
- 동작 줄이기와 앱을 떠날 때는 바로 멈추고 `onSettle`을 부른다.
