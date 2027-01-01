# MarqueeText

- 단계: 컴포넌트
- 상태: 배포
- 지원: Native
- 적용: 미게시(2.10.3 이후)
- 검토일: 2027-01-01
- 근거: `src/marquee-text.ts`, Native `src/marquee-text.tsx`. 독립 계약 문서 없음(supplemental)
- 스토리북: `배포/컴포넌트/글자와 아이콘/흐르는 글`(Native)

## 언제 쓰나

곡 제목·공지 한 줄처럼 **칸보다 긴 한 줄**을 다 보여야 하는데 줄을 늘릴 수 없을 때 쓴다.

베타(개발 소스·미게시) API다. Web renderer는 아직 없다.

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 줄을 늘릴 수 있을 때 | [Text](text.md) |
| 잘려도 누르면 전부 볼 수 있을 때 | [Text](text.md)의 `numberOfLines={1}` |
| 목록의 모든 줄 | [Text](text.md). 여러 줄이 함께 흐르면 읽지 못한다 |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `MarqueeText` | 흐르는 한 줄. 베타 | 없음 | `@hjmds/react-native/marquee-text` |
| `MarqueeTextProps` | 타입 | 없음 | 같은 경로 |
| `marqueeTextRecipe`·`resolveMarqueePass` | 속도와 거리 | `@hjmds/design-contracts/components/marquee-text` | 같은 경로 |

## 최소 사용 예

```tsx
// Native
import { MarqueeText } from "@hjmds/react-native/marquee-text";

<MarqueeText variant="title" paused={!playing}>{track.title}</MarqueeText>
```

## 축과 기본값

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `children` | string | 필수 | 글만 받는다. 줄바꿈은 빈칸이 된다 |
| `variant`·`tone`·`emphasis` | `Text`와 같음 | `body` | |
| `speed` | dp/초 | 30 | |
| `loop` | boolean | `false` | 기본은 한 바퀴 지나고 말줄임으로 선다. 계속 흘러야 할 때만 켠다(개발 소스·미게시) |
| `paused` | boolean | `false` | true면 말줄임으로 선다. 멈춤 버튼, 안 보이는 화면에 쓴다 |
| `accessibilityLabel` | string | 글 그대로 | |

## 배치

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 크기 | 부모 폭, `variant`의 한 줄 높이 | `marquee-text.tsx` |
| 간격 | 뒤따르는 글과 32dp | `marqueeTextRecipe` |
| 순서·정렬 | 읽기 시작 쪽부터. 1.5초 서 있다가 한 바퀴 지나고 처음 자리에 선다 | `marqueeTextRecipe` |
| 고정·스크롤 | 가만히 있는 자리(재생 막대, 제목 줄)에 한 화면에 하나 | 제품 |
| 좁은 폭·큰 글자 | 넘치면 흐르고, 동작 줄이기에서는 말줄임으로 선다 | `resolveMarqueePass` |

## 꼭 지킬 것

- 한 화면에 하나만 흐르게 한다.
- `loop`을 켠 자리에는 `paused`를 잇는 멈춤 수단을 둔다(WCAG 2.2.2).

## 플랫폼 차이

| 항목 | Web | Native |
| --- | --- | --- |
| 지원 | 아직 없음 | `@hjmds/react-native/marquee-text` |
| 움직임 줄이기 | — | 말줄임으로 선다 |

## 함정

- 아이콘 옆처럼 가로 줄 안에 둘 때는 `layoutStyle={{ flex: 1 }}`을 준다. 없으면 상자가 글만큼 넓어져 흐르지 않고 줄 밖으로 나간다.
- 가로 `ScrollView`처럼 폭이 정해지지 않은 부모 안에서는 넘치는지 알 수 없어 흐르지 않는다.
- 기기에서 확인하지 않은 것: 긴 글의 재기, 이어 붙는 자리, RTL, 화면 읽기가 한 번만 읽는지.

## 근거

- 2026-12-31 화면 읽기는 바깥 상자의 이름 하나만 읽고 안의 복사본은 숨긴다.
