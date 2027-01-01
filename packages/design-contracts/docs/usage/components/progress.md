# Progress

- 단계: 컴포넌트
- 상태: 배포
- 지원: Web · Native
- 적용: 1.12.1
- 검토일: 2026-12-22
- 근거: [Progress](../../progress.md), [Scroll progress](../../scroll-progress.md), `src/progress-recipe.ts`(`progressRecipe`)
- 스토리북: `배포/컴포넌트/상태와 알림/진행 표시`, `배포/컴포넌트/상태와 알림/읽기 진행 표시`

## 언제 쓰나

작업이 얼마나 진행됐는지 보여 줄 때 쓴다. 업로드·내보내기 진행, 목표 대비 달성률,
온보딩 단계 비율이 여기에 속한다. 진행량을 모르면 `value`를 생략해 불확정 진행으로 표시한다.
읽는 위치는 스크롤 막대가 알린다. 따로 막대를 그리지 않는다.

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 진행량 없이 “기다리는 중”만 표시 | [Spinner](spinner.md) |
| 버튼 안의 처리 중 상태 | [Button](button.md)의 `loading` |
| 파일 하나의 업로드 상태·재시도 | [UploadItem](upload-item.md) |
| 단계 이름이 있는 흐름 | [Steps](steps.md) |
| 사용자가 값을 조절 | [Slider](slider.md) |
| 여러 줄이 한 눈금을 나눠 쓰는 최저~최고 | [RangeBar](range-bar.md) |
| 수치 강조 | [Statistic](statistic.md) |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `Progress` | 기본 | `@hjmds/react`, `/feedback` | `@hjmds/react-native`, `/feedback` |
| `ScrollProgress` | 지원 중단 예정(스크롤 위치 막대). 새로 쓰지 않는다 | `/scroll-progress` | `/scroll-progress` |
| `useScrollMetrics` | 보조(Web 스크롤 host 측정 hook) | `/scroll-progress` | — |

## 최소 사용 예

```tsx
// Web
import { Progress } from "@hjmds/react/feedback";

<Progress label={t("upload.progress")} value={64} />
```

```tsx
// Native
import { Progress } from "@hjmds/react-native/feedback";

<Progress label={t("upload.progress")} value={64} />
```

```tsx
// Web
// ScrollProgress — 실제 세로 스크롤 요소를 callback ref로 넘긴다
import { useState } from "react";
import { ScrollProgress, useScrollMetrics } from "@hjmds/react/scroll-progress";

const [host, setHost] = useState<HTMLElement | null>(null);
const metrics = useScrollMetrics(host);
<>
  <ScrollProgress label={t("article.readProgress")} metrics={metrics} size="small" />
  <div ref={setHost} style={{ overflowY: "auto" }}>{article}</div>
</>
```

Native `ScrollProgress`는 제품 ScrollView의 `onScroll`(contentOffset.y)·`onContentSizeChange`(height)·`onLayout`(height)로
`metrics={{ offset, contentSize, viewportSize }}`를 만들어 넘긴다. 기존 콜백과 제스처는 그대로 둔다.

## 축과 기본값

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `label` | Web `ReactNode` · Native `string` | — | `label` 또는 이름 prop(Web `aria-label`, Native `accessibilityLabel`) 중 하나가 필수. 이름 prop만 주면 문구 줄(label·값)을 그리지 않는다 |
| `max` | 양수 | `100` | 두 renderer 동일. 0–1 비율이면 `max={1}`을 함께 준다 |
| `value` | `0`~`max` | — | 생략하면 불확정 진행 |
| `size` | `small` · `medium` · `large` | `medium` | 두께 4 · 10 · 14, circular 지름 24 · 40 · 64 |
| `tone` | `brand` · `success` · `warning` · `danger` | `brand` | — |
| `segments` | 2 이상 정수 | 없음 | 미게시. determinate linear만 지원. 같은 수량을 같은 폭의 칸으로 나눈다. `max={5} segments={5} value={2.5}`는 두 칸과 셋째 칸 절반이다. 불확정·circular와 함께 쓰면 오류 |
| `shape` | `linear` · `circular` | `linear` | `circular`일 때만 `children`(링 안 내용)을 그린다 |
| `showValue` | `boolean` | `true` | 미게시. 라벨에 수량이 이미 있으면 false로 보이는 보조 값만 숨긴다. progress의 접근성 값·비율·label은 유지한다 |
| `valueText` | 지역화 문구 | 백분율 문구 | 단위가 다른 문구가 필요하면 지역화해 넘긴다 |
| `layoutStyle` | 배치 전용 style 객체 | — | 바깥 여백·폭만 |
| `metrics`(ScrollProgress) | `{ offset: number; contentSize: number; viewportSize: number }` | 필수 | 타입 `ScrollMetrics`(`@hjmds/design-contracts/scroll-progress`). `viewportSize` 0이면 0%, 내용이 화면보다 짧으면 100% |
| `useScrollMetrics`(Web) | `(host: HTMLElement \| null) => ScrollMetrics` | — | host의 스크롤·크기·자식 변화를 rAF로 모아 잰다 |

