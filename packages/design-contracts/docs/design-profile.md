# 디자인 프로필 계약

검토일: 2027-01-01 · 프로필 주입은 1.15.0, 글자 역할·줄무늬·토큰 소비 개선은 1.16.0부터 · 내장 테마 삭제는 미게시(2.11.2 이후)

HJM은 기본 테마를 하나만 갖는다. 색과 개성은 앱이 넣는다. 2027-01-01 사용자 결정으로 내장 테마 10종을 삭제했다. 쓰는 제품이 없었기 때문이다.

- 출시하는 앱은 자기 브랜드색을 넣는다. HJM 기본색 그대로 출시하지 않는다.
- 색만 바꾸면 `brandPalette`, 모서리·그림자·서체·재질까지 바꾸면 `designProfile`을 쓴다.
- 상태색(`ACCENTS`·`accentFill`)과 대비 검사는 HJM이 갖는다.

## 소유권과 공개 경로

`@hjmds/design-contracts/design-profile`은 `defineHjmDesignProfile`, `resolveDesignProfileSurfaceMaterial`, `HjmDesignProfile`, `HjmDesignProfileInput`을 제공한다. 이름을 골라 쓰는 테마 목록과 `extends`는 없다.

제품은 설정 파일에 필요한 축만 적는다. 설정은 Web/Native renderer를 import하지 않는다. 글꼴 자산의 설치·라이선스·로딩, 브랜드 자산, 데이터·권한·라우팅·서버 확정은 제품이 소유한다. HJM은 지원하는 표현·행동·배치와 환경 대체 경로를 소유한다.

```ts
import { defineHjmDesignProfile } from "@hjmds/design-contracts/design-profile";

// "#…"는 제품이 정한 값의 자리다.
export const productDesign = defineHjmDesignProfile({
  id: "product-design",
  palette: {
    light: { primary: "#…", contentBrand: "#…" },
    dark: { primary: "#…", contentBrand: "#…" },
  },
  tokens: { radius: { sm: 4, md: 8, lg: 12 } },
  compositions: { collection: "cards" },
});
```

이 helper는 검증한 불변 프로필을 만든다. 입력 없이 부르면 HJM 기본이다. 결과를 Web `HjmProvider.designProfile`, Native `HjmNativeProvider.designProfile`에 넣는다. 부분 JSON을 Provider에 바로 넣지 않는다. 중첩 Provider는 가장 가까운 프로필을 물려받고, `defineHjmDesignProfile()`을 넣으면 그 범위의 프로필은 기본으로 돌아간다. `brandPalette`는 프로필 팔레트 위에 놓인다.

한 앱이 여러 모습을 가지면 공통 입력을 객체로 두고 펼쳐 쓴다. 기록·계정·라우팅 상태를 프로필에 넣거나 프로필 id를 React key로 쓰지 않는다. 화면 예시는 [제품 프로필 넣기](usage/compositions/design-profile-comparison.md)에 있다.

## 축과 기본값

| 축 | 기본값 | 앱이 바꿀 수 있는 것 |
| --- | --- | --- |
| palette | HJM light/dark 팔레트 | light/dark별 semantic key. 6자리 hex |
| tokens | HJM radius/fontFamily/typography/heading/shadow | 모서리·서체 역할·글자 행간과 굵기·그림자. 폰트 파일은 앱이 불러온다 |
| controls | 없음(각 컴포넌트 기본값) | 버튼 `appearance`·`shape`, 화면 출구 `appearance` |
| material | canvas/card/surface 모두 null | 배경 무늬(mesh/glow/grain/noise/ruled), 표면 흐림·채움·안쪽 그림자 |
| interactions | contentTransition=fade, selectionMotion=slide | fade/rise/slide/scale, none/slide |
| compositions | collection=rows, toolbar=inline | rows/cards/grid, inline/collapsible |
| screens | overview=dashboard | dashboard/editorial/landscape |

