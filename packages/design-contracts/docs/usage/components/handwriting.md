# Handwriting

- 단계: 컴포넌트
- 상태: 배포
- 지원: Native
- 적용: 미게시(2.10.3 이후)
- 검토일: 2026-12-31
- 근거: `src/handwriting.ts`, Native `src/handwriting.tsx`. 독립 계약 문서 없음(supplemental)
- 스토리북: `배포/컴포넌트/데이터 표시/손글씨`(Native)

## 언제 쓰나

일기 한 줄, 편지, 축하 카드, 오늘의 문장처럼 **사람이 쓴 글**을 보일 때 쓴다. 베타(개발 소스·미게시) API다. Web renderer는 아직 없다.

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 버튼·라벨·안내·화면 제목 | [Text](text.md) |
| 견주는 숫자·금액·시간 | [Text](text.md)의 `numeric` |
| 글을 적는 입력칸 | 입력칸은 그대로 두고, 적은 뒤 보일 때만 손글씨로 |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `Handwriting` | 손글씨 글. 베타 | 없음 | `@hjmds/react-native/handwriting` |
| `hjmHandwritingFonts` | expo-font에 넘기는 글꼴 파일(3.2MB) | 없음 | 같은 경로 |
| `HandwritingProps`·`HandwritingSize` | 타입 | 없음 | 같은 경로 |
| `handwritingRecipe` | 글꼴 이름과 크기 | `@hjmds/design-contracts/components/handwriting` | 같은 경로 |

## 최소 사용 예

```tsx
// Native
import { useFonts } from "expo-font";
import { Handwriting, hjmHandwritingFonts } from "@hjmds/react-native/handwriting";

const [ready] = useFonts(hjmHandwritingFonts);

<Handwriting ready={ready}>오늘은 바람이 좋아서 조금 걸었다</Handwriting>
```

## 축과 기본값

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `size` | `body`(20/28) · `title`(26/34) | `body` | 화면 글꼴의 `body`·`title`과 나란히 섰을 때 비슷해 보이는 크기다 |
| `ready` | boolean | `true` | 글꼴을 받는 동안 false. 같은 글을 화면 글꼴로 보인다 |
| `tone`·`align`·`numberOfLines` | `Text`와 같음 | `Text`와 같음 | 굵기는 없다. 한 굵기뿐인 글꼴이라 굵게 하면 기기가 억지로 만든다 |

## 배치

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 크기·줄 높이 | recipe가 정한다 | `handwritingRecipe.sizes` |

## 꼭 지킬 것

- 글꼴을 등록하지 않고 쓰면 기기 글꼴이 손글씨 크기로 나온다. `ready`를 반드시 잇는다.

## 플랫폼 차이

| 항목 | Web | Native |
| --- | --- | --- |
| 지원 | 아직 없음 | `@hjmds/react-native/handwriting` |

## 함정

- 한글 11,172자와 영문·숫자는 모두 있다. `…`·`·`·`♥`·일본어·한자는 글꼴에 없어 기기 글꼴로 섞여 나온다.
- 기기에서 확인하지 않은 것: 줄 위아래 잘림, 줄임표.

## 근거

- 2026-12-31 유틸버스 라이브러리 2차 묶음(사용자 승인). 나눔손글씨 펜(SIL OFL 1.1)을 고른 까닭: 후보 여덟 가운데 개구는 한글이 2,350자뿐이라 글자가 빠지고, 하이멜로디·감자꽃은 12.6MB다. 푸어스토리·동글은 손으로 쓴 느낌이 옅고, 하루는 획에 하트가 붙어 편지 말고는 어울리지 않는다.
- `Text`의 `fontRole`로 두지 않은 까닭: `Text`가 글꼴 파일을 물면 손글씨를 안 쓰는 앱까지 3.2MB를 싣는다.
