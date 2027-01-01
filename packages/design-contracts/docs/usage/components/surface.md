# Surface

- 단계: 컴포넌트
- 상태: 배포
- 지원: Web · Native
- 적용: 1.12.1
- 검토일: 2026-12-07
- 근거: `src/base-recipes.ts`(`surfaceRecipe`·`surfaceDefaults`·`surfaceGeometry`)
- 스토리북: `배포/컴포넌트/레이아웃/배경 영역`

## 언제 쓰나

배경·테두리·radius를 가진 **의미 없는 상자**가 필요할 때 쓴다. 다른 컴포넌트로 표현되지 않는
패널, 요약 영역, 이미지를 둥근 모서리 안에 자르는 틀이 여기에 속한다.

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 제목·본문·행동이 있는 콘텐츠 카드, 누르는 카드 | [Card](card.md) |
| 간격만 필요하고 상자는 필요 없음 | [Stack](stack.md) |
| 상태·경고를 알리는 상자 | [Notice](notice.md) |
| 설정·목록 행 | [ListRow](list-row.md), [List](list.md) |
| 화면 위에 뜨는 층 | [Sheet](sheet.md), [Dialog](dialog.md), [Popover](popover.md) |
| 콘텐츠 최대 폭·좌우 여백 | [Container](container.md) |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `Surface` | 기본 | `@hjmds/react`, `/layout` | `@hjmds/react-native`, `/primitives` |

### React Server Components의 import 경계

공개 guide가 HJM profile context를 서버 module에서 평가해 실패한 사례(2026-10-07)를 보완했다.
현재 main의 Web `/layout`은 client entry이므로 서버가 작성한 JSX children과 직렬화 가능한 props를
Surface로 넘길 수 있다. 서버 page 전체를 client로 바꿀 필요는 없다. 이 client entry는 1.16.0 변경이다. callback/ref 등 client 실행이
필요한 props는 소비 Client Component에서 만든다. 루트 barrel/다른 entry를 서버에 직접 import해도
된다는 보장은 아니다. [재현·검증](../../../../../docs/qa/2026-10-07-rsc-profile-boundary.md)을 따른다.

## 최소 사용 예

```tsx
// Web
import { Surface } from "@hjmds/react/layout";

<Surface as="section" padding="md" aria-label={t("order.summary")}>
  {children}
</Surface>
```

```tsx
// Native
import { Surface } from "@hjmds/react-native/primitives";

<Surface tone="raised" padding="md" layoutStyle={{ marginTop: 16 }}>
  {children}
</Surface>
```

