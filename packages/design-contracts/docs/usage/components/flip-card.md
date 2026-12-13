# FlipCard

- 단계: 컴포넌트
- 상태: 배포
- 지원: Native
- 적용: 미게시(2.8.2 이후)
- 검토일: 2026-12-08
- 근거: `src/flip-card.ts`(`flipCardRecipe`·`resolveFlipCardAngle`·`resolveFlipCardFaceFrame`·`validateFlipCard`), Native `src/flip-card.tsx`
- 스토리북: 없음

## 언제 쓰나

카드 전체를 눌러 **다른 면을 보는** 암기·퀴즈 카드에 쓴다(문제 ↔ 답). 카드가 세로축(기본) 또는 가로축으로 돌아 뒷면이 나온다.
두 면은 함께 마운트되어 면 안의 상태가 유지되고, 안 보이는 면은 터치와 낭독에서 빠진다.

베타(개발 소스·미게시) API다. 독립 하위 경로로만 내보내며 root에는 없다. Web renderer는 아직 없다(D4).

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 요약과 긴 상세를 버튼으로 오가는 정보 카드 | [앞면과 상세 정보 전환](../compositions/stea-flip-card.md) |
| 같은 자리의 내용이 상태에 따라 바뀜 | [ContentTransition](content-transition.md) |
| 펼쳐서 더 보기 | [Collapsible](collapsible.md) |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `FlipCard` | 두 면 카드. 베타 | 없음 | `@hjmds/react-native/flip-card` |
| `FlipCardProps`·`FlipCardFace`·`FlipCardAxis`·`FlipCardSizing` | 타입 | 없음 | 같은 경로 |
| `flipCardRecipe`·`resolveFlipCardAngle`·`resolveFlipCardFaceFrame`·`validateFlipCard` | 원근·스프링·면 전환 각도·검증 | 없음 | `@hjmds/design-contracts/components/flip-card` |

## 최소 사용 예

Web: 없음.

```tsx
// Native
import { FlipCard } from "@hjmds/react-native/flip-card";
import { Text } from "@hjmds/react-native/primitives";
const [face, setFace] = useState<"front" | "back">("front");
<FlipCard
  face={face}
  onFaceChange={setFace}
  label={t("quiz.card", { index: 3, count: 20 })}
  faceLabels={{ front: t("quiz.question"), back: t("quiz.answer") }}
  flipHint={t("quiz.flipHint")}
  front={<Text variant="title">{card.question}</Text>}
  back={<Text variant="title">{card.answer}</Text>}
/>
```

## 축과 기본값

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `face` | `"front"` · `"back"` | 필수 | 제품이 가진 상태(controlled) |
| `onFaceChange` | `(face: "front" \| "back") => void` | 필수 | 눌렀을 때 반대 면으로 |
| `front`·`back` | ReactNode | 필수 | 각 면의 내용. 문구는 제품이 준다 |
| `label` | string | 필수 | 카드 이름 |
| `faceLabels` | `{ front: string; back: string }` | 필수 | 지금 면의 이름. 접근성 값이자 바뀔 때 알리는 말 |
| `flipHint` | string | `pressToFlip`이면 필수 | 접근성 힌트 |
| `pressToFlip` | boolean | `true` | 카드 전체가 누름 대상. 면 안에 버튼·입력이 있으면 `false`로 두고 밖의 버튼이 `face`를 바꾼다 |
| `axis` | `"horizontal"` · `"vertical"` | `"horizontal"` | `rotateY` 또는 `rotateX` |
| `sizing` | `"tallest"` · `"ratio"` | `"tallest"` | 두 면 중 높은 쪽에 맞춤 또는 `aspectRatio` 고정 |
| `aspectRatio` | `AspectRatioValue` | `sizing="ratio"`면 필수 | 폭 ÷ 높이 |
| `tone` | `SurfaceTone` | `cardRecipe.defaults.tone`(`raised`) | 두 면의 Surface tone. 그림자는 그리지 않는다 |
| `disabled`·`active` | boolean | `false`·`true` | `active={false}`(화면이 초점을 잃음)면 누름을 받지 않고 도는 중인 카드를 끝 각도로 둔다 |

## 배치

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 크기 | 자리 폭을 채운다. 높이는 높은 면(`tallest`) 또는 `aspectRatio`. 면 안쪽 여백 `spacing.md` 16, 반경 `radius.lg` 16 | `flipCardRecipe.face`, Surface |
| 간격 | 카드 바깥 간격은 화면 Stack이 준다 | 없음 |
| 순서·정렬 | 앞면이 먼저. 면 안 내용은 읽는 방향을 따른다 | `flip-card.tsx` |
| 고정·스크롤 | 본문과 함께 스크롤된다 | 없음 |
| 좁은 폭 | 면 내용이 줄바꿈되고 두 면 모두 높은 쪽 높이를 쓴다. 뒤집어도 아래 내용이 움직이지 않는다 | `sizing="tallest"` |

## 꼭 지킬 것

- 모션: 각도 값 하나를 `spring.responsive`(넘침 없음)로 몬다. 앞면 0→180°, 뒷면 180→360°, 90°에서 투명도로 면을 바꾼다. 원근 `flipCardRecipe.perspective` 1000. 도는 중에 다시 누르면 지금 각도에서 반대로 간다.
- 동작 줄이기: 회전 없이 `motion.fast` 120 투명도 교체.
- 눌림은 상태 층(`stateLayer.pressed`)만 보인다. 크기를 바꾸지 않는다.
- 면은 테두리 있는 평면이다. 그림자(elevation)를 주지 않는다(회전 중 찌그러진다).
- 면 안에 자체 버튼을 두려면 `pressToFlip={false}`로 둔다. 누르는 카드 안의 버튼은 카드 누름과 겹친다.

## 플랫폼 차이

| 항목 | Web | Native |
| --- | --- | --- |
| 지원 | 아직 없음(D4) | `@hjmds/react-native/flip-card` |
| 면 변경 알림 | — | iOS `announceForAccessibility(faceLabels[face])`, Android는 `accessibilityValue` 변화를 읽는다 |

## 함정

- `backfaceVisibility`에 기대지 않는다. Android 동작을 확인하지 않아 투명도 전환으로 뒷면 거울상을 감춘다.
- `sizing="tallest"`는 두 면을 한 줄(row)에 겹쳐(`marginLeft: "-100%"`) 높은 쪽으로 늘린다. 이 겹침의 기기 그림은 아직 시뮬레이터에서 확인하지 않았다.

## 근거

- FlipCard 추가와 3D 회전 허용: 2026-12-08 HJM 확장 설계 §1-3, D2 결정. 구성 지침이 "3D로 뒤집지 않는다"고 한 이유(줄이기·안 보이는 면)를 컴포넌트 안에서 해결했다.