적지 않은 값은 light/dark와 역할마다 따로 기본값으로 채운다. 결과는 재귀적으로 동결하고, 호출자의 배열과 객체는 복사해 쓰므로 앱의 원본은 그대로다.

다음은 거부한다: 지정한 색 쌍의 대비 미달, 잘못된 색 형식, `radius.full` 변경(원과 pill의 뜻이 깨진다), 24px를 넘거나 11px보다 작은 글자, 범위를 벗어난 그림자·질감, 지원하지 않는 변형 이름. 이 검사는 완성 화면의 접근성 인증이 아니다.

밝은 모드 바탕을 많이 어둡게 정할 때는 `ACCENTS.light` 글자도 따로 확인한다. Notice 같은 상태 문구가 쓰는 이 색은 프로필이 바꾸지 않고 위 검사에도 들어 있지 않다.

## 기존 API 비교와 연결 순서

- 기존 Provider/brandPalette/environment는 유지한다. 프로필은 별도 환경 축이 아니라 네 단계의 표현/배치 기본값이며 명시적인 props가 우선한다.
- `ContentTransition`의 fade/rise/slide/scale와 `SegmentedControl`·`Tabs`의 selectionMotion을 재사용한다. Tabs의 명시 appearance가 우선이며 세로는 standard다. 없는 피드백 엔진을 제공했다고 표시하지 않는다.
- Surface와 Web 테마 변수, Native tokens 및 직접 foundation을 읽는 소비자를 함께 연결한다. `tokens.radius` 값 정의만으로 전체 컴포넌트 적용을 주장하지 않는다.
- 구성은 기존 Grid/List/Collapsible/도구 묶음과 공개 슬롯을 대조한다. 화면은 기존 ScreenLayout의 제목·본문·상태·주 행동 계약을 유지하며 배치 변형을 추가한다. 같은 화면의 데이터/초안을 variant subtree 안에 저장해 전환 시 버리지 않는다.
- 질감은 optional EffectSurface renderer의 host/peer 경계를 유지한다. 프로필의 descriptor 정의만으로 native SVG peer 설치나 실제 표시를 보증하지 않는다.

## 현재 연결 범위

프로필은 양 플랫폼 Provider, 기본 Text/Surface/Button·필드 모서리, ContentTransition, SegmentedControl·Tabs, ScreenLayout, 선택형 OverviewScreen과 아래 절의 컴포넌트에 연결돼 있다. 모든 공개 컴포넌트에 자동으로 반영된다는 뜻은 아니다. ScreenLayout은 프로필이 없으면 기존 기본 배치를 쓴다.

2026-10-07 브라우저 확인은 [후속 QA](../../../docs/qa/2026-10-07-design-profile-research.md), iOS 개발 호스트 확인은 [Native QA](../../../docs/qa/2026-10-07-native-reference-validation.md)에 있다. 둘 다 삭제한 내장 테마로 본 과거 기록이다. Android·실물 기기·Release 성능·VoiceOver 순회는 미확인이다.

## 제목 단계 지정하기

`tokens.heading`은 `level1`~`level5`의 fontSize/lineHeight/fontWeight를 부분 지정한다.
현재 Heading은 두 renderer 모두 이 값으로 그리고 문서 `semanticLevel`과 textScale을
따로 유지한다. 기본은 foundation의 24/24/24/20/18px이다.

**글자 크기 상한(2026-10-17 사용자 결정, "글자 너무 커", "큰 글자 정책은 없애").** 프로필의
`typography`와 `heading` 어느 단계도 `typography.heading`의 24px를 넘을 수 없고, 넘으면 `RangeError`다.
앱의 개성은 팔레트·서체 역할·그림자·모서리·구성 축으로 낸다.

```ts
const productDesign = defineHjmDesignProfile({
  tokens: { heading: { level3: { fontWeight: "700" } } },
});
```

