# ProportionBar

- 단계: 컴포넌트
- 상태: 배포
- 지원: Web · Native
- 적용: 2.10.0
- 검토일: 2026-12-23
- 근거: `src/proportion-bar.ts`(`proportionBarRecipe`, `resolveProportionBar`)
- 스토리북: `배포/컴포넌트/데이터 표시/비율 막대`

## 언제 쓰나

하나의 합이 이름 있는 몇 부분으로 나뉘는 비율을 막대 하나로 보일 때 쓴다(이동 구간, 승리 예상, 색 구성).

베타 API다. root에서 내보내지 않고 자기 subpath로만 가져온다.

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 목표까지 얼마나 왔는지(값 하나) | [Progress](progress.md) |
| 여러 줄이 한 눈금을 나눠 쓰는 최저~최고 | [RangeBar](range-bar.md) |
| 여러 항목의 크기 비교, 축이 필요함 | [Chart](chart.md)의 `BarChart` |
| 여덟 부분을 넘음 | 목록이나 표. 색으로 구별되지 않는다 |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `ProportionBar` | 기본. 베타 | `@hjmds/react/proportion-bar` | `@hjmds/react-native/proportion-bar` |
| `resolveProportionBar`·`resolvePercentLabels`·`proportionBarRecipe` | 계약 | `@hjmds/design-contracts/components/proportion-bar` | 같음 |

## 최소 사용 예

<!-- usage-example: Web ../../../../../showcase/web/src/components/ProportionBar.stories.tsx -->

<!-- usage-example: Native ../../../../../showcase/native/src/ProportionBar.stories.tsx -->

## 축과 기본값

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `label` | 문자열 | 필수 | 무엇을 나눈 것인지. 낭독 이름의 앞부분 |
| `segments` | `{ id, label, value, color?, valueLabel? }[]` | 필수 | `value`는 0 이상. 합으로 나눈다. `color`는 `#rrggbb`, 없으면 차트 계열 색 |
| `emptyLabel` | 문자열 | 필수 | 부분이 없거나 모두 0일 때 막대 아래에 보이는 문구 |
| `size` | `regular` · `large` | `regular` | 높이 12 · 24 |
| `legend` | `inline` · `none` | `inline` | `none`은 제품이 각 부분 이름을 따로 보일 때만 |
| `outlined` | boolean | `false` | 흰색처럼 바탕과 같을 수 있는 제품 색이 있을 때 가는 테두리 |
| `renderContent` | `(segment, { color, size }) => ReactNode` | 없음 | `large`에서만. 폭 22 이상인 부분에만 그린다 |
| `layoutStyle` | 배치 스타일 | 없음 | 바깥 배치만 |

## 배치

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 크기 | 높이 12 · 24, 폭은 자리 전체. 작은 부분도 최소 4 | `proportionBarRecipe.heights`·`minSegmentWidth` |
| 간격 | 부분 사이 2, 막대와 범례 8 | `gap`·`legendGap` |
| 순서·정렬 | 받은 순서 그대로. 0인 부분은 막대에서 빠지고 범례에는 남는다 | `resolveProportionBar` |
| 고정·스크롤 | 본문과 함께 | 없음 |
| 좁은 폭 | 범례가 다음 줄로 넘어간다 | `ChartLegend` `inline` |

## 꼭 지킬 것

- 퍼센트는 정수이고 합이 100이다. 0보다 큰데 0으로 반올림되면 `<1%`, 전부가 아닌데 100이면 `>99%`로 적는다.
- 색만으로 부분을 알리지 않는다. `legend="none"`이면 화면의 다른 곳에 이름이 있어야 한다.
- 전체가 이미지 하나로 낭독된다: "이동 구간: 걷기 25%, 버스 75%". 부분마다 따로 이름을 붙이지 않는다.
- 비었을 때 회색으로 채우지 않는다. 테두리와 `emptyLabel`만 보인다.

## 플랫폼 차이

| 항목 | Web | Native |
| --- | --- | --- |
| 부분의 폭 판정 | 컨테이너 쿼리 | 첫 화면을 그리기 전에 재고 이후 `onLayout` |

## 함정

- `renderContent`의 `color`는 그림 기준 3:1(`proportionBarRecipe.minContrast`)로 고르며 흰색이 먼저다(2026-12-23 미게시. 4.5일 때 아이콘이 흰색과 검정으로 섞였다). 글자 대비 4.5는 보장하지 않으므로 칸 안에 글자를 그리지 않는다.
- `renderContent`는 장식이다. 거기에만 있는 정보는 낭독되지 않는다.

## 근거

- 2026-12-23 전면 개편 §4. 선택의창 `RouteVisuals`(구간·햇빛 막대), 오늘야구 `DealEvaluationBar`, 스핀트 회원 프로필의 색 띠가 같은 막대를 반올림과 낭독 이름이 다르게 각자 그렸다.
