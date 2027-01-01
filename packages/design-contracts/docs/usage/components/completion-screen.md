# CompletionScreen

- 단계: 컴포넌트
- 상태: 배포
- 지원: Web · Native
- 적용: 2.10.0
- 검토일: 2027-01-01
- 근거: `src/completion-screen.ts`, [Result](result.md), [BottomCTA](bottom-cta.md)
- 스토리북: `배포/컴포넌트/상태와 알림/완료 화면`

## 언제 쓰나

흐름의 마지막에 결과 하나와 다음 행동을 화면 전체로 보일 때 쓴다(편지를 보냄, 주문을 마침). 결과는 가운데, 행동은 아래에 고정된다.

베타 API다. root에서 내보내지 않고 자기 subpath로만 가져온다.

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 화면 일부의 결과, 본문 안 결과 | [Result](result.md) |
| 작은 저장 성공 | [Toast](toast.md) |
| 비어 있는 화면 | [EmptyState](empty-state.md) |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `CompletionScreen` | 기본. 베타 | `@hjmds/react/completion-screen` | `@hjmds/react-native/completion-screen` |

## 최소 사용 예

<!-- usage-example: Web ../../../../../showcase/web/src/components/CompletionScreen.stories.tsx -->

<!-- usage-example: Native ../../../../../showcase/native/src/CompletionScreen.stories.tsx -->

## 축과 기본값

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `screenTitle` | 문자열 | 필수 | 화면의 접근성 이름. 보이지 않는다 |
| `title` · `description` | 문자열 | `title` 필수 | 결과 문구 |
| `status` | `success` · `failure` · `info` | `success` | Result와 같다 |
| `icon`(Web) · `renderIcon`(Native) | Result와 같음 | Lucide `Check`·`X`·`Info` | 제품 그림 |
| `primaryAction` · `secondaryAction` | BottomCTA의 행동 | 주 행동 필수 | 아래에 고정 |
| `children` | ReactNode | 없음 | 결과 아래의 요약 |
| `exit` | ScreenLayout과 같음 | 없음 | 닫기나 뒤로 |
| `celebration` | ReactNode | 없음 | 장식 층. 누를 수 없고 낭독되지 않는다 |
| `safeAreaTop` · `safeAreaBottom`(Native) | 숫자 | 0 | ScreenLayout과 같다 |
| `layoutStyle` | 배치 스타일 | 없음 | 바깥 배치만 |

## 배치

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 크기 | 부모 높이를 채운다 | 없음 |
| 간격 | 결과와 요약 24 | `completionScreenRecipe.gap` |
| 순서·정렬 | 결과는 가운데, 행동은 아래 | 없음 |
| 고정·스크롤 | 행동은 고정, 결과와 요약은 스크롤 | `ScreenLayout` |
| 좁은 폭 | 행동이 전체 폭 | `BottomCTA` |

## 꼭 지킬 것

- 처음 나타날 때 한 번만 결과가 들어온다: 아이콘이 0.8에서 1로 커지며(`spring.expressive`, 투명도 120ms) 제목 → 설명 → `children`이 40ms 간격으로 8만큼 올라온다(`stagger`). 다시 그려도 재생하지 않고, 동작 줄이기에서는 투명도만 바뀐다. 아래 행동은 처음부터 누를 수 있다.
- 제품이 등장 모션을 따로 얹지 않는다. `children`을 `EnterStagger`로 감싸지 않는다.
- 결과가 확정된 뒤에만 연다. 처리 중이면 이전 화면의 버튼이 진행을 보인다.
- 축하 효과는 `<Celebration eventId={…} />`를 `celebration`에 넣는다. 실패에는 넣지 않는다.
- 닫은 뒤 뒤로 가기로 다시 이 화면이나 제출 화면에 돌아오지 않게 제품이 경로를 바꾼다.

## 플랫폼 차이

| 항목 | Web | Native |
| --- | --- | --- |
| 그림 | `icon` | `renderIcon` |
| 안전 영역 | CSS `env()` | `safeAreaTop` · `safeAreaBottom` |

## 함정

- `Celebration`은 선택 의존성을 쓰므로 이 부품이 대신 가져오지 않는다.

## 근거

- 2026-12-23 전면 개편 §4. Result는 행동을 글 바로 아래에 두어 흐름마다 주 행동의 높이가 달랐다. 다에리 놓아주기 화면이 Container와 Result를 직접 묶었다.
