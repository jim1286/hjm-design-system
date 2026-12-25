# Icon contract

`Icon`은 Lucide 같은 외부 아이콘 패키지를 public API로 노출하지 않습니다. HJM의 semantic
name을 제품 adapter가 Web SVG 또는 React Native glyph로 번역해, 아이콘 패키지를 바꾸어도
화면의 의미와 크기·색·stroke 문법은 유지합니다.

- 기본 icon은 장식입니다. 주변 label이나 button accessible name이 같은 의미를 이미 전달하면
  Web은 accessibility tree에서 숨기고 RN은 `accessible={false}`로 렌더링합니다.
- icon 자체만 정보를 전달할 때만 `decorative: false`와 현지화된 `accessibilityLabel`을 함께
  사용합니다. 이 경우 대비가 약한 `decorative` tone은 허용하지 않습니다.
- icon-only action의 이름은 Icon이 아니라 바깥 `IconButton`/Link가 소유합니다. 예를 들어
  돋보기 모양을 “돋보기”라고 읽지 않고 button이 “검색” 동작을 읽습니다.
- `back`, `forward`, `chevronStart`, `chevronEnd`는 논리 방향이므로 RTL에서 mirror합니다.
  위/아래·상태·미디어 icon은 고정 방향입니다.
- renderer는 recipe의 glyph size, semantic tone, regular/strong stroke, round cap/join을 모두
  소비하고 임의 `size`, `color`, `strokeWidth`로 정체성을 우회하지 않습니다. 제품 팀 색처럼
  검증된 도메인 색은 제품 adapter가 별도 product icon contract로 제한합니다.
- `inverse` tone은 brand/danger처럼 `onPrimary` 대비가 검증된 어두운 fill 위에서만 사용합니다.
  일반 canvas/surface 위의 정보 icon에는 사용할 수 없습니다.

WAI의 기준처럼 주변 텍스트와 중복되는 그림은 장식으로 숨기고, 기능을 단독으로 전달하는
그림은 모양 이름이 아니라 동작/목적을 접근성 이름으로 제공합니다.

## Lucide adapter — 2026-10-01

`createLucideGlyph` from either renderer `/icon-lucide` entry accepts named
Lucide imports mapped to semantic names. This keeps only the selected glyphs
reachable; it never loads a dynamic full-library dictionary.

```tsx
import { Search, ArrowLeft } from 'lucide-react';
import { createLucideGlyph } from '@hjmds/react/icon-lucide';
const renderGlyph = createLucideGlyph({ search: Search, back: ArrowLeft });
// Web: <Icon name="search" renderGlyph={renderGlyph} />
// Native: use lucide-react-native and <Icon descriptor={{name:'search'}} renderGlyph={renderGlyph}/>
```

Web now supports an optional `renderGlyph` inside its existing SVG frame. Omit it
or return null to preserve the built-in glyph. Its callback receives a 24-unit
viewBox size and currentColor; the outer frame resolves the actual token size.
Native receives resolved numeric size/color/stroke and retains its existing
renderGlyph contract. Both adapters hide artwork and leave naming, directionality
and mirroring on Icon. Missing map entries throw to reveal product mapping errors.

HJM develops against Lucide 1.96.0; hosts may stay on 1.49.0 (`^1.49.0`), which has every icon path the renderers import. Since 2.6.0 it is a required Native peer (see below).
The Native factory uses a scalar-only component interface instead of exporting
one host version's RN StyleProp types, keeping consumers on supported newer RN
versions structurally compatible. This does not replace provider/brand logos.

## 공용 경로 — 2026-10-18 (1.31.0), 2.5.0에서 Lucide로 교체

1.31.0에서 HJM이 직접 그린 24-unit 경로(`semanticIconPaths`)를 계약으로 옮겨 Web과 Native(`/icon-svg`)가 같은 그림을
읽게 했다. 2026-11-05 사용자 지시로 그림 출처를 Lucide 하나로 정하고 직접 그린 경로를 제거했다(2.5.0). 계약은
`semanticIconLucideNames`로 이름별 Lucide 아이콘만 정하고, Web은 `lucide` 의존성의 아이콘 노드를 내장 그림으로,
Native `/icon-svg`는 `lucide-react-native`·`react-native-svg`로 같은 아이콘을 그린다(2.6.0부터 필수 peer, core 컨트롤의 기호도 Lucide). `trendFlat`은
Lucide에 보합 뜻이 없어 `equal`로 대응한다. 새 아이콘을 직접 그려야 하면 사용자 허락을 먼저 받는다.
순서 이동(`arrowUp`·`arrowDown`)과 회전(`rotate`)은 물리 방향이라 RTL에서 반전하지 않는다.
