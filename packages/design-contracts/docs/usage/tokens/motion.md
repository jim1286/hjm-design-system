# 모션

- 단계: 토큰
- 상태: 배포
- 지원: Web · Native
- 적용: 1.12.1
- 검토일: 2026-12-23
- 근거: `src/foundations.ts`(`motion`·`easing`·`motionPreset`·`spring`·`stagger`), `packages/react/src/theme.ts`, `packages/react/src/provider.tsx`, `packages/react-native/src/provider.tsx`
- 스토리북: `배포/토큰/표면과 움직임/모션`

## 언제 쓰나

전환·나타남·사라짐의 길이와 곡선을 정할 때 쓴다. 먼저 의도(`motionPreset`)로 고르고, 길이와 곡선을 따로 고르는 것은 그 다음이다.
모든 프리셋은 OS의 "동작 줄이기"에서 어떻게 바뀌는지(`reducedMotion`)를 함께 정한다.

## 값

### 프리셋(먼저 고른다)

| 토큰 | 값 | Web CSS 변수 | Native 경로 | 용도 |
| --- | --- | --- | --- | --- |
| `motionPreset.micro` | 120ms · `standard` · 줄이기 `instant` | `--hjm-motion-fast` | `motionPreset.micro` | 눌림·토글·색 바뀜 같은 작은 상태 변화 |
| `motionPreset.enter` | 200ms · `enter` · 줄이기 `opacity` | `--hjm-motion-normal` | `motionPreset.enter` | 시트·토스트·팝오버가 나타남 |
| `motionPreset.exit` | 120ms · `exit` · 줄이기 `instant` | `--hjm-motion-fast` | `motionPreset.exit` | 사라짐(나타남보다 짧게) |
| `motionPreset.context` | 320ms · `emphasized` · 줄이기 `opacity` | `--hjm-motion-slow` | `motionPreset.context` | 화면 맥락이 바뀌는 큰 전환 |

줄이기 값: `instant` 즉시 바뀜, `opacity` 이동 없이 투명도만, `static` 움직임 없음.

### 길이·곡선·스프링

| 토큰 | 값 | Web CSS 변수 | Native 경로 | 용도 |
| --- | --- | --- | --- | --- |
| `motion.fast` | 120ms | `--hjm-motion-fast` | `motion.fast` | 작은 상태 변화 |
| `motion.normal` | 200ms | `--hjm-motion-normal` | `motion.normal` | 나타남 |
| `motion.slow` | 320ms | `--hjm-motion-slow` | `motion.slow` | 큰 전환 |
| `easing.standard` | `cubic-bezier(0.2, 0, 0, 1)` | — | `easing.standard` | 화면 안 이동 |
| `easing.enter` | `cubic-bezier(0, 0, 0, 1)` | — | `easing.enter` | 들어옴(감속) |
| `easing.exit` | `cubic-bezier(0.3, 0, 1, 1)` | — | `easing.exit` | 나감(가속) |
| `easing.emphasized` | `cubic-bezier(0.2, 0, 0, 1)` | — | `easing.emphasized` | 강조 전환 |
| `spring.press` · `release` | stiffness·damping·mass 900·60·1 · 600·46·1 | `--hjm-motion-spring-<이름>`(곡선) · `-duration` | `spring.<이름>` | 눌림과 놓음(미게시) |
| `spring.move` | stiffness 420 · damping 40 · mass 1 | `--hjm-motion-spring-move` · `-duration` | `spring.move` | 선택 표시·스위치 손잡이 이동(미게시) |
| `spring.settle` · `sheet` | 300·33·1 · 380·38·1 | `--hjm-motion-spring-<이름>` · `-duration` | `spring.<이름>` | 제자리로 붙기 · 시트 열기와 놓은 뒤(미게시) |
| `pressScale` | icon 0.94 · control 0.97 · wide 0.985 · surface 0.98 | `--hjm-press-scale-<이름>` | `resolvePressScale(size, motion, reducedMotion)` | 누를 때 줄어드는 비율. 넓은 요소일수록 덜 줄어든다(미게시) |
| `overlayMotion` · `progressMotion` · `skeletonMotion` | — | — | 같은 이름 | 오버레이 열고 닫기, 버튼 진행 표시, 스켈레톤이 나타나고 사라지는 시간(미게시). 레시피는 이 값을 가리킨다 |
| `spring.responsive` | stiffness 760 · damping 52 · mass 1 | — | `spring.responsive` | 손을 따라가는 빠른 스프링 |
| `spring.expressive` | stiffness 520 · damping 38 · mass 1 | — | `spring.expressive` | 튀는 느낌의 스프링 |
| `stagger` | step 40ms · maxSteps 6 · distance 8(`spacing.xs`) | — | `stagger` | 구획 순차 진입([EnterStagger](../components/content-transition.md)). 지연은 6번째 자식에서 멈춘다 |