## 배치

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 크기 | 두께(linear) `small` 4 · `medium` 10 · `large` 14, 바탕과 채움 모두 둥근 끝(`radius.full`). 0보다 큰 값은 적어도 두께만 한 동그라미로 그리고 0은 아무것도 그리지 않는다. 폭은 부모를 채운다. circular 지름 `small` 24 · `medium` 40 · `large` 64, 획 3 · 4 · 6 | `progressRecipe.sizes`·`circular`, `.hjm-progress__native` |
| 색 | 채움은 tone 색, 바탕은 같은 뜻의 옅은 상태 면이다(`brand`는 브랜드 옅은 면). circular와 Native `TimerDisplay` 링도 같은 바탕을 쓴다. 2027-01-01: 회색 바탕과 작은 값이 미완성으로 보여 두께·색·값 글자를 함께 바꿨다 | `progressRecipe.tones`·`trackSurfaces` |
| 값 글자 | 숫자·비율(`64%`, `50 / 200`)은 `titleLarge` 20·굵기 600, 단위나 말이 섞인 `valueText`(`3 MB / 10 MB`)는 `caption`. `size="small"`·`UploadItem`·`ScrollProgress`는 숫자도 `caption`이다. 숫자 폭은 고정이고, 큰 값도 줄 높이를 늘리지 않는다 | `progressRecipe.value` |
| 간격 | 문구 줄(label·값)과 막대 사이 `spacing.xs` 8. label과 값 문구 사이 `spacing.md` 16(두 플랫폼). 여러 개를 쌓을 때 간격은 감싸는 [Stack](stack.md)이 준다 | `.hjm-progress`, `.hjm-progress__copy`, Native `gap: spacing.xs` |
| 순서·정렬 | label은 시작 쪽, 값 문구는 끝 쪽, 둘 다 막대 **위** 한 줄에서 글자 밑선을 맞춘다. circular도 문구 줄을 링 위에 두고 링은 시작 쪽에 붙는다(두 플랫폼) | `.hjm-progress[data-shape="circular"]`, Native `Progress` |
| 고정·스크롤 | 고정되지 않는다. 카드·목록 행 본문 아래에 둔다. 스크롤 위치는 따로 그리지 않는다 | — |
| 좁은 폭·큰 글자 | 긴 label은 값 옆에서 줄을 바꾸고 짧은 값은 줄어들지 않는다(Native의 긴 값 문구는 줄 폭의 70%까지). label은 짧은 i18n 문구로 둔다 | Native `Progress` |

```text
linear                               circular (Web)          circular (Native)
업로드 중               64%          업로드 중 64%  ◯         업로드 중   64%
   └─ gap spacing.xs 8                                       ◯
████████████░░░░░░░  ← 10 (medium)
```

## 값이 바뀔 때의 움직임(미게시)

2026-12-22 유틸버스 모션 조사에서 값이 바뀌는 순간 막대·고리가 튀는 것을 확인해 두 renderer의 기본 동작으로 넣었다. 켜고 끄는 prop은 없다.

- 바뀐 값은 지금 그려진 자리에서 새 값까지 `motion.normal` 200ms·`easing.standard`로 이어진다. 움직이는 중에 값이 또 바뀌면 그 자리에서 이어 간다.
- 첫 표시와 불확정에서 처음 알게 된 값은 0부터 차오르지 않고 바로 그린다. 불확정으로 돌아갈 때도 바로 바뀐다.
- `segments`는 끝선 하나가 칸을 차례로 지난다.
- 동작 줄이기에서는 바로 바뀐다. 보이는 값 문구와 접근성 값은 언제나 새 값이다.
- `ScrollProgress`는 스크롤을 그대로 따라가므로 움직임을 더하지 않는다.
- Web linear의 전환은 Chromium·WebKit의 `::-webkit-progress-value`에만 걸린다. Firefox의 `::-moz-progress-bar`는 폭 전환을 받지 않아 바로 바뀐다.

## 꼭 지킬 것

- `value`와 `max`는 같은 단위로 넘긴다. `value={0.64}`만 넘기면 0.64%다([단위 표](../../progress.md)).
  `max ≤ 0`과 숫자가 아닌 값은 던진다. 목표를 넘긴 `value`(10 중 12)는 막대를 끝까지 채우고 글자는 `120%`로 둔다.
- 이름은 지역화한 `label`로 준다. 같은 문구를 옆 컴포넌트(예: TargetSummary의 Statistic)가 이미 보이면 보이는 label 없이 Web `aria-label`, Native `accessibilityLabel`만 준다(`ScrollProgress`는 `label` 필수).
- 색은 `tone`, 두께는 `size`로만 바꾸고 배치는 `layoutStyle`로 한다. Native의 `style`·`labelStyle`·`valueStyle`·`trackStyle`·`indicatorStyle`은
  제거된 속성이다.
