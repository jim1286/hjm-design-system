# DesignSystemProvider

- 단계: 컴포넌트
- 상태: 배포
- 지원: Web · Native
- 적용: 1.12.1
- 검토일: 2027-01-01
- 근거: [DesignSystemProvider](../../design-system-provider.md), [브랜드 경계](../../brand-boundary.md)(브랜드 규칙 단일 원본), [테마 주입](../../theming.md), [팔레트 결정](../../theme-palette.md)
- 스토리북: `배포/컴포넌트/기반 기능/디자인 시스템 설정`

## 언제 쓰나

앱 루트에 한 번 둔다. theme(light/dark/system)·방향·글자 배율·reduced motion을 해석하고, 제품 브랜드색을
HJM semantic token 위에 얹는 **유일한 진입점**이다. HJM은 기본 테마를 하나만 갖고, 출시하는 앱은 여기에 자기 브랜드색을 넣는다. Native HJM 컴포넌트는 테마를 이 Provider에서 읽으므로
Provider 없이 렌더하면 예외가 난다. 화면 일부의 밀도·테마만 바꿀 때는 중첩 Provider를 둔다. 화면 일부의 바탕·표면 같은 몇 색 역할만 바꿀 때는 중첩 Provider에 그 역할만 `brandPalette`로 넘기고 `brandPaletteMode="extend"`를 준다. 제품에서 상위 덮어쓰기를 누적하는 scope 컴포넌트를 만들지 않는다.

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 브랜드색을 컴포넌트마다 넣고 싶다 | Provider `brandPalette` 한 번(컴포넌트 `style`로 칠하지 않는다) |
| 컴포넌트 하나만 촘촘하게 | 해당 컴포넌트의 `density` prop |
| 명령형으로 Dialog·Sheet 열기 | [Dialog](dialog.md)의 `OverlayStackProvider`(Web) |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `HjmProvider` | 기본 — Web | `@hjmds/react`, `/provider` | 없음 |
| `HjmNativeProvider` | 기본 — Native | 없음 | `@hjmds/react-native`, `/provider` |

테마 값은 Web `useHjmTheme()`, Native `useHjmNativeTheme()`로 읽는다(둘 다 Provider 밖에서는 예외).

### React Server Components에서 설정 주입

2026-10-07 공개 guide의 profile context 오류를 같은 원인인 Provider entry에서도 보완했다.
현재 main의 Web `/provider`는 client entry이다. 서버는 contracts의 `defineHjmDesignProfile`로 만든
직렬화 가능한 제품 설정과 서버 JSX children을 넘기며, hook·브라우저 관찰은 Provider 경계 안에서
실행된다.1.15.0 게시본에는 이 client directive 보완이 없으므로 제품의 client wrapper를 유지한다.
다른 Web entry와 루트 barrel의 RSC 지원은 이 변경으로 보장하지 않는다.
[실제 Next 재현·검증](../../../../../docs/qa/2026-10-07-rsc-profile-boundary.md)을 참고한다.

## 최소 사용 예

```tsx
// Web
import "@hjmds/react/styles.css";
import { HjmProvider, type HjmBrandPalette } from "@hjmds/react/provider";

// 제품이 정한 브랜드 key만 넘긴다. "#…"는 제품 docs/DESIGN.md의 값 자리이며 HJM 기본값이 아니다.
const PRODUCT_BRAND_PALETTE = {
  light: { primary: "#…", contentBrand: "#…" },
  dark: { primary: "#…", contentBrand: "#…" },
} satisfies HjmBrandPalette;

<HjmProvider theme="system" brandPalette={PRODUCT_BRAND_PALETTE}>
  <App />
</HjmProvider>
```

```tsx
// Native — SafeAreaProvider 안. PRODUCT_BRAND_PALETTE는 Web과 같은 제품 값(HjmNativeBrandPalette)
import { HjmNativeProvider } from "@hjmds/react-native/provider";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const insets = useSafeAreaInsets();

<HjmNativeProvider theme="system" brandPalette={PRODUCT_BRAND_PALETTE} safeAreaInsets={insets}
  keyboardDoneLabel={t("keyboard.done")}>
  <App />
</HjmNativeProvider>
```

```ts
// 제품 테스트: 팔레트를 바꿀 때마다 돈다
import { checkBrandPaletteContrast } from "@hjmds/design-contracts/palette-contrast";
expect(checkBrandPaletteContrast(PRODUCT_BRAND_PALETTE)).toEqual({ light: [], dark: [] });
```