Web의 `--hjm-motion-*`는 동작 줄이기가 켜지면 `0ms`가 된다. Native 경로의 이름은 `@hjmds/design-contracts/foundations` import다.

## 쓰는 법

```tsx
// Web
import { easing, motionPreset } from "@hjmds/design-contracts/foundations";

// 제품 CSS: .product-chip { transition: background-color var(--hjm-motion-fast); }
const enter = motionPreset.enter;
const transition = `opacity ${enter.duration}ms cubic-bezier(${easing[enter.easing].join(", ")})`;
```

```tsx
// Native
import { Animated } from "react-native";
import { Easing } from "react-native";
import { easing, motionPreset } from "@hjmds/design-contracts/foundations";
import { useHjmNativeTheme } from "@hjmds/react-native/provider";

const { environment } = useHjmNativeTheme();
const enter = motionPreset.enter;
Animated.timing(value, {
  toValue: 1,
  duration: environment.reducedMotion ? 0 : enter.duration,
  easing: Easing.bezier(...easing[enter.easing]),
  useNativeDriver: true,
}).start();
```

Web에서 JS로 직접 움직일 때는 `useHjmTheme().environment.reducedMotion`을 확인한다.

## 얼마나 자주 일어나는가(빈도 규칙)

자주 일어나는 일일수록 덜 움직인다. 컴포넌트와 제품 화면의 모션은 아래 표에서 고른다.

| 얼마나 자주 | 예 | 허용하는 움직임 |
| --- | --- | --- |
| 초마다·연타 | 키패드, 판 칸, 스테퍼, 타이머 틱, 입력 중 결과 | 상태 층·색만. 진입 모션·크기 변화·순차 진입 없음 |
| 화면마다 여러 번 | 탭·선택 전환, 토글, 행 밀기, 카드 넘기기 | `micro`(120ms) 또는 손을 따르는 이동. 튐 없음 |
| 가끔 | 시트·대화상자, 화면 진입, 카드 뒤집기 | `enter`/`exit`/`context`, 순차 진입(`stagger`) 가능 |
| 드물게 | 목표 달성, 연속 기록, 끝 | `spring.expressive`·Celebration 가능. 한 흐름에 한 번 |

## 스프링 기본값

- Web에서 스프링은 `linear()` 곡선이다. `resolveSpringCurve(config)`가 `sampleSpring`으로 곡선과 길이를 계산하고
  Provider가 CSS 변수로 준다. 곡선 숫자를 손으로 적지 않는다. 끌던 속도를 이어받아야 하면 `sampleSpring`에 `velocity`를 준다.

