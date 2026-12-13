# RevealText

- 단계: 컴포넌트
- 상태: 배포
- 지원: Native
- 적용: 미게시(2.9.0 이후)
- 검토일: 2026-12-13
- 근거: `src/content-transition.ts`(`revealTextMotion`, `resolveRevealIntervals`, `resolveRevealFrames`), Native `src/content-transition.tsx`. 독립 계약 문서 없음(supplemental)
- 스토리북: 없음

## 언제 쓰나

**뽑기·추첨 결과**(점심 메뉴, 팀 나누기, 오늘의 질문)를 보일 때 후보 글자가 잠깐 깜빡이며 느려지다 결과에서 멈추게 한다.
2026-12-13 Utilverse 17차 QA에서 뽑은 결과가 바로 나타나 "뽑았다"는 순간이 없었다. 사용자가 뽑을 때만 다시 돈다(`revealKey`).

베타(개발 소스·미게시) API다. Web renderer는 아직 없다(D4).

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 값이 바뀌었을 뿐 뽑은 것이 아님(필터·탭·저장 결과) | [TextTransition](text-transition.md) |
| 초마다·연타로 바뀌는 값(타이머·입력 중 결과) | 전환 없이 글자만 바꾼다([모션 빈도 규칙](../tokens/motion.md)) |
| 목표 달성 같은 드문 축하 | Celebration |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `RevealText` | 뽑기 결과 공개 전환. 베타 | 없음 | `@hjmds/react-native/content-transition` |
| `RevealTextProps` | 타입 | 없음 | 같은 경로 |
| `revealTextMotion`·`resolveRevealIntervals`·`resolveRevealFrames` | 시간표·프레임 계산 | `@hjmds/design-contracts/content-transition` | 같은 경로 |

## 최소 사용 예

Web: 없음.

```tsx
// Native
import { RevealText } from "@hjmds/react-native/content-transition";
<RevealText value={picked} candidates={shuffled(menus)} revealKey={String(drawCount)} variant="titleLarge" align="center"
  onSettle={() => haptics.success()} />
<Button onPress={draw}>{t("draw")}</Button>
```

## 축과 기본값

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `value` | string | 필수 | 결과. 처음부터 접근성 이름이다 |
| `candidates` | string[] | 필수 | 깜빡일 후보. 순서대로 돈다(섞으려면 제품이 섞어 준다). `value`와 같은 글자는 건너뛴다. 빈 글자는 오류 |
| `revealKey` | string | 필수 | 바뀌면 다시 공개한다(뽑을 때마다 새 값) |
| `revealOnMount` | boolean | `false` | 처음 key에서도 공개한다 |
| `motion` | `"system"` · `"none"` | `"system"` | `none`이면 바로 결과 |
| `variant` | Text variant | Text 기본 | 깜빡임과 결과의 글자 |
| `align` | `"start"` · `"center"` | `"start"` | 결과를 가운데 둘 때 `center` |
| `onSettle` | `() => void` | 없음 | 결과가 놓일 때 한 번(움직이지 않으면 바로) |

## 배치

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 크기 | 모든 후보와 결과 중 가장 넓은 글자 폭. 높이 0의 숨은 사본으로 폭을 잡아 깜빡이는 동안 줄바꿈·밀림이 없다 | `content-transition.tsx` |
| 간격 | 없음 | 없음 |
| 순서·정렬 | `align`. 기본은 읽는 방향 | 없음 |
| 고정·스크롤 | 부모를 따른다 | 없음 |
| 좁은 폭 | 글자가 줄바꿈된다 | 없음 |

## 꼭 지킬 것

- 깜빡임 간격은 `stagger.step` 40ms에서 `motion.fast` 120ms로 이차 곡선으로 늘어난다(8프레임, 약 0.6초). 결과는 크기 0.96 → 1(`contentTransitionMotion.scale`)로 `motion.fast` · `easing.enter` 동안 놓인다.
- 같은 글자가 연달아 나오지 않고 마지막 깜빡임은 결과와 다르다(놓이는 순간이 보인다). 다른 후보가 없으면 깜빡이지 않는다.
- 접근성: 깜빡임은 숨기고 이름은 처음부터 `value`다. 결과를 소리로 알리는 것은 제품 몫이다(TextTransition과 같다).
- 동작 줄이기·`motion="none"`·앱 비활성: 바로 결과. 공개 중 앱이 비활성이 되면 결과로 끝낸다.
- 사용자가 뽑을 때만 key를 바꾼다. 화면 진입·새로고침마다 돌리지 않는다(빈도 규칙의 "가끔").

## 플랫폼 차이

| 항목 | Web | Native |
| --- | --- | --- |
| 지원 | 아직 없음(D4). 같은 계약 함수로 만들 수 있다 | `@hjmds/react-native/content-transition` |

## 근거

- 2026-12-13 Utilverse 17차 QA "HJM 필요": 뽑기 결과가 바로 나타나 결과를 뽑았다는 순간이 없었다. 미니앱마다 타이머로 깜빡임을 따로 만들지 않도록 content-transition 계열에 두었다.
