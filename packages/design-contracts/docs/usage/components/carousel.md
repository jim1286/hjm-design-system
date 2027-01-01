# Carousel

- 단계: 컴포넌트
- 상태: 배포
- 지원: Web · Native
- 적용: 1.12.1
- 검토일: 2027-01-01
- 근거: [Carousel](../../carousel.md), 폐기 예정 `CarouselMotion`은 [선택형 어댑터](../../optional-adapters.md), contract `src/carousel.ts`
- 스토리북: `배포/컴포넌트/데이터 표시/캐러셀`

## 언제 쓰나

한 번에 카드 하나만 보이고 사용자가 순서대로 넘겨 보는 유한한 묶음에 쓴다. 오늘 경기 스트립,
소개 카드 몇 장이 여기에 속한다. 끝에서 처음으로 돌아가지 않고, 자동 재생은 `autoplay`를 줄 때만 켜진다.

비제어 Carousel에서 현재 항목이 삭제되면 삭제 전 위치의 항목을 선택하고, 그 위치가 없어졌으면 새 마지막 항목으로 이동한다. 선택 키가 바뀌면 `onCurrentKeyChange`를 한 번 알리고 번호·선택 표시·탐색 버튼도 함께 갱신한다. 웹에서 삭제된 카드나 점에 포커스가 있었다면 새 선택 점으로 복구한다. 이는 데이터 변경으로 화면이 오류로 닫히지 않도록 한 규칙이다. 최초 `defaultCurrentKey` 오류, 제어형 `currentKey` 오류, 빈 `slides`는 여전히 계약 오류다.

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 여러 항목을 한눈에 비교·훑기 | [List](list.md), [Masonry](masonry.md) |
| 여러 카드의 독립 입력·행동을 함께 유지하는 유한 가로 탐색 | [CollectionRail](list.md#collectionrail-가로-배치) |
| 항목 수가 많거나 끝이 없음 | [VirtualList](virtual-list.md), [LoadMore](load-more.md) |
| 같은 자리의 보기 전환 | [Tabs](tabs.md), [SegmentedControl](segmented-control.md) |
| 페이저와 페이지 내용을 제품이 직접 소유하고 위치 점만 필요 | [PageIndicator](page-indicator.md)(이 컴포넌트의 점 줄과 같은 부품) |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `Carousel` | 기본(추가 peer 없음) | `@hjmds/react`, `/carousel` | `@hjmds/react-native`, `/carousel` |
| `CarouselMotion` | **폐기 예정**(2027-01-01). `Carousel`이 손가락을 직접 따라가므로 새로 쓰지 않는다 | `/carousel-motion` | `/carousel-motion` |

`CarouselMotion`은 granular subpath로만 import 된다. 필요한 optional peer는 Web `embla-carousel-react`,
Native `react-native-reanimated-carousel`·`react-native-worklets`(직접 import)와 그 라이브러리의 peer인
`react-native-reanimated`·`react-native-gesture-handler`다. 앱에 없으면 tsc·테스트는 통과해도 기기 Metro 번들에서 실패한다.

## 최소 사용 예

```tsx
// Web
import { Carousel } from "@hjmds/react/carousel";

<Carousel
  label={t("home.games.label")}
  slides={games.map((game) => ({ id: game.id, label: game.title }))}
  renderSlide={(slide) => <GameCard gameId={slide.id} />}
  composeAccessibleName={({ position, total, label }) =>
    t("home.games.slideName", { position, total, label })}
  labels={{
    previous: t("carousel.previous"), next: t("carousel.next"),
    navigation: t("carousel.navigation"),
  }}
/>
```

```tsx
// Native
import { Carousel } from "@hjmds/react-native/carousel";

<Carousel
  label={t("home.games.label")}
  slides={slides}
  currentKey={currentId}
  onCurrentKeyChange={setCurrentId}
  renderSlide={(slide) => <GameCard gameId={slide.id} />}
  composeAccessibleName={composeSlideName}
  labels={carouselLabels}
/>
```

## 축과 기본값

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `label` | `string` | 필수 | 묶음 전체의 접근성 이름. 비우면 `TypeError` |
| `slides` | `readonly { id: string; label: string }[]` | 필수 | 하나 이상. `label`은 슬라이드 접근성 이름이고 시각 콘텐츠는 `renderSlide`가 그린다 |
| `renderSlide` | `(slide: { id: string; label: string }) => ReactNode` | 필수 | — |
| `composeAccessibleName` | `(info: { position: number; total: number; label: string }) => string` | 필수 | `position`은 1부터 |
| `labels` | `{ previous: string; next: string; navigation: string; pause?: string; resume?: string }` | 필수 | `pause`·`resume`은 `autoplay`를 줄 때만 필요하다. 그때 없거나, 넘긴 값이 비어 있으면 `TypeError` |
| `currentKey` + `onCurrentKeyChange` · `defaultCurrentKey` | 슬라이드 `id`, `(key: string) => void` | 첫 슬라이드 | 제어(둘 다 필수)·비제어 중 하나만 타입이 허용한다. 값은 인덱스가 아니라 `id`다 |
| `swipeEnabled` | `boolean` | `true` | 지도 등 콘텐츠가 가로 제스처를 소유할 때 `false`로 둔다. 이전·다음·점과 접근성 이동은 유지한다. Web은 터치에만 적용하며 2026-12-23에 더했다. 미게시 |
| `slideMaxHeight` | 유한한 양수 `number` | 없음 | 가용 높이가 제한된 host에서 슬라이드 본문만 세로 스크롤한다. 이전·다음·점은 스크롤 밖에 남는다. Web은 px, Native는 pt. 미게시 |
| `reserveHeight` | boolean | `false` | 슬라이드마다 높이가 다를 때 가장 높은 슬라이드의 높이를 잡아 두어 아래 이전·다음·점이 넘길 때 움직이지 않는다. 짧은 슬라이드 아래에는 빈 자리가 남는다(2026-12-23) |
| `indicator` | `{ density?: "comfortable" \| "compact", maxVisibleDots?: number }` | 없음 | 위치 점의 표시. `PageIndicator`의 같은 이름 값이다. 점 하나의 터치 폭이 44라 휴대폰 카드 안에서는 6장쯤부터 두 줄이 된다. `compact`는 터치 높이 44를 두고 폭을 16으로 줄이며, 장수가 더 많으면 `maxVisibleDots`로 보이는 점 수를 묶는다. 미게시(2026-12-23) |
| `autoplay` | `{ intervalMs: number }`(0보다 큼) | 없음 | 주면 일시정지/재개 버튼이 생긴다. 마지막 슬라이드, reduced motion, 사용자 조작 뒤에는 멈추고 명시적인 재개 전까지 다시 돌지 않는다 |
| `layoutStyle` | margin·width·flex·`alignSelf` | — | 배치 전용. Native `style`은 제거된 속성 — `layoutStyle`로 배치하고 내부 표현은 recipe를 따른다 |
| `CarouselMotion` 탐색 | `navigation?: "buttons" \| "counter"` | `buttons` | `buttons`는 이전·다음 아이콘 버튼(`previousLabel`·`nextLabel`이 이름)을 슬라이드 아래 끝 정렬 한 줄에 `spacing.sm` 간격으로 둔다. `counter`는 이전 아이콘·현재/전체·다음 아이콘을 한 줄에 둔다. 아이콘은 읽기 방향을 따라 좌우가 바뀐다. 끝에서는 해당 버튼을 비활성화한다. Web/Native 동일, 미게시 |
| `CarouselMotion` 선택 | `currentKey: string`, `onCurrentKeyChange(key: string): void` | 필수(항상 제어) | autoplay가 없다. `slides`는 `{ id, label, disabled? }` |
| `CarouselMotion` 라벨 | `label`·`previousLabel`·`nextLabel`, 선택 `composeAccessibleName` | — | `composeAccessibleName`이 없으면 슬라이드 `label`을 쓴다 |
| `CarouselMotion` 크기(Native) | `width`·`height` 측정값 | 필수 | 양수가 아니면 `TypeError`. Web `CarouselMotion`은 `layoutStyle`을 받고 Native는 받지 않는다 |

## 배치

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 크기 | 부모 폭을 채우고 슬라이드 높이는 내용이 정한다(현재 슬라이드만 보인다). 이전·다음은 문구를 접근성 이름으로 받는 ghost IconButton(chevronStart/chevronEnd, `carouselRecipe.sizes.medium.controlIcon`), 점은 지름 8에 터치 영역 44(`control.minTouchTarget`), 색은 `carouselRecipe.dot.color`. 두 플랫폼 동일 | `carouselRecipe.dot`, `.hjm-carousel__dot` |
| 간격 | 영역 사이(재생 버튼·슬라이드·조작 줄) `spacing.sm` 12, 조작 줄 안 `spacing.xs` 8. 넘기는 동안 카드 그림자가 잘리지 않게 HJM이 여유를 둔다. 제품은 그림자용 padding을 넣지 않는다(2027-01-01) | `carouselRecipe.sizes.medium.gap`, `.hjm-carousel__controls` |
| 순서·정렬 | 위→아래 [일시정지/재개(autoplay일 때, 시작 쪽)] → [슬라이드] → [이전][점 · · ·][다음] 가운데 정렬. Native 점 줄은 하나의 adjustable 요소(플랫폼 page control과 같은 방식)라 화면 낭독기는 위·아래 쓸기로 넘긴다. 위치 문구는 화면에 쓰지 않고 접근성 값으로만 전한다(2026-10-17) | `react/src/carousel.tsx`, `react-native/src/carousel.tsx` |
| 고정·스크롤 | 기본은 내용 높이. `slideMaxHeight`가 있으면 본문만 해당 높이까지 커지고 세로 스크롤한다. Web 본문은 키보드로 초점을 받을 수 있으며 숨긴 페이지는 inert를 유지한다. 슬라이드 넘김은 버튼·점·손가락 끌기로 하고 가로 스크롤 영역을 만들지 않는다 | `.hjm-carousel__slide[hidden]`, 양 renderer `Carousel` |
| 좁은 폭·큰 글자 | [이전][점][다음]은 한 줄을 유지하고 점 묶음만 줄바꿈된다. 아이콘 버튼이라 큰 글자에서도 폭이 늘지 않는다 | `.hjm-carousel__controls`, `react-native/src/carousel.tsx` |

## 꼭 지킬 것

- `label`, 넘긴 `labels` 값, 슬라이드 `label`은 비어 있으면 `TypeError`를 던진다. 모두 i18n 키로 넣는다.
- 슬라이드 id는 유일하고 앞뒤 공백이 없어야 한다. 빈 배열은 던지므로 로딩·빈 상태는 마운트 전에 제품이 처리한다.
- `composeAccessibleName`의 어순·조사는 제품 문구다. HJM은 위치 정보만 넘긴다.
- 슬라이드 안의 시각 콘텐츠(카드·이미지)는 제품 소유다. 컨트롤·점·접근성 구조는 HJM 소유라 다시 만들지 않는다.
- 지도 위 추천 카드처럼 가용 높이가 제한된 경우 제품은 허용할 본문 높이를 `slideMaxHeight`로 전달한다. 선택의창의 앱별 ScrollView wrapper를 없애기 위해 본문 스크롤과 탐색 줄의 경계를 공통화했다(2026-10-19). 제품에서 같은 스크롤 틀을 다시 감싸지 않는다.
- 2026-10-07 [Motion 네 변형 검토](../../../../../docs/qa/2026-10-07-motion-reference-page-review.md)와
  [Cedar Filmstrip 대조](../../../../../docs/qa/2026-10-07-reference-parallel-c.md)에서 여러 카드가
  동시에 보이는 strip은 단일 active panel과 다른 계약임을 확인했다. 현재 Carousel에 임의
  `basis-1/3`/translate 스타일을 덮어 strip을 제공하지 않는다. 선택 버튼의 초점·현재 위치 의미,
  끝 정렬·폭 변경·부분 노출 항목의 초점/읽기 순서는 기존 [CollectionRail](list.md#collectionrail-가로-배치)이 담당한다.
- 두 renderer는 숨겨진 슬라이드에도 `renderSlide`를 호출한다. 숨김은 네트워크 요청 취소나
  자식 unmount가 아니다. 권한 확인이 필요한 사진을 현재 페이지만 읽는 제품은 제어된
  `currentKey`와 비교해 선택되지 않은 콘텐츠를 `null`로 반환한다. 2026-10-07 Utilverse의
  선택 페이지 단독 조회·로그아웃 후 캐시 제거 계약을 대조하며 확인한 경계다.
- 배치는 `layoutStyle`로만 한다. Native `style`은 제거된 속성이다.

## 끌어 넘기기

슬라이드가 손가락을 1:1로 따라오고 옆 장이 함께 보인다. 값은 `carouselRecipe.drag`, 계산은 `resolveCarouselDragAxis`·`resolveCarouselDragOffset`·`resolveCarouselRelease`가 두 플랫폼에 같이 준다.

| 항목 | 규칙 |
| --- | --- |
| 방향 | 10 움직였을 때 한 번 정한다. 세로면 그 손가락은 끝까지 페이지 스크롤이다. 누르기와 링크는 그대로 동작하고, 끌고 난 뒤에는 눌리지 않는다 |
| 첫·마지막 장 | 바깥으로 끌수록 덜 따라온다(`rubberBand`, 저항 0.55) |
| 놓았을 때 | 위치 + 속도(px/s) × 0.099가 폭의 절반을 넘으면 한 장 넘어간다. 아무리 빨라도 한 장이다 |
| 자리 잡기 | `spring.responsive`가 손가락 속도를 이어받는다. 도중에 다시 잡을 수 있다 |
| 높이 | 넘어간 순간 새 슬라이드의 높이가 된다. 끄는 동안 더 높은 옆 장은 지금 높이에서 잘린다. 높이가 다르면 `reserveHeight`를 쓴다 |
| 동작 줄이기 | 따라오지 않고 44 이상 밀면 즉시 바뀐다 |
| 버튼·점·화살표 키·자동 재생 | 그 자리에서 바로 바뀐다 |

## 플랫폼 차이

| 항목 | Web | Native |
| --- | --- | --- |
| 배치 | `layoutStyle`(HTML `className`도 전달) | `layoutStyle`(`style`은 제거된 속성) |
| 위치 표시 | 점 버튼 | 번호 버튼 + 조정 가능(adjustable) 위치 요소 |
| 끌기 | 터치로 한다. 규칙은 아래 [끌어 넘기기](#끌어-넘기기). 마우스 끌기는 글자 선택이라 넘기지 않는다. 세로 밀기는 브라우저 스크롤로 두고, 슬라이드 안의 가로 스크롤 영역·입력 요소·슬라이더·동영상 조작부·안쪽 Carousel에서 시작한 밀기는 그쪽이 받는다. 직접 끄는 내용(색 영역·Splitter·차트·그림판·지도)은 `touch-action`이 가로 이동을 막고 있으면 자동으로 제외된다 | 규칙은 같다. 슬라이드 안의 가로 스크롤 영역·안쪽 Carousel에서 시작한 밀기는 그쪽이 받는다 |
| 자동 재생 정지 조건 | hover, 포커스, 슬라이드 터치, 탭 숨김 | 백그라운드, 스크린 리더 켜짐 |
| 키보드 | 컨트롤 영역에서 좌우 화살표(RTL 반전) | 해당 없음 |
| `CarouselMotion` 크기 | 컨테이너 폭 | `width`·`height` 필수(측정값, 양수 아니면 던짐) |

## 사진 묶음의 넘김

사진 묶음도 `Carousel`로 넘긴다. 메시지 안의 사진은 [미디어 앨범](chat-message.md) 표현을 먼저 쓴다. 제품은 활성 슬라이드만 조회하고
이미지 디코딩이 끝날 때까지 같은 자리 중앙에 Spinner를 둔다. `CarouselMotion`의 `navigation="counter"`는 이미 쓰는 화면을 위해서만 남아 있다.
