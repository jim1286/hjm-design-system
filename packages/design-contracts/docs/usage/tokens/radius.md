# 둥글기

- 단계: 토큰
- 상태: 배포
- 지원: Web · Native
- 적용: 1.12.1
- 검토일: 2026-12-08
- 근거: `src/foundations.ts`(`radius`·`resolveInnerRadius`), `src/base-recipes.ts`(`buttonRecipe.shapes`·`fieldRecipe.shapes`·`surfaceDefaults`), `src/component-recipes.ts`, `packages/react/src/theme.ts`
- 스토리북: `배포/토큰/표면과 움직임/둥글기`

## 언제 쓰나

모서리 반경을 정할 때 쓴다. 컴포넌트는 자기 radius를 recipe로 이미 갖고 있으므로, 제품이 직접 고르는 것은 제품 고유 틀
(이미지 틀·제품 카드 안쪽 영역)일 때다. 고를 때는 아래 용도 열에서 같은 크기의 HJM 컴포넌트를 찾아 맞춘다.

## 값

| 토큰 | 값 | Web CSS 변수 | Native 경로 | 용도 |
| --- | --- | --- | --- | --- |
| `radius.sm` | 8 | `--hjm-radius-sm` | `radius.sm` · `theme.tokens.radius.sm` | Tooltip, Skeleton 글자 줄 |
| `radius.md` | 12 | `--hjm-radius-md` | `radius.md` · `theme.tokens.radius.md` | Button `shape="rounded"` `medium`(기본), 필드 `shape="medium"`, Notice, Skeleton 블록, Avatar `shape="rounded"`, 목록 팝업 |
| `radius.lg` | 16 | `--hjm-radius-lg` | `radius.lg` · `theme.tokens.radius.lg` | Surface·Card·묶음 목록, Toast, SegmentedControl, 메뉴·선택 목록 같은 떠 있는 면, 필드 `shape="large"` |
| `radius.xl` | 24 | `--hjm-radius-xl` | `radius.xl` · `theme.tokens.radius.xl` | Sheet 위쪽 모서리, Dialog(미게시: 이전 `lg`) |
| `radius.full` | 999 | `--hjm-radius-full` | `radius.full` · `theme.tokens.radius.full` | 원·캡슐: Button `shape="pill"`, Badge, Chip, SearchField, Avatar `shape="circle"`, BottomNavigation 캡슐 |

- Button `rounded`의 반경은 크기를 따른다: `small` 10 · `medium` 12 · `large` 16(미게시, `resolveButtonRadius`, Web `--hjm-button-radius-<크기>`). 프로필이 radius를 바꾸면 같은 비율로 따라간다.
- 안쪽 요소는 바깥과 **동심**으로 고른다: 안쪽 반경 = 바깥 반경 − 안쪽 여백. 토큰으로는 `resolveInnerRadius(outer, padding)`가 그 값 이하의 가장 큰 radius 토큰을 준다. 예: `lg`(16) 틀·여백 `xs`(8) → `sm`(8), `xl`(24)·여백 `sm`(12) → `md`(12). 여백이 바깥 반경 이상이면 동심이 성립하지 않으므로 가장 작은 `sm`, 캡슐(`full`) 안의 요소는 `full`.
- 이 규칙은 새 recipe부터 쓴다(CellGrid의 틀과 칸). 기존 recipe 값은 모양을 바꾸지 않으려고 그대로 둔다.
- Native 경로의 `radius`는 `@hjmds/design-contracts/foundations` import다.

## 쓰는 법

```tsx
// Web
import { Surface } from "@hjmds/react/layout";

<Surface radius="lg" padding="md">{children}</Surface>
// 제품 고유 틀: .product-thumb { border-radius: var(--hjm-radius-md); overflow: hidden; }
```

```tsx
// Native
import { StyleSheet } from "react-native";
import { radius } from "@hjmds/design-contracts/foundations";
import { Surface } from "@hjmds/react-native/primitives";

<Surface radius="lg" padding="md">{children}</Surface>
const styles = StyleSheet.create({ thumb: { borderRadius: radius.md, overflow: "hidden" } });
```

## 하지 말 것

- `border-radius: 10px`처럼 토큰에 없는 값을 쓰지 않는다.
- HJM 컴포넌트의 radius를 `style`·`className`으로 덮지 않는다. Button·필드는 `shape`, Surface는 `radius` prop으로만 고른다.
- 원형을 만들려고 `50%`나 폭의 절반을 계산하지 않는다. `radius.full`을 쓴다.

### 디자인 프로필

기본 프로필은 1.15.0, 후속 글자·토큰 소비 개선은 1.16.0부터 제공한다.

위 표는 프로필 없는 기본값이다. 앱이 [디자인 프로필](../../design-profile.md)을 선택하면 연결된
컴포넌트는 Web CSS 변수 또는 Native `theme.tokens`/semantic palette를 읽는다.
직접 foundations를 import한 값은 기본 상수이므로 프로필 변경을 따라가지 않는다. 현재 연결 API의 범위는
프로필 계약에서 확인하고 앱 CSS로 내부 값을 덮지 않는다.

## 근거

- 동심 반경: 2026-12-08 HJM 확장 설계 §3-2-9. "바깥보다 크지 않게"만으로는 안쪽 값을 하나로 정할 수 없어 같은 틀 안의 칸이 화면마다 달랐다.