적지 않은 값은 HJM 기본값을 쓴다. `tokens.typography.heading`은 Heading level1~3,
`titleLarge`/`title`은 level4/5의 변경 기본값이며, 같은 필드에 명시한 `tokens.heading`이
우선한다. 나머지 프로필 축·본문 Text typography와 문서 순서는 바꾸지 않는다.
지원하지 않는 persisted heading 단계는 조용히 무시하지 않고 거부한다.

## 오버레이·선택 입력의 프로필 연결 보완

2026-10-07 실제 소비 경로 대조에서 Web의 Dialog/Sheet/Toast 전용 그림자 변수와 Native의
Dialog/AlertDialog/Sheet, Select/Combobox, Notice/Progress/Skeleton/Toast가 프로필의 해당
역할 대신 foundation/recipe 값을 직접 읽었다. Provider 값만 바꾸는 방식으로는 동일 화면의
카드와 열린 오버레이가 다른 표현을 유지했으므로 기존 API의 소비 경로를 연결했다.

- Web Dialog/Sheet와 Native Dialog/AlertDialog/Sheet는 `tokens.shadow.floating`을, 일반 Toast는 2027-01-01부터 Card와 같은 `tokens.shadow.raised`를
  읽는다. 프로필 없는 소비자는 각 recipe의 기존 그림자와 Native elevation을 유지한다.
- Native에서 모서리의 역할 이름은 각 recipe가 정하고 값은 Provider의 `tokens.radius`가 정한다.
  원·pill의 full=999, Sheet 하단의 바닥 모서리 0, 명시한 Skeleton 반지름은 유지한다.
