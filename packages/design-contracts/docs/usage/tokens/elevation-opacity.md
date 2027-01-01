# 그림자와 투명도

- 단계: 토큰
- 상태: 배포
- 지원: Web · Native
- 적용: 1.12.1
- 검토일: 2026-10-23
- 근거: `src/foundations.ts`(`shadow`·`opacity`·`stateLayer`·`overlay`·`backdrop`·`scrim`), `src/component-contracts.ts`(`floatingSurfaceContract`), `src/component-recipes.ts`(`dialogRecipe`·`sheetRecipe`·`toastRecipe`·`bottomCtaRecipe`), `packages/react/src/theme.ts`, `packages/react/src/styles.css`, `packages/react-native/src/primitives.tsx`
- 스토리북: `배포/토큰/표면과 움직임/그림자와 투명도`

## 언제 쓰나

면이 다른 면 위에 떠 있음을 보일 때(그림자), 비활성·누름·끌기 상태를 흐리게 할 때(투명도), 상태 덧칠의 세기와
모달 뒤 배경막을 정할 때 쓴다. HJM은 층을 색 단계보다 테두리와 그림자로 나누므로(모든 Surface tone이 `bg`를 칠한다)
떠 있는 면이 필요하면 그림자 토큰을 고른다.

## 값

### 그림자

| 토큰 | 값 | Web CSS 변수 | Native 경로 | 용도 |
| --- | --- | --- | --- | --- |
| `shadow.raised` | `#000000` 0.08 · radius 4 · offsetY 1 | `--hjm-shadow-raised` | `shadow.raised` | 바탕에서 살짝 뜬 면 |
| `shadow.floating` | `#000000` 0.12 · radius 12 · offsetY 4 | `--hjm-shadow-floating` | `shadow.floating` | 떠 있는 면: Dialog·Sheet·Toast·팝오버(`floatingSurfaceContract`), Surface `tone="raised"`(Web) |
| `shadow.overlay` | `#000000` 0.16 · radius 24 · offsetY 8 | `--hjm-shadow-overlay` | `shadow.overlay` | 화면 위에 가장 높이 뜬 면 |

`Card`와 떠 있는 `List`는 위 토큰 대신 `cardRecipe.lift`를 쓴다(2027-01-01 사용자 승인). 브랜드색의 넓고 옅은 겹과 좁은
겹 두 장이며 Native는 한 장이다. 검은 그림자는 흰 바탕에서 가장자리가 지저분해 보였다. 일반 Toast도 같은 그림자를 쓴다.
다크에서는 그림자 대신 `surface` 면으로 구분하고, 프로필이 `shadow.raised`를 바꿨으면 그 값을 따른다(`resolveCardLift`).

Web 변수는 `0 <offsetY>px <radius>px rgb(0 0 0 / <opacity>%)` box-shadow 문자열이다(blur = radius).

### 투명도

| 토큰 | 값 | Web CSS 변수 | Native 경로 | 용도 |
| --- | --- | --- | --- | --- |
| `opacity.disabled` | 0.5 | `--hjm-button-disabled-opacity`(Button) | `opacity.disabled` | 비활성 컨트롤 |
| `opacity.muted` | 0.72 | — | `opacity.muted` | 덜 중요한 내용(Calendar의 다른 달 날짜) |
| `opacity.pressed` | 0.86 | `--hjm-button-pressed-opacity`(Button) | `opacity.pressed` | 누르는 동안 |
| `opacity.dragged` | 0.64 | — | `opacity.dragged` | 끄는 중인 요소(Slider·Carousel·Toast 스와이프) |

### 상태 덧칠·배경막

| 토큰 | 값 | Web CSS 변수 | Native 경로 | 용도 |
| --- | --- | --- | --- | --- |
| `stateLayer.hover` | 0.06 | — | `stateLayer.hover` | 마우스 올림 덧칠 세기(`interaction.hover`) |
| `stateLayer.focus` | 0.08 | — | `stateLayer.focus` | 포커스 덧칠 세기 |
| `stateLayer.pressed` | 0.1 | — | `stateLayer.pressed` | 누름 덧칠 세기 |
| `stateLayer.selected` | 0.1 | — | `stateLayer.selected` | 선택 덧칠 세기 |
| `overlay.scrim` · `scrimDark` | `#000000` 밝은 테마 0.4 · 어두운 테마 0.6 | `--hjm-backdrop-modal`(테마별) | `resolveScrim(theme)` | Dialog·Sheet·Tour 뒤 배경막(미게시: 이전에는 두 테마 0.6). `backdrop.modal`·`scrim` 상수는 밝은 테마 값이므로 Native는 함수로 읽는다 |
| `overlay.veil` · `backdrop.veil` | `#000000` 0.25 | — | `backdrop.veil` | 화면을 가볍게 덮는 막 |

