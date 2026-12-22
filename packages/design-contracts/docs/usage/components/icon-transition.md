# IconTransition

- 단계: 컴포넌트
- 상태: 배포
- 지원: Web · Native
- 적용: 미게시(2.8.2 이후)
- 검토일: 2026-12-23
- 근거: `src/content-transition.ts`(`contentTransitionMotion.icon`), Native `src/content-transition.tsx`, Web `src/icon-transition.tsx`. 독립 계약 문서 없음(supplemental)
- 스토리북: `배포/컴포넌트/글자와 아이콘/아이콘 전환`

## 언제 쓰나

버튼 안의 아이콘이 **상태에 따라 바뀔 때**(복사 → 체크, 재생 ↔ 멈춤, 저장 전 ↔ 후) 바뀐 순간을 짧게 보여 준다.
배치는 움직이지 않는다. 되돌아가는 시점(체크 → 복사)은 제품이 `stateKey`로 정한다.

베타 API다. Web은 2026-12-23에 더했다.

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 바뀌는 것이 글자 | [TextTransition](text-transition.md) |
| 영역 전체가 바뀜 | [ContentTransition](content-transition.md) |
| 아이콘이 이름을 가진 단독 요소 | 아이콘을 버튼에 넣고 버튼 `label`을 바꾼다 |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `IconTransition` | 글리프 교체 전환. 베타 | `@hjmds/react/icon-transition`(`/content-transition`에서도 나간다) | `@hjmds/react-native/content-transition` |
| `IconTransitionProps` | 타입 | 같은 경로 | 같은 경로 |

## 최소 사용 예

```tsx
// Web
import { Check, Copy } from "lucide-react";
import { IconButton } from "@hjmds/react/actions";
import { IconTransition } from "@hjmds/react/icon-transition";
<IconButton label={copied ? t("copied") : t("copy")} onClick={copy}>
  <IconTransition stateKey={copied ? "copied" : "copy"}>{copied ? <Check /> : <Copy />}</IconTransition>
</IconButton>
```

```tsx
// Native
import { IconButton } from "@hjmds/react-native/actions";
import { IconTransition } from "@hjmds/react-native/content-transition";
import { Check, Copy } from "lucide-react-native";
<IconButton label={copied ? t("copied") : t("copy")} onPress={copy}>
  <IconTransition stateKey={copied ? "copied" : "copy"}>{copied ? <Check /> : <Copy />}</IconTransition>
</IconButton>
```

## 축과 기본값

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `stateKey` | string | 필수 | 바뀌면 글리프를 교체한다 |
| `children` | 글리프 | 필수 | 지금 상태의 아이콘 |
| `motion` | `"system"` · `"none"` | `"system"` | `none`이면 바로 바뀐다 |

## 배치

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 크기 | 지금 글리프의 크기. 이전 글리프는 같은 상자 가운데에 겹친다 | `content-transition.tsx` |
| 간격 | 없음 | 없음 |
| 순서·정렬 | 가운데 | 없음 |
| 고정·스크롤 | 부모를 따른다 | 없음 |
| 좁은 폭 | 영향 없음 | 없음 |

## 꼭 지킬 것

- 이전 글리프는 투명도 1→0·크기 1→0.8, 새 글리프는 0→1·0.8→1, 둘 다 `motion.fast` 120 · `easing.standard`.
- 이전 글리프는 120ms 동안 남는다. 누름 대상이 아니고 접근성에서 숨긴다(이름은 버튼의 `label`이 가진다).
- 동작 줄이기·앱 비활성: 바로 바뀐다.

## 플랫폼 차이

| 항목 | Web | Native |
| --- | --- | --- |
| 구현 | CSS 애니메이션만. framer-motion을 끌어오지 않는다. 흐림은 넣지 않는다 | RN `Animated` |

## 근거

- 2026-12-08 HJM 확장 설계 §3-2-4. 상태가 바뀔 때 아이콘이 끊겨 바뀌어 눌렀는지 알기 어려웠다. ContentTransition이 퇴장 사본을 두지 않는 이유(터치·낭독)는 글리프에 해당하지 않는다.