- 손을 놓은 뒤의 복귀·붙기는 `spring.responsive`(감쇠비 약 0.94, 사실상 튀지 않음)에 `overshootClamping`을 준다.
- `spring.expressive`(감쇠비 약 0.83, 살짝 넘침)는 위 표의 "드물게"에서만 쓴다.
- 새 컴포넌트는 스프링 값을 직접 적지 않고 토큰을 쓴다. 시트 패널(`sheetPanelBehavior.spring`)도 하단 시트를 놓았을 때와 같은 `spring.sheet`에 `overshootClamping`을 준 값이다.
- **앱이 `withSpring`·`springify()`에 값을 직접 넣을 때는 `stiffness`·`damping`·`mass`를 모두 적는다.** Reanimated 4는 빠진 값을 자기 기본값(damping 120 · stiffness 900 · mass 4)에서 채운다. Reanimated 3의 기본 `mass`는 1이었으므로 예전 예제의 `{ damping, stiffness }`를 옮기면 네 배 무거운 스프링이 되어 크게 넘치고 오래 흔들린다. `withSpring(1, spring.settle)`처럼 토큰을 통째로 넘기고, 제품 고유 값이 필요하면 상수에 `satisfies SpringConfig`를 붙인다. `springify()`는 `.stiffness().damping().mass()`를 모두 부른다. `duration`·`dampingRatio`로 정하는 스프링은 별개이며 두 방식을 섞지 않는다.

## 하지 말 것

- 동작 줄이기를 무시하지 않는다. `reducedMotion`이 켜지면 프리셋의 줄이기 값대로 바꾼다.
- 300ms, `ease-in-out`처럼 토큰에 없는 길이·곡선을 쓰지 않는다.
- 사라짐을 나타남보다 길게 만들지 않는다.
- 반복 애니메이션으로 주의를 끌지 않는다. 로딩 표시(Spinner·Skeleton)는 컴포넌트가 맡는다.

## 플랫폼 차이

| 항목 | Web | Native |
| --- | --- | --- |
| 동작 줄이기 | `prefers-reduced-motion`을 Provider가 읽어 `--hjm-motion-*`를 `0ms`로, 루트에 `data-motion="reduced"` | `AccessibilityInfo`를 Provider가 읽어 `environment.reducedMotion`. 첫 프레임은 줄이기로 가정 |
| 곡선 | `cubic-bezier(...)` | `Easing.bezier(...)` |
| 스프링 | `--hjm-motion-spring-*`(`linear()`), 끌기 뒤에는 `sampleSpring` | `spring.*` |

프로필 선택 이동(기본 프로필 1.15.0부터 제공):

`designProfile.interactions.selectionMotion`은 SegmentedControl과 appearance를 생략한
[Tabs](../components/tabs.md)에 연결된다. Tabs의 `slide`는 `motion.normal` 200ms·
`easing.standard`로 측정한 표시선만 이동한다. 명시 `gooey`의 기존 320ms 늘어남과 구분한다.
프로필은 선택 값·패널 수명·제품 초안을 결정하지 않는다. 동작 줄이기와 배경 상태에서는
선택 위치로 즉시 정리한다. 원본 대조에서 발견한 누락과 플랫폼 검증 범위는
[채택 판단](../../../../../docs/plans/aceternity-interaction-adoption-2026-10-07.md)에 남겼다.

## 근거

- 스프링 값 셋을 모두 적는 규칙: 2026-12-23 다에리 말풍선이 `mass`를 적지 않아 1.53배까지 커졌다가 0.72로 줄며 흔들렸다. `SheetPanel`도 같은 이유로 의도와 다르게 `mass` 4로 움직이고 있었다. 천천히 출발해 끝에서 빠른 채로 멈췄다(90% 지점 약 275ms). `spring.sheet`는 약 193ms에 90%에 이르고 끝에서 부드럽게 멎는다.
- 빈도·스프링 규칙과 `stagger`: 2026-12-08 HJM 확장 설계 §3-2-3·10·11. 자주 일어나는 조작에 진입 모션을 붙이면 반복될수록 기다림이 되고, 문서에 빈도 기준이 없어 컴포넌트마다 판단이 달랐다.