## 축과 기본값

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `theme` | `system` · `light` · `dark` | `system` | — |
| `direction` | `ltr` · `rtl` | `ltr` | — |
| `textScale` | 연속값 | `1` | — |
| `reducedMotion` | `true` · `false` | `false` | — |
| `minimumVisualTarget` | `true` · `false` | `false` | 작은 컨트롤의 표시 높이를 최소 44로 올리는 선택 기능. 2026-10-21 사용자 지시로 포트폴리오 앱·웹은 `false`를 사용한다. 터치 확장 `hitSlop`과 별개다 |
| `brandPalette` | `{ light?, dark? }` | — | 각각 `ThemeColors` key 중 필요한 것만 넘긴다(부분 병합). 상태 강조색은 덮을 수 없다. 중첩 Provider는 가장 가까운 상위의 값을 물려받는다 |
| `brandPaletteMode` | `"replace"` · `"extend"` | `"replace"` | 중첩 Provider에서 `brandPalette`가 상위 팔레트를 대체할지(`replace`), theme별로 상위 위에 넘긴 역할만 덮을지(`extend`) 정한다. `brandPalette` 없이는 효과 없음(개발 소스·미게시, [브랜드 경계 §1.1](../../brand-boundary.md#11-하위-범위의-일부-역할만-바꾸기--brandpalettemode-개발-소스미게시)) |
| `designProfile` | `HjmDesignProfile` | 가장 가까운 상위 프로필 또는 없음 | 모서리·그림자·서체·재질까지 바꿀 때 쓴다. 1.15.0 추가, 글자 역할은 1.16.0부터. 앱이 `defineHjmDesignProfile`로 만든 결과만 넣는다. [프로필 계약](../../design-profile.md)의 토큰·질감·전환·구성·화면 기본값을 상속한다 |
| `value` | `DesignSystemProviderValue`(`resolveDesignSystemProviderValue` 결과) | — | 테스트·스토리·임베딩용. 환경 prop·`brandPalette`·`designProfile`과 함께 쓸 수 없고(타입이 막는다), 주면 OS theme·모션 관찰과 상위 `brandPalette` 상속이 멈춘다 |
| `surfaceEffects`(Native) | `{ renderBackdrop?, insetShadows? }` | 상위 host 또는 없음 | 1.15.0 실험 API. 실제 blur host·inset capability를 한 번 등록하며 `{}`로 하위 영역을 해제. [Surface 질감 계약](../../design-profile.md#surfacecard의-흐림과-안쪽-그림자) |
| `safeAreaInsets`(Native) | `{ top?, right?, bottom?, left? }`(pt) | `{}` | 보통 `useSafeAreaInsets()` 결과. 중첩 Provider는 가장 가까운 상위 값을 물려받는다 |
| `keyboardDoneLabel`(Native) | 문자열(i18n, 빈 문자열이면 던짐) | 없음 | iOS 숫자 패드(number-pad·decimal-pad·phone-pad) 위 완료 키의 글자. 주면 HJM 입력(NumberField·TextField·OtpField 등)이 숫자 패드를 열 때 키보드 위에 이 버튼 하나가 붙고, 그 칸의 return 키라 누르면 `onSubmitEditing`을 부르고, 기본 `submitBehavior`(`blurAndSubmit`)일 때 blur한다(`submit`이면 포커스가 남아 키보드가 내려가지 않는다). 없으면 키를 그리지 않는다(문구는 제품 소유). 중첩 Provider는 물려받는다(개발 소스·미게시, 2026-12-16) |
| `haptics`(Native) | `(intent: "selection" \| "success" \| "warning" \| "error") => void` | 없음(울리지 않음) | HJM 컨트롤이 부르는 진동. 제품이 `expo-haptics`를 연결한다. 중첩 Provider는 가장 가까운 값을 물려받고, 함수가 렌더마다 바뀌어도 컨트롤을 다시 그리지 않는다(개발 소스·미게시) |

- 제품 상태를 바꾸는 이벤트 prop은 없다. Native의 선택형 `surfaceEffects.renderBackdrop`은 장식 host만 공급한다. 해석된 값은 Web `useHjmTheme()`, Native `useHjmNativeTheme()`로 읽는다.
- `layoutStyle`을 받지 않는다(Web `HjmProvider`는 `layoutStyle` 제외 15개 중 하나). Web 루트 `div`의 표면 처리는 `host`로 정한다.

- 주지 않은 축은 상위 Provider → OS 신호 → 기본값 순이다.

## 배치

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 크기 | 크기·여백을 더하지 않는다. Web은 `div.hjm-root`를 그리고, Native는 렌더 요소가 없다(Context만) | `packages/react/src/provider.tsx`, `packages/react/src/styles.css` `.hjm-root`, `packages/react-native/src/provider.tsx` |
| 간격 | — | — |
| 순서·정렬 | 앱 루트에 한 번, 모든 HJM 컴포넌트·포털보다 바깥에 둔다. Native는 `useSafeAreaInsets()`를 쓰므로 `SafeAreaProvider` 안쪽에 둔다. 중첩 Provider는 밀도·테마를 바꿀 영역 둘레에만 둔다 | — |
| 고정·스크롤 | Web `host="surface"`(기본)는 배경색·글자색·UI 글꼴을 칠한다. 문서 루트가 이미 표면을 칠하면 `host="contents"`(`display: contents`)로 레이아웃에서 빠진다. Native의 화면 여백·안전 영역 배치는 화면 골격이 한다 | `packages/react/src/styles.css` `.hjm-root[data-host]` |
| 좁은 폭·큰 글자 | — | — |

## 꼭 지킬 것

- 색만 바꾸면 `brandPalette`, 모서리·그림자·서체·재질까지 바꾸면 `designProfile`을 쓴다. 골라 쓰는 내장 테마는 없다. 상태색과 대비 검사는 HJM이 갖는다. 전체 `value`를 손으로 조립하는 것은 테스트·임베딩용이다
  ([브랜드 경계 §1](../../brand-boundary.md#1-지원하는-제품-설정-경로)).
- **Showcase·Theme Studio의 예시 색·자산·테마를 제품 기본값으로 복사하지 않는다**(2026-10-05 규칙). 색은 제품 목적과
  기존 디자인에서 정해 `brandPalette`의 semantic key로 연결하고, 로고·이미지·문구는 각 컴포넌트의 공개 슬롯으로 넘긴다.
- 모든 브랜드 팔레트는 `checkBrandPaletteContrast` 결과가 빈 배열이어야 한다(MUST).
- `.hjm-*` 클래스나 `--hjm-*` 변수를 제품 CSS로 재정의하지 않는다. semantic key로 표현되지 않으면 계약 공백으로 올린다.
- 제3자 브랜드 색(소셜 로그인)은 테마가 아니다. [AuthProviderButton](auth-provider-button.md)이 소유한다.
- Native 앱은 `keyboardDoneLabel`을 루트 Provider에 한 번 준다. 빼면 iOS 숫자 패드에 닫는 키가 없어서 숫자를 친 뒤 다른 칸을 눌러야만 키보드가 내려간다(2026-12-16 Utilverse QA). 컴포넌트마다 문구를 넘기는 prop은 없다.

### 진동 연결 (Native)

```tsx
import * as Haptics from "expo-haptics";
import type { HapticIntent } from "@hjmds/design-contracts/components/native-platform";

const playHaptic = (intent: HapticIntent) => {
  if (!settings.haptics) return; // 앱 설정의 진동 끄기는 제품이 판단한다
  void (intent === "selection" ? Haptics.selectionAsync() : Haptics.notificationAsync(
    intent === "success" ? Haptics.NotificationFeedbackType.Success
      : intent === "warning" ? Haptics.NotificationFeedbackType.Warning : Haptics.NotificationFeedbackType.Error));
};

<HjmNativeProvider haptics={playHaptic}>…</HjmNativeProvider>
```

| intent | HJM이 부르는 때 |
| --- | --- |
| `selection` | Switch·Checkbox·선택 Chip·SegmentedControl 값 바꿈, NumberField 증감 한 번마다(한계에서는 없음), 좋아요 켜기, SwipeActions 문턱을 넘거나 돌아올 때, 정렬 행을 집을 때와 자리가 바뀔 때마다, 길게 눌러 ContextMenu를 열 때 |
| `success` | Button `completion`이 확정으로 바뀔 때 |
| `warning` · `error` | HJM은 부르지 않는다. 제품이 필요한 곳에서 직접 울린다 |

- 연결한 제품은 위 컨트롤의 콜백에서 따로 울리던 호출을 뺀다. 남기면 두 번 울린다.
- 일반 누름, 탭 이동, 서버에서 온 값 변경에는 울리지 않는다. 동작 줄이기는 진동을 끄지 않는다([햅틱 어휘](../../native-platform.md#햅틱)).
- `NativeContextMenu`는 OS가 직접 울리므로 대상이 아니다.

## 플랫폼 차이

| 항목 | Web | Native |
| --- | --- | --- |
| `density`(`comfortable` 기본 · `compact`) | 있음 | 있음. ListRow·Menu·DataTable의 생략된 density에 적용 |
| `host`(`surface` 기본 · `contents`) | 있음. 문서 루트가 이미 표면을 칠하면 `contents` | 없음 |
| `systemTheme` 고정(SSR·테스트) | 있음 | 없음(`useColorScheme`) |
| `safeAreaInsets` | 없음 | 있음. Sheet·DatePicker·Select·Combobox가 기본 여백으로 쓴다 |
| `keyboardDoneLabel` | 없음(브라우저 키보드가 닫는 길을 가진다) | 있음. iOS만 그린다. Android 숫자 키보드는 자체 완료 키가 있다 |
| `haptics` | 없음 | 있음 |
| 요소 | `div.hjm-root`(CSS 변수·`dir`·`data-theme`) | 렌더 요소 없음(Context만) |
| stylesheet | `@hjmds/react/styles.css` import 필요 | 해당 없음 |

## 함정

- [테마 주입](../../theming.md)은 2026-10-06에 `brandPalette` prop 경로로 정정됐다. 그 이전 사본이나 1.4식 제품 코드
  (BurnTok `ThemeProvider.tsx`)의 `value` 조립을 새 제품의 출발점으로 복사하지 않는다.
- Native는 OS reduce-motion 값이 오기 전 첫 프레임을 reduced motion으로 취급한다.
- Native `textScale`을 명시하면 HJM이 배율을 한 번만 적용하는 controlled 모드가 된다. OS 배율과 곱하지 않는다.