Native 경로의 이름은 `@hjmds/design-contracts/foundations` import다.

## 쓰는 법

HJM 컴포넌트에는 그림자를 감싸는 View·className으로 주지 않고 `elevation` prop(`"none"` · `"raised"` · `"floating"` · `"overlay"`,
`ElevationStep`)을 쓴다(2026-10-23). `Surface`는 생략하면 tone이 정하고(`raised` tone → raised), `IconButton`은 기본 `none`이며
채운 tone(`primary`·`secondary`·`danger`)만 받는다. Native는 같은 단계를 iOS `shadow*`와 Android `elevation`
(프로필이 없으면 `nativeElevationFallback` 4·8·16)으로 번역한다. 번뚝 `RaisedControl` 받침과 웹 `shadow-lg` className이 이 자리를 대신하던 우회다.

```tsx
// Web — Native도 같은 prop
<IconButton label={t("burn")} tone="primary" size="large" shape="circle" elevation="floating" onClick={burn}>{icon}</IconButton>
<Surface tone="default" elevation="floating" padding="sm">{notice}</Surface>
```

```tsx
// Web
// 제품 고유 떠 있는 카드: .product-floating { box-shadow: var(--hjm-shadow-floating); }
import { Surface } from "@hjmds/react/layout";

<Surface tone="raised" padding="md">{children}</Surface>
```

```tsx
// Native
import { Pressable, View } from "react-native";
import { opacity, shadow } from "@hjmds/design-contracts/foundations";

const s = shadow.floating;
<View style={{ shadowColor: s.color, shadowOpacity: s.opacity, shadowRadius: s.radius, shadowOffset: { width: 0, height: s.offsetY }, elevation: 4 }} />;
<Pressable style={({ pressed }) => ({ opacity: pressed ? opacity.pressed : 1 })} onPress={open}>{tile}</Pressable>
```

## 하지 말 것

- 새 그림자(`0 2px 6px rgba(0,0,0,.2)`)를 만들지 않는다. 세 단계 중 고른다.
- 그림자를 겹쳐 층을 표현하지 않는다. 한 면에는 하나만 쓴다. Card·`raised` Surface·`filled` List의 브랜드색 그림자(Web 두 겹)는 HJM이 소유한 예외다(`cardRecipe.lift`, 2027-01-01).
- 뜬 면에 그림자와 테두리를 함께 쓰지 않는다(미게시). 테두리는 그림자가 보이지 않는 어두운 테마나 그림자를 끈 프로필에서만 대신 그린다(`resolveSurfaceEdge`, Web `--hjm-overlay-edge`·`--hjm-surface-raised-edge`).
- 비활성을 투명도만으로 알리지 않는다. 컴포넌트 `disabled` prop을 써서 보조기기에도 알린다.
- 배경막 색·세기를 제품이 바꾸지 않는다. 모달은 HJM Dialog·Sheet가 배경막을 그린다.

## 플랫폼 차이

| 항목 | Web | Native |
| --- | --- | --- |
| 그림자 표현 | box-shadow 문자열(`--hjm-shadow-*`) | iOS `shadow*` 속성 + Android `elevation` |
| Surface `tone="raised"` | `--hjm-surface-raised-shadow`(프로필) 또는 `--hjm-shadow-raised` | `shadow.raised` + `elevation` 4 |
| `elevation` prop(Surface·IconButton) | `--hjm-shadow-<단계>`(Surface raised는 프로필 변수 우선) | 해당 `shadow.<단계>` + `elevation`(프로필 없으면 4·8·16) |
| HJM 목록 팝업 그림자 | `--hjm-shadow-floating`(Select·Menubar·DatePicker·Menu·Popover) | Modal 기반 메뉴는 해당 플랫폼 표면 계약 |

2026-10-06 후속 검수에서 정의만 있던 Web 그림자 변수를 실제 떠 있는 표면에 연결했다. CommandPalette·Tour 같은 큰 강조 표면은 `shadow.overlay`, 일반 popup·Surface는 `shadow.floating`을 쓴다. Native Surface의 별도 blur 6도 floating token으로 맞췄다. 포커스 링·선택 테두리·스위치 손잡이의 inset 표현은 높이 그림자가 아니므로 각 컴포넌트 상태 계약을 유지한다.

### 디자인 프로필

기본 프로필은 1.15.0, 후속 글자·토큰 소비 개선은 1.16.0부터 제공한다.

위 표는 프로필 없는 기본값이다. 앱이 [디자인 프로필](../../design-profile.md)을 선택하면 연결된
컴포넌트는 Web CSS 변수 또는 Native `theme.tokens`/semantic palette를 읽는다.
직접 foundations를 import한 값은 기본 상수이므로 프로필 변경을 따라가지 않는다. 현재 연결 API의 범위는
프로필 계약에서 확인하고 앱 CSS로 내부 값을 덮지 않는다.
