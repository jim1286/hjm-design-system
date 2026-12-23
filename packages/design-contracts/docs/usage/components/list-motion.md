# ListMotion

- 단계: 컴포넌트
- 상태: 배포
- 지원: Web · Native
- 적용: 미게시(2.9.0 이후)
- 검토일: 2026-12-23
- 근거: `src/list-motion.ts`(`listMotionRecipe`, `resolveListMotionChange`)
- 스토리북: `배포/컴포넌트/데이터 표시/짧은 목록 움직임`

## 언제 쓰나

사용자가 짧은 목록에서 한 줄을 넣거나 빼거나 순서를 바꿨을 때 나머지 줄이 새 자리로 미끄러지게 한다(타순, 저장한 장소). 데이터는 바로 바뀌고 그림만 따라간다.

베타 API다. root에서 내보내지 않고 자기 subpath로만 가져온다.

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 끌어서 순서를 바꿈 | [SortableCollection](sortable-collection.md) |
| 30줄이 넘거나 스크롤되는 긴 목록 | [VirtualList](virtual-list.md). 움직이지 않는다 |
| 처음 불러오기, 필터, 검색 결과 | 움직임 없이 바꾼다. 감싸 두어도 여러 줄이 한꺼번에 바뀌면 움직이지 않는다 |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `ListMotion` | 목록을 감싸는 틀. 베타 | `@hjmds/react/list-motion` | `@hjmds/react-native/list-motion` |
| `ListMotionRow` | 한 줄을 감싸는 틀 | 같은 경로 | 같은 경로 |
| `resolveListMotionChange`·`listMotionRecipe` | 계약 | `@hjmds/design-contracts/components/list-motion` | 같음 |

## 최소 사용 예

<!-- usage-example: Web ../../../../../showcase/web/src/components/ListMotion.stories.tsx -->

<!-- usage-example: Native ../../../../../showcase/native/src/ListMotion.stories.tsx -->

## 축과 기본값

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `ids` | `readonly string[]` | 필수 | 화면 순서의 id. `ListMotionRow`의 `id`와 같아야 한다 |
| `children` | ReactNode | 필수 | `List` 등 한 줄로 쌓는 목록 |
| `motion` | `system` · `none` | `system` | `none`이면 바로 바뀐다 |
| `id`(`ListMotionRow`) | 문자열 | 필수 | 데이터의 안정된 id. 배열 순번은 안 된다 |
| `layoutStyle` | 배치 스타일 | 없음 | 바깥 배치만 |

## 배치

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 크기 | 목록 그대로 | 없음 |
| 간격 | 목록이 정한다 | 없음 |
| 순서·정렬 | `ids` 순서 | 없음 |
| 고정·스크롤 | 부모를 따른다 | 없음 |
| 좁은 폭 | 영향 없음 | 없음 |

## 꼭 지킬 것

- 넣기: 200ms 동안 8 올라오며 나타난다. 빼기: 120ms 동안 사라진 뒤 아래 줄이 200ms 동안 자리를 메운다. 이동: 200ms.
- 빼는 동안 목록의 높이는 마지막 줄 아래에서 붙잡아 줄과 같은 속도로 줄어든다. `List` 카드의 테두리와 아래 내용이 함께 올라오고 마지막 줄이 잘리지 않는다. 제품이 목록 높이를 따로 움직이지 않는다.
- 움직이는 도중에 또 바꿔도 줄은 지금 보이는 자리에서 이어 간다. 움직이거나 나타나던 줄을 지우면 그때 보이던 자리와 진하기에서 흐려진다. 여러 줄이 한꺼번에 바뀌면 남은 움직임도 끝내고 바로 보인다.
- React `key`와 `ListMotionRow id`를 같은 데이터 id로 준다. 순번을 쓰면 어느 줄이 빠졌는지 알 수 없다.
- 사라지는 줄은 그림일 뿐이라 누를 수 없고 낭독되지 않는다. 되돌리기는 제품이 Toast로 준다.
- 동작 줄이기와 앱이 뒤에 있을 때는 바로 바뀐다.

## 플랫폼 차이

| 항목 | Web | Native |
| --- | --- | --- |
| 지운 줄에 포커스가 있었을 때 | 그 자리에 온 줄의 같은 순서 조작으로 옮긴다 | 옮기지 않는다. 확인 창을 쓰면 `returnFocusRef`로 정한다 |
| 자리 재기 | `getBoundingClientRect` | 새 구조(Fabric)의 `getBoundingClientRect`. 옛 구조에서는 움직임 없이 바뀐다 |

## 함정

- 마지막 한 줄을 지워 `List` 대신 빈 안내를 보이는 화면은 `ListMotion`을 빈 안내까지 감싸 두어야 사라지는 줄이 보인다.
- 마지막 한 줄을 지우면 줄이 아니라 `ListMotion` 틀이 높이를 붙잡고, 줄어들다 빈 안내의 높이에서 멈춘다.
- 빈 목록의 첫 줄은 불러오기와 구별되지 않아 움직이지 않는다.

## 근거

- 2026-12-23 전면 개편 §4. 오늘야구 `LineupScreen`(넣기·빼기·위아래 이동)과 선택의창 `SavedScreen`(즐겨찾기 삭제)에서 줄이 순간이동해 무엇이 바뀌었는지 놓치기 쉽다.
- 2026-12-23 iOS 녹화 확인. 높이를 목록 바깥에서 붙잡아 카드가 먼저 줄며 마지막 줄이 잘렸고, 새 자리가 한두 프레임 먼저 보였다. 높이를 마지막 줄 안으로 옮기고, 되돌림을 줄이 바뀌는 같은 렌더에 넣었다.