## 축과 기본값

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `tone` | `default` · `raised` · `sunken` · `accent` · `subtle` · `selected` · `filled` | `default` | `raised`는 [카드와 같은 그림자](card.md#축과-기본값)(어두운 테마에서는 밝은 `surface` 면), `accent`는 테마 `bg` 바탕에 primary 색 1px 테두리(고른 표시로 쓰지 않는다. 어두운 테마에서 `filled` 카드 옆에 두면 꺼져 보인다). `selected`는 `filled`와 같은 `surface` 면에 `contentBrand` 2px 테두리. `filled`는 테마 `surface` 색으로 채운 묶음 카드이고, 바탕이 같은 색일 때만 가는 테두리를 그린다(아래 절, 미게시 2026-12-07·12-09). 나머지는 테마 `bg` 바탕에 테두리·그림자로 위계를 나타낸다 |
| `padding` | `none` 또는 spacing 토큰(`xxs`~`xxxl`) | `none` | — |
| `radius` | `sm` · `md` · `lg` · `xl` · `full` | `lg`(16) | `surfaceRecipe[tone].radius`. 직접 주면 그 값 |
| `elevation` | `none` · `raised` · `floating` · `overlay` | tone이 정함(`raised` tone → `raised`, 나머지 `none`) | 그림자 토큰 단계([그림자와 투명도](../tokens/elevation-opacity.md)). `none`은 raised tone의 그림자도 뺀다. 그림자가 있는 면은 내용을 자르지 않는다(Native `overflow: visible`). 떠 있는 안내·받침에 쓰고 className `shadow-*`나 감싸는 View로 그림자를 주지 않는다(미게시, 2026-10-23) |
| `bordered` | `boolean` | 생략 시 테두리 그림(`filled`는 바탕이 같은 색일 때만, `raised`는 어두운 뜬 시트 안처럼 면도 그림자도 구분되지 않을 때만, `floating`·`overlay`로 띄운 면은 dark·그림자 없는 프로필에서만) | `filled`·`raised`를 뺀 tone은 `borderAlways`라 `bordered={false}`로만 끈다. `filled`는 `bordered`로 강제로 켜거나 끈다. |
| 자식 자르기 | — | `raised` 외 자름 | `raised`를 뺀 tone은 둥근 모서리 밖으로 넘친 자식을 자른다. `raised`는 그림자가 잘리지 않게 자르지 않는다 |
| `as`(Web) | `div` · `section` · `article` | `div` | — |
| `layoutStyle` | `HjmCompositionStyleProp` | — | Surface 자신의 바깥 여백·폭·flex·`alignSelf`. Web·Native 모두 |

### 프로필 표면 질감(1.15.0 추가)

앱이 넣은 `designProfile.material.surface`를 자동으로 읽는다. `blurStrength`는 지원하는 Web에서 실제 배경 흐림을,
`insetShadows`는 안쪽 그림자를 그린다. Native는 루트 Provider의 선택형 `surfaceEffects` host와 inset capability를
한 번 등록한다. 사용할 수 없거나 투명도 줄이기 설정이면 불투명 표면을 유지한다. 효과와 입력은 서로 다른
subtree라 질감을 바꾸거나 host가 실패해도 본문/초안은 유지한다. [범위·등록·대비 계약](../../design-profile.md#surfacecard의-흐림과-안쪽-그림자)을 따른다.

## 배치

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 크기 | 폭은 부모를 따르고 높이는 내용이 정한다. `radius`를 생략하면 tone과 관계없이 카드 모서리 20(2027-01-01, 미게시), 테두리 1(`border` 색, `raised`는 그림자) | `styles.css` `.hjm-surface`, `surfaceRecipe` |
| 간격 | 기본 `padding`이 `none`이므로 안쪽 여백을 꼭 준다. 카드 안 내용은 `md` 16, 촘촘한 묶음은 `sm` 12. 여러 Surface를 세로로 쌓을 때는 [Stack](stack.md)으로 `md` 16(같은 묶음) 또는 `xxl` 32(섹션 사이, `layout.sectionGap`) | `surfaceDefaults`, `foundations.ts` `layout` |
| 순서·정렬 | 화면 여백 안에 놓는 카드·묶음 상자다. Surface 안에 Surface를 다시 겹치지 않고 안쪽 구분은 [Divider](divider.md)나 간격으로 한다 | — |
| 고정·스크롤 | — | — |
| 좁은 폭·큰 글자 | 긴 글자는 줄바꿈된다(`overflow-wrap: anywhere`) | `styles.css` `.hjm-surface` |

## 꼭 지킬 것

- 배치는 `layoutStyle`로만 한다. 배경·테두리 색·radius·그림자를 덮지 않는다.
  색은 제품 테마 토큰이 정하고, Surface마다 브랜드 색을 하드코딩하지 않는다.
- 안쪽 여백은 `padding` 토큰으로 정한다(기본이 `none`이라 내용이 테두리에 붙는다).
- Surface는 role을 갖지 않는다. 영역에 이름이 필요하면 Web은 `as="section"`과 라벨을 함께 준다.
- `raised` 안에 이미지를 넣으면 모서리가 잘리지 않는다. 모서리 자르기가 필요하면 다른 tone을 쓴다.

## 플랫폼 차이

| 항목 | Web | Native |
| --- | --- | --- |
| `style` | 받음(`layoutStyle`이 이김) | 타입에서 제외 |
| 요소 선택 | `as` | 없음(`View`) |
| 그림자(`raised`) | CSS | `elevation: 4`와 iOS shadow |
| ref | `forwardRef` | 없음 |
| import 경로 | `/layout` | `/primitives` |

### `sunken`·`subtle`·`accent`가 기본과 같은 바탕인 이유 (2026-12-07 확인)

유틸버스가 세 tone이 모두 기본 바탕으로 그려져 칸을 구분할 수 없다고 보고했다. renderer 결함이 아니다.
`surfaceRecipe`가 세 tone의 `background`를 모두 `bg`로 정한 것을 Web·Native가 그대로 그린다.
2026-09-29 canvas 토큰 정리(사용자 검토)에서 tone별 회색 채움(`sunken`=`surfaceAlt`, `default`=`surface`)을 없애고
면은 canvas 하나, 위계는 테두리·그림자로 나타내기로 했다. `accent`는 primary 색 테두리만 다르다. tone 이름은 기존
소비 코드가 깨지지 않도록 남아 있다.

그래서 이 tone들로는 **채운 칸을 만들 수 없다**. Surface에 `style`·임의 색을 덮지 않는다. 회색 채움을 쓰는 기존 공개
API였던 `Notice tone="info"`와 `IconTile frame="surface"`는 2026-12-08 포트폴리오 규칙 "회색 채움을 배경색으로 쓰지
않는다"에 따라 옅은 브랜드 색조(`surface.brand`)로 바꿨다(개발 소스·미게시). 둘 다 일반 칸 대용으로 쓰지 않는다. 회색 바탕 위 흰 카드는 아래 `filled`가 맡는다.

### `filled`: 회색 바탕 위 흰 카드 (미게시, 2026-12-07 사용자 승인)

유틸버스 미니앱 개편(토스·iOS 묶음 목록 모양)에서 사용자가 승인했다. 바탕(`bg`)이 회색인 테마에서 다른 tone은 모두
같은 회색에 테두리만 그려 "테두리 카드"로 보였고, 제품이 `surface` 색 View를 따로 그려 맞추고 있었다(유틸버스
`GroupedSurface`). 위 2026-09-29 결정(면은 canvas 하나)의 예외로, 이 tone 하나만 채움을 위계로 쓴다.

| 항목 | 값 |
| --- | --- |
| 바탕 | 테마 `surface` 역할(`surfaceRecipe.filled.background`) |
| 테두리 | 바탕이 카드와 같은 색일 때만 `border` 가는 선(`edgeOnMatchingGround`, `cardEdge`): 흰 캔버스(HJM 기본 light), `surface="elevated"` 시트·대화상자 안. 바탕이 다르면(회색 묶음 바탕, dark) 없음. `bordered`가 주어지면 그 값이 이긴다 |
| 모서리 | 카드 모서리 20(`resolveCardRadius`). `radius`를 주면 그 값 |
| 그림자·자르기 | 그림자 없음, 둥근 모서리 밖 자식은 자른다 |
| 목록 | 행을 같은 카드에 담을 때는 Surface로 감싸지 말고 [List](list.md) `appearance="filled"`를 쓴다 |

- **카드는 어떤 바탕에서도 보인다.** 바탕과 면 색이 다르면 채움이 위계이고, 같으면(HJM 기본 light, 유틸버스 흰 바탕
  `bg`·`surface #ffffff`) 가는 `border` 선이 카드를 나눈다. 2026-12-09 유틸버스가 회색·하늘색 바탕을 버리고 흰 바탕으로
  가면서 카드가 바탕에 녹아든 것을 테마마다 `default`로 바꾸게 하지 않고 HJM이 그리도록 고쳤다(개발 소스·미게시).
  Web은 테마가 `--hjm-card-edge`(같은 색이면 `border`, 아니면 투명)를 내보내고 `data-bordered="matching-ground"`가 읽는다.
- 카드 안에 다시 `filled` 카드를 겹치지 않는다. 안쪽 구분은 Divider나 간격으로 한다.
- 채운 회색 칸(`sunken` 채움)을 되살리는 결정이 아니다. 회색 칸이 필요하면 별도 사용자 결정이 먼저다.

### 선택 면

`tone="selected"`는 `surface` 배경과 `contentBrand` 2px 테두리를 사용한다. 보통 테두리와 브랜드색이 같은 테마(유틸버스 레몬)에서도
굵기로 구분되게 하려는 것이고, 굵어진 만큼은 안쪽으로 그려 내용이 움직이지 않는다. 선택 Card는 `cardRecipe.selectedTone`을 통해 이 면을 쓴다.
2026-12-24까지는 회색 면(`surfaceSelected`)이었다. 유틸버스 밸런스 게임에서 고른 카드가 흰 카드 옆에서 꺼진 것처럼 보였고,
콘텐츠 블록을 회색으로 채우지 않는다는 규칙과도 어긋나 바꿨다. 칩·탭·카드형 선택지의 중립 선택 면은 그대로다.
포커스 위치를 선택 면으로 대신하지 않는다.
