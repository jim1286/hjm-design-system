# RefreshingContent

- 단계: 컴포넌트
- 상태: 배포
- 지원: Web · Native
- 적용: 미게시(2.9.0 이후)
- 검토일: 2026-12-23
- 근거: `src/refreshing-content.ts`(`refreshingContentRecipe`)
- 스토리북: `배포/컴포넌트/상태와 알림/새로 받는 내용`

## 언제 쓰나

이미 보이는 내용을 새로 받는 동안 **내용을 지우지 않고** 흐리게 두어 계속 읽고 누를 수 있게 할 때 쓴다(지도 조건을 바꾼 뒤의 결과 목록).

베타 API다. root에서 내보내지 않고 자기 subpath로만 가져온다.

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 처음 불러옴(보일 내용이 없음) | [Skeleton](skeleton.md) |
| 새로 받기에 실패함 | [CompositionLayout](composition-layout.md)의 `notice`. 이전 내용은 그대로 둔다 |
| 사용자가 화면을 당겨 새로고침 | `ScreenLayout onRefresh` 또는 [VirtualList](virtual-list.md)의 `onRefresh` |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `RefreshingContent` | 기본. 베타 | `@hjmds/react/refreshing-content` | `@hjmds/react-native/refreshing-content` |
| `refreshingContentRecipe` | 계약 | `@hjmds/design-contracts/components/refreshing-content` | 같음 |

## 최소 사용 예

<!-- usage-example: Web ../../../../../showcase/web/src/components/RefreshingContent.stories.tsx -->

<!-- usage-example: Native ../../../../../showcase/native/src/RefreshingContent.stories.tsx -->

## 축과 기본값

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `refreshing` | boolean | 필수 | 새 데이터를 기다리는 중 |
| `refreshingLabel` | 문자열 | 필수 | 기다림이 보이기 시작할 때 한 번 낭독한다 |
| `asOf` | 문자열 | 없음 | 보이는 데이터의 시각("오전 10:20 기준"). 흐려지지 않는다 |
| `layoutStyle` | 배치 스타일 | 없음 | 바깥 배치만 |

## 배치

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 크기 | 내용 그대로 | 없음 |
| 간격 | `asOf`와 내용 사이 8 | `refreshingContentRecipe.gap` |
| 순서·정렬 | `asOf` → 내용 | 없음 |
| 고정·스크롤 | 내용을 따른다 | 없음 |
| 좁은 폭 | 영향 없음 | 없음 |

## 꼭 지킬 것

- 200ms 안에 끝나면 아무것도 바뀌지 않는다. 그 뒤 120ms 동안 투명도 0.5가 된다.
- 내용은 계속 누를 수 있다. 이전 결과를 누르면 안 되는 곳이면 제품이 그 조작을 막는다.
- 제품에서 만든 투명도 처리와 겹쳐 쓰지 않는다.

## 플랫폼 차이

| 항목 | Web | Native |
| --- | --- | --- |
| 낭독 | `role="status"`, `aria-busy` | `announceForAccessibilityWithOptions` |

## 함정

- 값이 저절로 자주 바뀌는 화면에 매번 `refreshing`을 켜면 화면이 계속 흐려진다. 사용자가 조건을 바꿨을 때만 켠다.

## 근거

- 2026-12-23 전면 개편 §4. 스핀트 지도 두 화면이 투명도와 busy를 직접 붙였다. CompositionLayout에는 실패 알림과 내용 유지는 있지만 "받는 중" 모습이 없다.