- Android elevation은 별도 플랫폼 그림자를 그리므로 프로필 opacity=0이면 elevation도 0이다.
  나머지는 radius/offsetY의 최대값으로 근사한다. CSS blur와 기기 그림자의 픽셀 동등성을 뜻하지
  않는다. [플랫폼 근거](https://reactnative.dev/docs/view-style-props#elevation).
- 액션·선택·초안·Modal lifecycle·safe area·키보드 처리는 바꾸지 않는다. Liquid Toast의
  managed presentation은 기존 별도 표현 host가 계속 소유한다.

오버레이 토큰 연결만으로 모든 질감이 적용되는 것은 아니다. 아래 Surface 질감 연결과 다른 컴포넌트의
직접 토큰/recipe 소비 경로는 따로 대조한다.

## Surface/Card의 흐림과 안쪽 그림자

`material.surface`는 Surface와 그 소비자인 Card에 연결된다. 새 wrapper나 상태 엔진을 만들지 않는다.
EffectSurface는 mesh/glow/noise/grain/ruled 장식이며, ProgressiveBlur는 스크롤·입력 가림을 판단하는 가장자리
마스크다. 배경 영역 전체의 blur/inset은 이들과 역할이 달라 Surface가 소유한다.

| 필드 | 생략하면 | 범위와 실제 사용 |
| --- | --- | --- |
| `material.surface` | null(평범한 표면) | 객체를 주면 빠진 필드를 아래 값으로 채운다 |
| `blurStrength` | 0 | 0~1. Web은 1을 32px로 옮긴다. Native 강도는 기기별로 보정하며 픽셀 동등성이 아니다 |
| `fillOpacity` | 1 | 0.85~1. blur가 0이거나 지원되지 않으면 불투명 |
| `insetShadows` | 빈 배열 | 최대 2개. color 6자리 HEX·opacity 0~1·radius 0~96·offsetX/Y -96~96 |

바깥 그림자와 모서리는 기존 `tokens.shadow`·`tokens.radius` 역할을 계속 읽는다.
비치는 면을 원하면 팔레트의 약한 색(`textSub`·`textWeak`·`borderControl`)을 더 진하게 정한다. 대비가 빠듯하면
아래 보정이 면을 불투명하게 만든다. HJM 기본 밝은 팔레트는 그대로 쓰면 항상 불투명이 된다.

```ts
const productDesign = defineHjmDesignProfile({
  material: { surface: { blurStrength: 0.5, fillOpacity: 0.9 } },
});
```

`resolveDesignProfileSurfaceMaterial(profile, finalThemePalette)`는 Provider의 최종 제품 팔레트에서
bg 위의 기존 대비 쌍이 검정/흰색 배경 합성 후에도 유지되도록 요청 opacity를 0.01씩 높인다.
질감 뒤의 실제 이미지가 글자 대비의 근거가 될 수 없기 때문이다. 두 renderer는 같은 엔진인
`@hjmds/design-contracts/palette-contrast`의 `resolveSurfaceFillOpacity(requested, palette)`를 읽는다.
이 palette-only 진입점 덕분에 일반 Provider는 선택형 프로필 모듈을 runtime import하지 않는다. 이 함수는 장식·선택된 입력·이미지·
실제 화면 전체 접근성을 인증하지 않는다. inset의 가장자리와 미디어/결과 상태는 실제 화면에서도 확인한다.

### Web

Provider가 네 surface CSS 변수를 매번 해석한다. 안쪽 Provider에 기본 프로필을 넣으면 바깥의 표면 질감이 지워진다.
실제 `backdrop-filter` 또는 Safari의 prefixed 속성을 지원할 때만 투명 fill을 쓰고, OS
`prefers-reduced-transparency: reduce`이면 opaque/none으로 대체한다. blur=0이면 `none`으로
내보내므로 평범한 Surface에 불필요한 backdrop stacking context를 만들지 않는다.

### Native의 한 번 등록하는 host

`HjmNativeProvider.surfaceEffects`는 `renderBackdrop({ strength, theme })`와 `insetShadows`를
제품 루트에서 공급한다. 중첩 Provider는 그대로 상속하며 `{}`는 그 subtree를 해제한다.
core renderer는 Expo/Skia/blur 라이브러리를 import하지 않는다. `renderBackdrop`은 실제 backdrop
React element를 반환하고 사용할 수 없으면 null을 반환한다. callback은 앱 setup에서 안정적으로 둔다.

- iOS는 [AccessibilityInfo](https://reactnative.dev/docs/0.81/accessibilityinfo)의 투명도 줄이기 설정을
  한 번 관찰한다. unknown/reject/설정 활성화는 불투명이다. 실시간 이벤트가 초기 비동기 응답보다 우선한다.
- 장식만 pointer/접근성에서 제외하고 모서리 clip을 한다. 본문은 stable keyed sibling이므로 optional host
  실패·테마 전환이 초안을 remount하지 않는다. 실패는 opaque로 대체하고 host 함수 교체/질감 변경 때만 재시도한다.
- `insetShadows=true`는 제품이 [RN New Architecture와 Android API 29 이상](https://reactnative.dev/docs/0.81/view-style-props#boxshadow)을 확인한 경우만 쓴다. 기본 false이며 core는 기존 architecture도 지원한다.
- [Expo BlurView](https://docs.expo.dev/versions/latest/sdk/blur-view/)를 쓰는 Android 제품은 먼저 렌더한
  BlurTargetView의 ref를 host에 공급한다. Target은 효과가 그려지는 범위를 덮어야 한다. Showcase는 API31 미만을
  불투명으로 유지하며, 지원 기기에서 strength×100과 `dimezisBlurViewSdk31Plus`를 쓴다.

```tsx
// 선택형 blur 모듈이 설치된 제품 host. capability 확인과 Target 배경은 제품 setup 소유.
const effects = useMemo(() => ({
  insetShadows: hostSupportsInsetShadows,
  renderBackdrop: ({ strength, theme }: { strength: number; theme: "light" | "dark" }) =>
    hostSupportsBlur ? <BlurView style={StyleSheet.absoluteFill} blurTarget={targetRef}
      intensity={strength * 100} tint={theme} blurMethod="dimezisBlurViewSdk31Plus" /> : null,
}), [hostSupportsBlur, hostSupportsInsetShadows, targetRef]);

<HjmNativeProvider designProfile={productDesign} surfaceEffects={effects}>{children}</HjmNativeProvider>
```

Web 실제 표시·Native mock-host 회귀·기기 미확인 범위는 [QA 기록](../../../docs/qa/2026-10-07-design-profile-research.md)에 보존한다.
오버레이/상단 바 등 Surface를 쓰지 않는 모든 공개 소비자에 이 material까지 반영 완료한 것은 아니다.


## 모서리·서체 소비 경로 보완

2026-10-07 후속 감사에서 Native의 날짜·태그·약관·목록·메뉴·상단 바·저장 컬렉션 등은
recipe가 정한 역할을 foundation에서 직접 읽어 프로필의 모서리를 놓쳤다. 같은 공개 API가
Provider의 `tokens.radius`에서 역할을 해석하도록 연결했다. 원·pill의 full, 날짜 셀의 원형,
selection glyph의 고정 geometry는 별도 계약으로 유지한다. 테마가 상태 엔진을 대체하지 않는다.

PasswordField large, Calendar custom content, CodeBlock, optional GestureSheetInput도
Provider typography를 읽는다. PasswordField는 같은 줄 높이로 프레임을 계산하며 size recipe는
최소 높이로만 사용한다. CodeBlock의 `fontFamily.code`는 Web CSS 변수와 Native host로 연결하고
글자 확대는 한 번만 적용한다. 사용자 font 등록·실기기 glyph/줄바꿈은 제품 검증 대상이다.

구조 비교 근거: [Tailwind theme 변수](https://tailwindcss.com/docs/theme)는 서체·모서리 등
범주별 token과 실제 소비 utility를 연결하고, [shadcn theme](https://ui.shadcn.com/docs/theming)는
semantic foreground/background와 공유 radius scale을 소비 컴포넌트에 연결한다. HJM도 기존
semantic role을 재사용하되 CSS 생성기·단일 비율 radius를 새 의존성으로 도입하지 않는다.
기존 프로필의 sm/md/lg/xl 개별 값과 네이티브 번역·상태 계약을 유지하는 선택이다.


## Native UI 서체의 실제 host 연결

2026-10-07 raw Text/TextInput 대조에서 Text는 UI 서체를 읽었지만 FieldRenderer,
Combobox, NumberField, Slider, TagsInput, optional GestureSheetInput과 CodeBlock 제목은
시스템 서체를 유지했다. [React Native 텍스트 상속](https://reactnative.dev/docs/text)은 Text
하위 트리에 한정되므로 상위 View 스타일만으로 해결하지 않는다. 내부 font resolver를 공유하고
각 입력/라벨 host에서 Provider의 UI 역할을 읽는다. CodeBlock 원문만 code 역할을 유지한다.
고정 체크·닫기 glyph와 투명 OTP editor는 기존 의미를 유지한다.

기본 UI stack 전체는 Native OS 서체로 유지한다. 첫 항목만 비교하면 제품이 직접 등록한
`ui: ["Inter"]`까지 기본 stack으로 오인하므로 전체 stack과 비교한다. 제품의 명시적인 named
font는 첫 항목을 Native에 전달한다. Native는 CSS fallback 목록을 그대로 해석하지 않는다.
`ui-monospace`/`monospace`는 기존 iOS Menlo·Android monospace로 번역한다. 나머지 제품 font는
유효한 플랫폼 등록 이름과 글리프/굵기 지원을 제품이 검증해야 한다. 제품 자산은 HJM에 번들하지 않는다.

TagsInput의 실제 입력칸은 body 글자·줄 높이와 같은 controlled scale을 한 번만 읽는다.
부모/중첩 프로필 전환은 입력 요소·초안·NumberField의 미확정 숫자·검색어를 유지한다.
[Refero token 지침](https://styles.refero.design/ai-agents/css-variables-design-tokens)의 역할 소비,
[컴포넌트 비교](https://styles.refero.design/ai-agents/component-design-prompts)의 반복되는 서체 역할,
[검수 지침](https://styles.refero.design/ai-agents/agentic-ui-quality-checklist)의 실제 상태 검토를
기존 HJM 계약과 대조한 후속 보완이다. linked 제품 소스와 모든 상태를 검수한 결과는 아니다.
실제 기기의 폰트 로딩·텍스트 줄바꿈·접근성 증거는 계속 별도 검증한다.

## 팝오버와 하단 chrome의 그림자 상속

2026-10-07 추가 소비 감사에서 Web Popover의 inline recipe 값과 Native BottomCTA·
floating/capsule BottomNavigation의 recipe 그림자가 프로필을 우회하는 것을 확인했다.
기존 API에 `shadow.floating`을 연결했다. bar는 무그림자를 유지하고 BottomCTA는 footer가
위 콘텐츠와 겹치는 역할이라 offsetY의 절댓값을 위쪽으로 뒤집는다(bottomCtaRecipe 근거).
별도의 그림자 토큰/엔진을 추가하지 않는다. Native의 0-opacity는 iOS 값뿐 아니라 기존
공통 helper로 Android elevation도 제거한다. 프로필 없는 경로는 이전 renderer 외형이다.

양 Showcase의 같은 저장/실패 행동은 공개 BottomCTA로 비교하고 Web chrome 비교에는
기존 공개 Popover를 연결했다. 열린 초안/포커스·safe area·선택 route·행동 소유권 검증과
Native 기기 미확인 범위는 [QA](../../../docs/qa/2026-10-07-design-profile-research.md)에 남긴다.

## 선택형 리퀴드 알림의 프로필 소비

2026-10-07 optional Native `/toast-liquid`를 별도로 대조한 결과 settled 카드와 RN 내용 clip은
고정 모서리 12, Skia 그림자는 foundation `raised`를 읽고 있었다. 가장 가까운 프로필의
`radius.lg`와 `shadow.raised`로 연결한다. 일반 Toast의 `floating`과 합치지 않은 이유는
[기존 깊이 검토](../../react-native/docs/liquid-toast.md#current-shape--2026-10-02)에서 정한 얕은 카드 역할이다.
프로필 없는 소비자는 이전 12와 raised를 유지한다. 그림자의 양방향 offset을 포함해 Canvas
네 가장자리의 paint 여유를 함께 계산한다. 프로필이 얕은/무그림자를 고르면 그 값도 그대로 소비한다.

`buildLiquidToastGeometry`는 네 번째 선택 인자로 유한한 0 이상 settled radius를 받는다(기본 12).
모서리는 측정 폭·높이의 절반으로 제한한다. 원형 origin, 큐, 행동·닫힘, 모션 감소·화면 읽기
fallback은 유지한다. Web은 일반 Toast fallback이므로 Native 효과를 양 플랫폼 제공으로 세지 않는다.
선택 peer는 optional subpath에 유지하며 새 공개 컴포넌트나 상태 엔진을 추가하지 않는다.
실제 기기 외형·제스처·음성·성능은 [QA](../../../docs/qa/2026-10-07-design-profile-research.md)의 미확인 범위다.


## 제목·읽기용 본문을 다른 서체로 지정하기

2026-10-07 A-05/C-T01 적용: optional `tokens.fontFamily.display/reading`은 제목과 본문 역할을
독립적으로 지정한다. 생략하면 현재 ui stack을 따르므로 기존 ui-only 제품 설정은 유지된다.
Heading/Text의 의미·크기·굵기와 입력/버튼의 ui는 바꾸지 않는다. `Text.fontRole`로 명시 역할을 선택한다.
[역할 계약](font-roles.md)과 [사용 지침](usage/tokens/font-roles.md)을 따른다. 이 추가 API는 1.16.0부터 제공한다.

## 종이 줄무늬와 앱 소유 표현

2026-10-07 A-02의 줄무늬는 기존 점/노이즈와 구분되는 표현이라 EffectSurface의 정적 ruled 레이어로 보완했다.
앱이 `material.canvas`에 `layers: ["grain", "ruled"]`와 `ruledSpacing`을 적는다. 실제 내용은 회전하거나 선의 기준에
맞추지 않으며, 새로운 종이 상태/입력 엔진은 없다.
1.16.0부터 제공하며 [사용 지침](usage/compositions/paper-surface.md)과 [질감 계약](effect-surface.md)을 따른다.


## 플로팅 실행 버튼의 깊이 상속

2026-10-07 후속 소비 감사에서 FAB의 양 renderer가 floating recipe 값을 직접 읽어
무그림자 앱 테마에서도 그림자가 남았다. 기존 `shadow.floating`을 연결하며 Native는
공통 elevation 해석기를 재사용한다. 0-opacity는 Android 그림자도 제거한다. FAB의 원/pill은
고정된 행동 geometry라 radius 변경 축으로 흡수하지 않고, 클릭·포커스·접힘·여백은 유지한다.
새 공개 API 없이 같은 컴포넌트의 소비 경로를 고친 변경이며 npm 게시 상태는 별도다.

## 다중 토글의 모서리 상속

2026-10-07 후속 점검에서 ToggleGroup의 두 renderer가 숫자로 확정된 recipe 모서리를
읽어 profile 형태 변경을 놓쳤다. `tokens.radius.md`를 소비하며 profile이 없는 기존
사용과 standalone Web은 recipe 12를 유지한다. Web은 가까운 Provider의 기존 CSS 변수를
사용해 작은 optional 진입점의 Provider runtime 의존성을 늘리지 않는다. Native는 가까운
theme에서 역할을 읽는다. 다중 선택·비활성·같은 항목/초점은 그대로이며 새 엔진·prop은 없다.
Web light/dark 실제 스타일·키보드와 Native 모의 호스트의 상태 유지, 안쪽 Provider의
기본값 복귀를 검증했다. 이 수정의 실제 Native 기기·AT·Release 성능·npm 게시는
[QA](../../../docs/qa/2026-10-07-design-profile-research.md)와 구분하는 미확인 범위다.

### 일반 버튼 기본값 (미게시)

`controls.button?: { appearance?: "flat" | "raised"; shape?: "rounded" | "pill" }`은 제품의 공통 버튼 표현을 한 번 선택한다.
생략하면 기존 프로필/기본값을 유지한다. 정규화된 button에는 두 값이 모두 있고 개별 Button prop이 이를 이긴다.
이 데이터는 frame 선택만 소유하며 disabled/loading/선택/실행·포커스·측정은 기존 HJM Button이 계속 맡는다.
입체 버튼이 필요했던 다에리의 제품 상태 엔진을 없애기 위해 추가했다. 앱 자체의 햅틱 허용/전송 요청은 제품에 남긴다.
Native에서 서체를 적지 않고 controls만 고른 프로필은 호스트의 `fonts="pretendard"` 설정을 유지하고,
프로필에 별도 UI 서체를 명시하면 그 서체를 우선한다.

### 화면 출구 모양 (미게시, 2026-12-09)

`controls.screenExit?: { appearance?: "plain" | "plate" }`은 ScreenLayout·TopBar·AuthScreen `exit`(뒤로·닫기)의 모양을 제품 단위로 고른다.
`plain`(기본)은 글리프만, `plate`는 화면 바탕색 원에 카드와 같은 옅은 테두리를 두른 원형 판(IconButton `outline`·`circle`)이다.
호출마다 고르는 prop은 두지 않는다. 한 앱 안에서 출구 모양이 섞이지 않게 하기 위해서다. 회색 채움이 아니라 테두리로 구분한다.
유틸버스 만들기 화면에서 헤더에 X만 혼자 있고 그 아래 큰 질문이 붙어 어색해 보인다는 지적이 있었다. 사용자가 iOS 시트처럼 둥근 닫기와 가운데 제목을 고른 데서 추가했다.