- `ScrollProgress`는 window에 자동으로 붙지 않는다. Web은 스크롤 host를, Native는 측정값을 반드시 넘긴다.
- 작업 완료율에는 `ScrollProgress`가 아니라 `Progress`를 쓴다.

## 플랫폼 차이

| 항목 | Web | Native |
| --- | --- | --- |
| `label` 타입 | `ReactNode`, 또는 `aria-label`만 | `string`, 또는 `accessibilityLabel`만 |
| 요소 | `<progress>` (ref 전달) | `accessibilityRole="progressbar"` View |
| 보조 문구 | 없음 | `accessibilityHint` |
| 스크롤 측정 | `useScrollMetrics(host)` | 제품이 ScrollView 이벤트로 계산 |

## 함정

- 1.12.0 전 Native `max` 기본값은 1이었다. 분수 값을 넘기던 옛 코드는 `max={1}`을 명시해야 한다([이관표](../../migration-native-legacy-removal.md)).

### 가장자리 힌트의 표시 여부

2026-10-07 레퍼런스 조사에서 끝까지 스크롤한 마지막 행도 블러에 가려지는 문제를 확인했다.
새 `resolveScrollEdges`는 같은 `ScrollMetrics`에서 논리적 이전/다음 콘텐츠 존재 여부를 계산한다.
1.14.0부터 `/scroll-progress` subpath에서 제공한다. 블러 renderer 자체를 제공한다는 뜻은 아니다.

```ts
import { resolveScrollEdges } from "@hjmds/design-contracts/scroll-progress";
const { before, after } = resolveScrollEdges(metrics);
```

- viewportSize=0(미측정), 콘텐츠가 들어맞는 경우에는 둘 다 false다.
- 소수 offset과 정수 콘텐츠 크기의 오차 때문에 1 logical pixel 이내는 경계로 취급한다.
- Native 탄성 overscroll은 범위 안으로 제한한다. 가로 RTL offset은 제품 host가 논리적 전진 값으로 정규화한다.
- 콘텐츠 크기가 바뀌면 새 metrics로 다시 계산한다. focus나 읽기 도구로 접근한 콘텐츠를 가리는지는
  이 순수 계산만으로 판단할 수 없다. 시각 효과 renderer가 해당 조작 상태에서 가림을 제거해야 한다.

### 읽기 영역의 길이가 바뀔 때

2026-10-07 외부 읽기 진행 효과 대조에서 window 장식과 실제 본문 영역의 진행률을
구분했다. ScrollProgress는 독서 완료 증명이 아니라 지정한 host의 위치다. 제품의 동의·
학습 완료를 스크롤 100%만으로 확정하지 않는다.

양쪽 읽기 진행 표시 예제의 요약만 보기/전체 내용 보기로 내용 축소와 복원을 확인한다.
Web은 useScrollMetrics의 resize/mutation 관찰, Native는 ScrollView의 onLayout·
onContentSizeChange·onScroll을 연결한다. 길이를 줄인 뒤 예전 offset을 그대로 제품 상태로
저장하지 않는다. 측정 전 viewport=0은 0, 측정 후 화면 안에 들어오는 내용은 1이다.

## 수량이 라벨에 들어 있는 진도

다에리 도감은 이미 라벨이 `만난 친구 1/30`을 말하므로 보조 백분율을 중복 표시하지 않도록 `showValue={false}`를 쓴다. 기존 제품 막대의 최소 6% 보정은 실제 비율을 바꾸므로 사용하지 않는다. HJM이 전달된 값의 실제 비율을 그린다. Native는 라벨/값을 하나의 accessible progress 대상으로 노출한다.

<!-- usage-example: Web ../../../../../showcase/web/src/components/Progress.stories.tsx -->
<!-- usage-example: Native ../../../../../showcase/native/src/components/Progress.stories.tsx -->

## 수량의 단위 칸(미게시)

2026-10-19 다에리 활동일 보상은 5일 중 며칠을 모았는지 단위 칸으로 표시한다.
단계별 화면을 탐색하는 Steps와 의미가 달라 Progress의 `segments` 표현으로 추가했다.
분할 간격은 `spacing.xxs` 4이고 높이·tone·rounding은 기존 recipe를 공유한다.
`resolveProgressSegments`(`@hjmds/design-contracts/recipes`)가 양 renderer의 분할 비율과 입력 검증을 소유한다.
칸은 장식이며 보조기술에는 하나의 실제 진행량만 전달한다.

```tsx
<Progress label={t("activity.days", { count: days })} value={days} max={5} segments={5} showValue={false} />
```

실행 예제는 양 Showcase의 `Progress.stories.tsx` ActivityUnits다.
Web circular/segments의 native progress는 시각적으로만 숨기며 접근성 트리에서 제거하지 않는다.
