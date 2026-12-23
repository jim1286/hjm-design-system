# Rating

- 단계: 컴포넌트
- 상태: 배포
- 지원: Web · Native
- 적용: 1.14.0
- 검토일: 2026-12-13
- 근거: [계약](../../reference-controls.md)
- 스토리북: `배포/컴포넌트/입력/별점 선택`

승급: 2026-10-07 사용자 승인, [검토 결과](../../../../../docs/qa/2026-10-07-experiment-promotion-release.md). Storybook 분류이며 제품 적용 증거는 별도다.

## 언제 쓰나

정수 점수를 선택하거나 계산된 소수 평균을 읽기 전용으로 보여 줄 때 쓴다.

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 반점 간격의 연속 점수 입력 | [Slider](slider.md)의 기존 별점 예제 |
| 일반 선택지 | [RadioGroup](radio-group.md) |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `Rating` | 독립 supplemental | `@hjmds/react/rating` | `@hjmds/react-native/rating` |

## 최소 사용 예

```tsx
// Web
import { Rating } from "@hjmds/react/rating";
<Rating label={label} value={score} onValueChange={setScore} getValueLabel={formatScore} clearLabel={clearLabel} />
```

```tsx
// Native
import { Rating } from "@hjmds/react-native/rating";
<Rating label={label} value={score} onValueChange={setScore} getValueLabel={formatScore} clearLabel={clearLabel} />
```

Native는 import를 `@hjmds/react-native/rating`로 바꾼다.

## 축과 기본값

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `value` | number 또는 null | 필수 | 5개 기본, max 1~10. 미평가는 null이며 입력 점수는 1~max의 정수, 평균은 readOnly의 0~max 소수다. |
| Web `layoutStyle` | 배치 전용 style | 없음 | 바깥 틀의 폭·margin·flex 배치 |
| `disabled` | boolean | false | 변경을 막고 현재 값을 유지 |
| `valueLabelVisibility` | `visible` · `hidden` | `visible` | `hidden`이면 별 옆(입력형은 별 아래)의 값 글자를 그리지 않는다. 접근성 이름(`label: 값`)과 입력형 radio의 점수 이름은 그대로다(미게시) |
| `size` | `small` · `medium` | `medium` | `small`은 읽기 전용 줄 크기: 별 `glyph.xs` 14, 별 사이 `spacing.xxs` 4(별 5개 86), 값 글자 `caption`. 입력형은 44 터치 영역 때문에 `medium`만 받는다(타입·런타임 모두 거부)(미게시) |

### 줄·자세히 화면에서(`valueLabelVisibility`·`size`)

목록 줄이나 자세히 화면처럼 같은 점수를 이미 글자로 보이는 곳에서는 `valueLabelVisibility="hidden"`으로 별만 둔다
(2026-12-13 Utilverse QA: 별 옆 "4점"과 줄의 점수 글자가 겹쳤다). 기록 한 줄에 별을 넣을 때는 `readOnly size="small"`을 쓴다:
기본 28 별 다섯 개는 줄 끝에서 4 + 1로 꺾였다. 점수만 짧게 보이면 되는 자리는 여전히 ListRow `trailingText`("4점")가 더 낫다.

```tsx
// Native·Web 같은 props. 줄 끝(`trailing`)에 둔다.
<ListRow title={book.title} trailing={<Rating label={t("book.score")} value={book.score} readOnly size="small" valueLabelVisibility="hidden" getValueLabel={formatScore} />} />
```

## 배치

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 크기 | Web은 44px 최소 radio 영역, Native는 control.minTouchTarget 44. 별 그림은 글자 크기에 따라 커지고 행이 줄바꿈된다. 두 플랫폼의 입력형 모두 읽기 전용과 같은 별만 그리고 칸 테두리는 없다(2026-12-23 iOS 캡처: 별마다 상자가 있어 다른 부품처럼 보였다). 고른 상태는 채운 별과 radio `checked`로 전한다. | renderer `rating.tsx` |
| 간격 | 읽기 전용 medium은 space.xs=8px의 별 사이 간격이고 점수 글자는 별의 세로 가운데에 온다. 입력형은 44 칸이 맞닿아 별 사이가 16이고 첫 별이 라벨 시작선에 온다; 초기화는 점수 문구 뒤에 온다. | foundations spacing |
| 순서·정렬 | 질문→선택→점수→선택적 초기화. Native 읽기 전용은 두 크기 모두 점수 글자를 별의 세로 가운데에 둔다 | renderer 순서 |
| 고정·스크롤 | 바깥 화면이 스크롤을 소유한다 | 별도 스크롤 없음 |
| 좁은 폭·큰 글자 | 폭을 강제 고정하지 않고 본문/행의 줄바꿈을 허용한다 | 위 배치 |

## 꼭 지킬 것

- Web 초기화 후 첫 별점으로 초점이 돌아온다. Space로 다시 선택할 수 있다.
- label, value, getValueLabel을 제품 언어로 공급한다. 입력형은 onValueChange가 필수이고 평균형에는 전달하지 않는다.
- 브랜드는 HJM provider의 semantic palette로 연결한다. 점수 집계·이미지 변환·저장은 제품 소유다.

## 플랫폼 차이

| 항목 | Web | Native |
| --- | --- | --- |
| 조작 | Web은 실제 radio와 name으로 폼에 연결한다. Native는 radio 접근성 상태와 onPress를 쓴다. | 같은 의미를 플랫폼 host로 번역 |
