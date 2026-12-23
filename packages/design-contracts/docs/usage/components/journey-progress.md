# JourneyProgress

- 단계: 컴포넌트
- 상태: 배포
- 지원: Web · Native
- 적용: 미게시(2.9.0 이후)
- 검토일: 2026-12-23
- 근거: `src/journey-progress.ts`(`journeyProgressRecipe`, `resolveJourneyProgress`)
- 스토리북: `배포/컴포넌트/데이터 표시/여정 진행`

## 언제 쓰나

무언가가 한 곳에서 다른 곳으로 가는 중이고 지금 어디쯤인지 보일 때 쓴다(편지, 비행). **확인한 위치와 계산한 위치를 다르게** 보인다.

베타 API다. root에서 내보내지 않고 자기 subpath로만 가져온다.

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 작업이 얼마나 끝났는지 | [Progress](progress.md) |
| 정해진 단계 중 몇 번째인지 | [Steps](steps.md) |
| 일어난 일의 기록 | [Timeline](timeline.md) |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `JourneyProgress` | 기본. 베타 | `@hjmds/react/journey-progress` | `@hjmds/react-native/journey-progress` |
| `resolveJourneyProgress`·`journeyProgressRecipe` | 계약 | `@hjmds/design-contracts/components/journey-progress` | 같음 |

## 최소 사용 예

<!-- usage-example: Web ../../../../../showcase/web/src/components/JourneyProgress.stories.tsx -->

<!-- usage-example: Native ../../../../../showcase/native/src/JourneyProgress.stories.tsx -->

## 축과 기본값

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `label` | 문자열 | 필수 | 여정의 이름("서울에서 부산까지") |
| `progress` | 0–1 또는 `null` | 필수 | 모르면 `null`: 표식이 가운데 서고 지나온 선이 없다 |
| `certainty` | `confirmed` · `estimated` | 필수 | 시간으로 계산한 위치면 `estimated` |
| `valueText` | 문자열 | 확인한 위치면 퍼센트 | 낭독하는 위치. `estimated`이거나 `null`이면 필수 |
| `marker` | ReactNode | 필수 | 장식 표식 |
| `markerSize` | `compact` · `regular` | `regular` | 20 · 32 |
| `valueLabel` | 문자열 | 없음 | 표식 아래에 보이는 위치. 없으면 낭독만 한다 |
| `start` · `end` | `{ label, caption? }` | 없음 | 양끝 이름과 보조 문구 |
| `showEndpoints` | boolean | `true` | 양끝 점 |
| `waypoints` | `{ id, progress, content? }[]` | 없음 | 선 위의 경유점. 장식 |
| `stopped` | boolean | `false` | 도중에 멈춤. 브랜드 색을 뺀다 |
| `layoutStyle` | 배치 스타일 | 없음 | 바깥 배치만 |

## 배치

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 크기 | 높이는 표식 크기, 선 2, 끝점 8 | `journeyProgressRecipe` |
| 간격 | 줄 사이 8, 양끝 이름 사이 16 | `gap`·`ends.gap` |
| 순서·정렬 | 선 → `valueLabel` → 양끝 이름. 선은 표식의 양끝 중심 사이를 잇고 표식 상자 자리에서 끊긴다. 표식 가까이의 점도 같이 가려진다. 도착점은 늘 빈 점이고 도착하면 표식이 그 자리를 덮는다 | 없음 |
| 고정·스크롤 | 본문과 함께 | 없음 |
| 좁은 폭 | `valueLabel`은 양끝을 넘지 않고, 긴 지명은 자기 절반 안에서 줄을 바꾼다 | 없음 |

## 꼭 지킬 것

- `estimated`는 점선이고, 1이어도 도착으로 말하지 않으며, 숫자 값(`aria-valuenow`)을 알리지 않는다. 도착은 확인한 값으로만 말한다.
- `valueLabel`을 보일 때 계산한 위치면 문구에도 "약"이나 "예상"을 넣는다. HJM은 문구를 바꾸지 않는다.
- 99.6%는 99%로 적는다. 다 온 것처럼 올림하지 않는다.
- 위치가 바뀔 때만 320ms로 움직이고 `valueLabel`도 표식과 함께 움직인다. 처음 그릴 때와 동작 줄이기에서는 바로 그 자리에 선다.

## 플랫폼 차이

| 항목 | Web | Native |
| --- | --- | --- |
| 선의 폭 | 퍼센트 이동이라 재지 않는다 | 첫 화면을 그리기 전에 재고 이후 `onLayout` |

## 함정

- 경유점의 뜻은 낭독되지 않는다. 중요하면 `label`이나 `valueText`에 넣는다.
- 표식이 선 자리에서는 길 선과 점이 표식 상자 폭만큼 끊긴다. 외곽선 그림도 그대로 쓸 수 있고 바탕을 덧칠하지 않는다. `stopped`면 표식 색도 멈춘 선(`line.stopped`)에 맞춘다. HJM은 `marker`의 색을 바꾸지 않는다.
- 비행기처럼 앞뒤가 있는 표식은 RTL에서 제품이 좌우를 뒤집어 넘긴다(Native `transform: [{ scaleX: -1 }]`, Web `scaleX(-1)`). HJM은 길의 방향만 바꾸고 그림은 그대로 둔다.
- 매초 새 위치를 넘기지 않는다. 320ms 이동이 끊임없이 이어진다.

## 근거

- 2026-12-23 전면 개편 §4. 다에리 `JourneyRouteProgress`와 비행중 `RouteLine`이 같은 그림을 각자 그렸고, 비행중은 시간으로 계산한 위치를 확인한 것처럼 보였다.
- 표식 자리에서 끊기는 선: 2026-12-23 화면 판정. 발자국 같은 외곽선 아이콘 안으로 길 선이 지나갔다. 화면과 카드 위에서 모두 맞도록 바탕색을 깔지 않고 선을 양쪽으로 나눴다.
