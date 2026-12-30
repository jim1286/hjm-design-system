# TouchPicker

- 단계: 컴포넌트
- 상태: 배포
- 지원: Native
- 적용: 미게시(2.10.3 이후)
- 검토일: 2026-12-30
- 근거: `src/touch-picker.ts`, Native `src/touch-picker.tsx`·`internal/owned-touches.tsx`. 독립 계약 문서 없음(supplemental)
- 스토리북: `배포/컴포넌트/입력/손가락으로 뽑기`(Native)

## 언제 쓰나

한 기기에 모인 사람들이 **손가락을 하나씩 올려** 한 명을 뽑거나 팀을 나눌 때 쓴다. 손가락마다 번호가 붙은 고리가 따라다니고,
사람 수가 잠깐(기본 1.5초) 그대로면 뽑는다.

베타(개발 소스·미게시) API다. Web renderer는 아직 없다.

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 이름 목록에서 뽑기, 떨어져 있는 사람들 | [SpinWheel](spin-wheel.md) |
| 한 손가락으로 판을 밀거나 칸을 따라 끌기 | [SwipeArea](swipe-area.md) · [CellTrace](cell-trace.md) |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `TouchPicker` | 여러 손가락을 받는 뽑기 판. 베타 | 없음 | `@hjmds/react-native/touch-picker` |
| `TouchPickerProps`·`TouchPickerMode`·`TouchPickerResult` | 타입 | 없음 | 같은 경로 |
| `pickTouchPickerResult` | 번호 목록에서 뽑기. 판을 쓰지 않는 다른 길에도 쓴다 | `@hjmds/design-contracts/components/touch-picker` | 같은 경로 |
| `touchPickerRecipe` | 고리 크기·기다리는 시간·손가락 수 | 같은 경로 | 같은 경로 |

## 최소 사용 예

Web: 없음.

```tsx
// Native
import { TouchPicker } from "@hjmds/react-native/touch-picker";

<TouchPicker label={t("picker.pad")} onFingersChange={() => tapHaptic()} onPick={(result) => { successHaptic(); setResult(result); }}>
  <Text>{t("picker.putFingers")}</Text>
</TouchPicker>
<Button tone="secondary" onPress={openNamePicker}>{t("picker.byName")}</Button>
```

## 축과 기본값

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `label` | string | 필수 | 판의 접근성 이름 |
| `mode` | `one` · `teams` | `one` | 한 명 뽑기 · 모두를 팀으로 나누기 |
| `teams` | 2~5 | 2 | `mode="teams"`의 팀 수. 팀마다 한 명은 되어야 뽑는다. 범위 밖은 RangeError다 |
| `settleMs` | 0 초과 | 1500 | 사람 수가 바뀌지 않아야 하는 시간(ms) |
| `random` | `() => number` | `Math.random` | 0 이상 1 미만. 테스트에서 정해진 값을 넣는다 |
| `onPick` | `(result: TouchPickerResult) => void` | 필수 | 한 판에 한 번. `{ mode: "one", picked: [3] }` 또는 `{ mode: "teams", teams: [[1, 4], [2, 3]] }` |
| `onFingersChange` | `(numbers: readonly number[]) => void` | 없음 | 뽑기 전에 손가락이 늘거나 줄 때, 그리고 판이 처음으로 돌아갈 때 |
| `children` | ReactNode | 없음 | 손가락이 없을 때 가운데에 보이는 안내 |
| `disabled` | boolean | `false` | 판을 막는다. 켜면 올라가 있던 손가락도 모두 놓는다 |

## 배치

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 크기 | 폭은 부모를 채우고 높이는 320 이상. `layoutStyle={{ flex: 1 }}`로 화면을 채운다. 크게 둘수록 좋다 | `touchPickerRecipe.pad` |
| 간격 | 고리 지름은 104, 뽑힌 고리는 132. 번호는 고리 위로 4 떨어진다 | `touchPickerRecipe.rings`, `badge` |
| 순서·정렬 | 번호는 손에 가리지 않게 고리 위에 두고, 판 위쪽 끝에서는 고리 아래로 옮긴다 | `touch-picker.tsx` |
| 고정·스크롤 | 판 위에서는 화면이 스크롤되지 않는다. 결과·버튼은 판 밖에 둔다 | `internal/owned-touches.tsx` |
| 좁은 폭 | 고리는 판 가장자리에서 잘리고 번호는 좌우 끝에서 판 안에 머문다 | 없음 |

## 꼭 지킬 것

- **손가락을 올릴 수 없는 사람을 위한 다른 길을 제품이 함께 둔다.** 이름이나 사람 수로 뽑는 버튼이 그것이다. 화면 읽기가 켜져 있으면 손가락이 판에 닿지 않는다.
- 진동은 이 부품이 하지 않는다. `onFingersChange`와 `onPick`에서 제품이 울린다.
- 결과를 판 밖의 글로도 보인다. 손가락을 모두 떼면 고리가 사라진다.
- 사람 수를 다섯보다 많이 권하지 않는다. iPhone은 한 번에 손가락 다섯 개까지만 알린다.
- 돈이나 상품이 걸린 추첨의 근거로 쓰지 않는다. 기본 난수는 `Math.random`이다.

## 플랫폼 차이

| 항목 | Web | Native |
| --- | --- | --- |
| 지원 | 아직 없음 | `@hjmds/react-native/touch-picker` |
| 손가락 수 | — | 부품은 10개까지. iPhone은 5개, iPad와 Android는 기기를 따른다 |
| 동작 줄이기 | — | 기다리는 동안 고리가 커지지 않고 뽑힌 고리도 튀지 않는다. 두께와 번호는 같다 |

## 함정

- 손을 떼거나 시스템이 손가락을 가져가면 그 번호는 비고, 다음에 올린 손가락이 가장 낮은 빈 번호를 받는다. 기다리는 시간은 처음부터 다시 센다.
- 뽑힌 뒤에는 그 판의 손가락이 모두 떨어질 때까지 결과가 남는다. 그동안 새로 올린 손가락은 고리가 없다가 다음 판에 바로 들어간다.
- 색은 팀이나 번호의 구분을 돕기만 한다. 뽑힌 고리는 크고 두꺼우며, 팀은 번호 앞의 글자(A·B)로 읽는다.
- 기기에서 확인하지 않은 것: 스크롤되는 화면과 Sheet 안에서 손가락을 빼앗기지 않는지, 세 손가락 이상의 시스템 동작(iOS 편집 제스처 등)과 겹치는지, 다섯 손가락에서의 속도.

## 근거

- 2026-12-30 유틸버스 부품: "다 같이 손가락 올리고 한 명 뽑기"를 만들 부품이 없었다. 있던 손동작 부품은 모두 한 손가락용이다.
- Pan이 아닌 Manual 제스처: iOS의 Pan은 손가락이 늘 때마다 필요한 손가락 수를 바꾸고, 가만히 있는 손가락으로는 시작하지 않는다(react-native-gesture-handler 3.3.0 소스).
- 번호가 가장 낮은 빈 자리인 까닭: 한 명이 손을 떼도 다른 사람의 번호가 바뀌지 않는다.
