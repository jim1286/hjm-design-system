# LikeButton

- 단계: 컴포넌트
- 상태: 배포
- 지원: Web · Native
- 적용: 미게시(2.11.1 이후)
- 검토일: 2027-01-01
- 근거: `src/toggle-feedback.ts`(`toggleFeedbackRecipe`·`resolveToggleFeedbackFrame`), 양 renderer `src/like-button.tsx`·`src/internal/burst-glyph.tsx`. 독립 계약 문서 없음(supplemental)
- 스토리북: `배포/구성/직접 조작과 모션/선택 반응 버튼`

## 언제 쓰나

글자와 개수 없이 하트 하나로 좋아요를 켜고 끈다. 사진·카드의 모서리, 댓글 줄 끝, 상단 바의 도구 자리에 둔다.

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 문구·개수·요청 실패 복구가 함께 필요하다 | [ToggleFeedbackButton](toggle-feedback-button.md) |
| 저장·알림처럼 하트가 아닌 켜기/끄기 | [IconButton](icon-button.md)의 `selected` |
| 여러 반응 중 고르기 | [ReactionPicker](reaction-picker.md) |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `LikeButton` | 아이콘만 있는 좋아요 버튼 | `@hjmds/react/like-button` | `@hjmds/react-native/like-button` |

## 최소 사용 예

```tsx
// Web
import { LikeButton } from "@hjmds/react/like-button";

<LikeButton liked={photo.liked} onLikedChange={(liked) => setLike(photo.id, liked)} label={t("photo.like")} />
```

```tsx
// Native
import { LikeButton } from "@hjmds/react-native/like-button";

<LikeButton liked={photo.liked} onLikedChange={(liked) => setLike(photo.id, liked)} label={t("photo.like")} />
```

## 축과 기본값

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `liked` | boolean | 필수 | 제품 값 |
| `onLikedChange` | `(liked: boolean) => void` | 필수 | 누른 사람이 바꾸려는 값. 제품은 `liked`를 바로 바꾸고 요청이 실패하면 되돌린다 |
| `label` | string | 필수 | 접근성 이름. 켜짐 여부는 선택 상태로 읽으므로 두 상태에서 같은 말을 쓴다 |
| `disabled` | boolean | false | 잠금 |
| `edge` · `layoutStyle` | [IconButton](icon-button.md)과 같다 | — | 배치 |

## 배치

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 크기 | 터치 영역 44, 하트 24, 반응 영역 40 | `IconButton` `medium`, `toggleFeedbackRecipe` |
| 색 | 어디서나 `dangerFill` 빨강. 켜지면 채우고 꺼지면 외곽선 | `internal/burst-glyph.tsx` |

## 꼭 지킬 것

- 반응은 누른 사람이 켤 때만 나온다. 처음 그릴 때, 끌 때, 다른 곳에서 값이 바뀔 때는 나오지 않는다. 동작 줄이기에서는 채움만 바뀐다.
- Native는 켤 때 Provider `haptics`로 `selection`을 울린다. 제품이 `onLikedChange`에서 또 울리지 않는다.
- 요청이 끝나기를 기다렸다가 `liked`를 바꾸지 않는다. 요청 중 다시 누른 값의 순서는 제품의 요청 계층이 맡는다.

## 관련 지침

[ToggleFeedbackButton](toggle-feedback-button.md), [IconButton](icon-button.md), [DesignSystemProvider](design-system-provider.md).
