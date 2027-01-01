# EnterStagger

- 단계: 컴포넌트
- 상태: 배포
- 지원: Web · Native
- 적용: 2.9.0
- 검토일: 2027-01-01
- 근거: `src/foundations.ts`(`stagger`·`motion.normal`·`easing.enter`), Native `src/content-transition.tsx`, Web `src/enter-stagger.tsx`. 독립 계약 문서 없음(supplemental)
- 스토리북: 없음

## 언제 쓰나

화면이 처음 열릴 때 **구획들이 위에서부터 차례로** 나타나게 할 때 쓴다(결과 화면의 요약 → 상세 → 행동).
마운트 때 한 번만 재생하고, 그 뒤에 자식이 늘거나 다시 그려져도 재생하지 않는다.

베타 API다. Web은 개발 소스·미게시(2027-01-01)다.

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 목록 행, 스크롤로 들어오는 항목, 탭을 오갈 때마다 다시 뜨는 화면 | 모션 없음([빈도 규칙](../tokens/motion.md#얼마나-자주-일어나는가빈도-규칙)) |
| 같은 자리의 내용이 상태에 따라 바뀜 | [ContentTransition](content-transition.md) |
| 자식이 6개를 넘거나 큰 사진·차트·지도가 든 구획 | 모션 없음 |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `EnterStagger` | 구획 순차 진입. 베타 | `@hjmds/react/content-transition` | `@hjmds/react-native/content-transition` |
| `EnterStaggerProps` | 타입 | 같은 경로 | 같은 경로 |
| `stagger` | 간격 40ms · 최대 6단계 · 이동 8 | `@hjmds/design-contracts/foundations` | 같은 경로 |

## 최소 사용 예

```tsx
// Web
import { EnterStagger } from "@hjmds/react/content-transition";
<EnterStagger gap="md">
  <ResultSummary key="summary" />
  <ResultDetail key="detail" />
  <ResultActions key="actions" />
</EnterStagger>
```

```tsx
// Native
import { EnterStagger } from "@hjmds/react-native/content-transition";
<EnterStagger gap="md">
  <ResultSummary key="summary" />
  <ResultDetail key="detail" />
  <ResultActions key="actions" />
</EnterStagger>
```

## 축과 기본값

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `children` | 요소들 | 필수 | 직계 자식 하나가 한 구획이다. 글자를 바로 넣지 않는다 |
| `motion` | `"system"` · `"none"` | `"system"` | `none`이면 바로 보인다 |
| `gap` | spacing 토큰 이름 | 없음(0) | 구획 사이 간격. 자식마다 상자로 감싸므로 제품이 간격을 줄 수 없다 |
| `layoutStyle` | 배치 전용 | 없음 | 화면 안 위치 |

## 배치

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 크기 | 자식이 정한다. 각 자식은 감싸는 상자 하나에 들어간다 | `content-transition.tsx` |
| 간격 | `gap` 토큰 | `spacing` |
| 순서·정렬 | 자식 순서대로 위에서 아래 | 없음 |
| 고정·스크롤 | 본문과 함께 스크롤된다 | 없음 |
| 좁은 폭 | 영향 없음 | 없음 |

## 꼭 지킬 것

- 자식마다 투명도 0→1, 아래 8(`spacing.xs`)에서 제자리로, `motion.normal` 200 · `easing.enter`. 자식 사이 40ms, 지연은 6번째 자식에서 멈춘다.
- 마운트 때 한 번만. 앱이 비활성이면 끝 상태로 바로 보인다. 재생 중 앱이 비활성이 되거나 언마운트되면 끝 상태로 정리한다.
- 동작 줄이기: 지연·이동 없이 모두 함께 투명도만.
- 두 플랫폼 모두 흐림을 쓰지 않는다.

## 플랫폼 차이

| 항목 | Web | Native |
| --- | --- | --- |
| 재생 | CSS keyframes. 서버가 그린 화면도 JS 없이 바로 보이고 재생된다 | RN `Animated`(native driver) |
| 비활성 상태 | 숨은 탭에서도 시간대로 끝난다 | 앱이 비활성이면 끝 상태로 보인다 |

## 근거

- 2026-12-08 HJM 확장 설계 §3-2-3. 화면의 구획을 차례로 들이는 수단이 없었다. 한 번만 재생하는 이유는 빈도 규칙(자주 일어나는 일일수록 덜 움직인다)이다.
